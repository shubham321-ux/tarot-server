import env from '#config/env';
import User from '#features/user/user.model';
import Booking from '#features/booking/booking.model';
import { getSettings } from '#features/availability/availability.service';
import { formatInTz } from '#common/utils/tz';
import { layout, detailsTable, esc } from '#features/notification/email.layout';
import { buildIcs } from '#features/notification/ics.helpers';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const MODE = { online: 'Online (video call)', in_person: 'In person', phone: 'Phone call' };
const SHORT = { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true };

/**
 * Builds the email at SEND time from fresh data (so a changed meeting link is always current).
 * Returns null when the email is no longer relevant (e.g. a reminder for a booking that was cancelled/moved).
 */
export async function renderBookingEmail(outbox) {
  const booking = await Booking.findById(outbox.booking);
  if (!booking) return null;
  const { kind, role } = outbox;
  const isReminder = kind.startsWith('reminder');
  if (isReminder && (booking.status !== 'confirmed' || booking.startAt.getTime() !== outbox.bookingStartAt.getTime())) return null;
  if (['confirmed', 'updated', 'rescheduled'].includes(kind) && booking.status !== 'confirmed') return null;

  const [user, settings] = await Promise.all([User.findById(booking.user).select('name email phone').lean(), getSettings()]);
  const bizTz = settings.timezone;
  const custTz = booking.timezone || bizTz;
  const forCustomer = role === 'customer';
  const tz = forCustomer ? custTz : bizTz;
  const when = `${formatInTz(booking.startAt, tz)} (${tz})`;
  const whenOther = custTz !== bizTz ? `${formatInTz(booking.startAt, forCustomer ? bizTz : custTz)} (${forCustomer ? bizTz : custTz})` : null;
  const s = booking.session;
  const paid = booking.pricing.amount > 0 ? inr.format(booking.pricing.amount / 100) : 'Free';
  const where =
    s.mode === 'online' ? booking.meetingLink || 'A video link will be sent before the session'
      : s.mode === 'in_person' ? s.location || 'Location will be shared soon'
        : `We will call you${user?.phone ? ` on ${user.phone}` : ''}`;
  const manageUrl = forCustomer ? `${env.CLIENT_URL.replace(/\/$/, '')}/bookings/${booking.id}` : `${env.ADMIN_PANEL_URL.replace(/\/$/, '')}/bookings`;

  const rows = [
    ['Session', s.name], ['When', when], whenOther && [forCustomer ? 'Business time' : 'Customer time', whenOther],
    ['Duration', `${s.durationMinutes} minutes`], ['Format', MODE[s.mode]], [s.mode === 'online' ? 'Join link' : 'Details', where],
    ['Booking no.', booking.bookingNumber], ['Fee', paid],
    !forCustomer && ['Customer', `${user?.name} · ${user?.email}${user?.phone ? ` · ${user.phone}` : ''}`],
    !forCustomer && booking.customerNote && ['Customer note', booking.customerNote],
  ].filter(Boolean);
  const details = detailsTable(rows);
  const shortWhen = formatInTz(booking.startAt, tz, SHORT);
  const name = esc(user?.name?.split(' ')[0] || 'there');
  // customers get a "Join session" button for online sessions; the owner always gets a link to the admin panel
  const button = forCustomer && s.mode === 'online' && booking.meetingLink && booking.status === 'confirmed'
    ? { label: 'Join session', url: booking.meetingLink }
    : { label: forCustomer ? 'View booking' : 'Open admin panel', url: manageUrl };

  let subject; let content; let attach = false;
  if (forCustomer) {
    if (kind === 'confirmed') { subject = `Your session is confirmed · ${shortWhen}`; content = { title: 'Your session is confirmed ✨', intro: `Hi ${name}, your <b>${esc(s.name)}</b> is booked. We have added a calendar file to this email so you do not miss it.` }; attach = true; }
    else if (kind === 'reminder_24h') { subject = `Reminder: your session is tomorrow · ${shortWhen}`; content = { title: 'Your session is tomorrow', intro: `Hi ${name}, a friendly reminder about your <b>${esc(s.name)}</b>. Find a quiet space and bring any questions you would like to explore.` }; }
    else if (kind === 'reminder_1h') { subject = `Starting in 1 hour · ${shortWhen}`; content = { title: 'Your session starts in 1 hour', intro: `Hi ${name}, your <b>${esc(s.name)}</b> begins soon.` }; }
    else if (kind === 'rescheduled') { subject = `Your session was rescheduled · ${shortWhen}`; content = { title: 'Your session has a new time', intro: `Hi ${name}, your <b>${esc(s.name)}</b> now takes place at the time below. The calendar file is attached.` }; attach = true; }
    else if (kind === 'updated') { subject = 'Your session details were updated'; content = { title: 'Session details updated', intro: `Hi ${name}, we updated the details of your <b>${esc(s.name)}</b>. Please check them below.` }; }
    else {
      const refund = booking.payment.status === 'refunded' || booking.payment.status === 'refund_pending'
        ? `Your payment of ${paid} is being refunded to your original payment method (it can take 5-7 business days).`
        : booking.payment.status === 'paid' ? 'As the booking was cancelled close to the session time, the payment is non-refundable.' : '';
      subject = 'Your session was cancelled'; content = { title: 'Your session was cancelled', intro: `Hi ${name}, your <b>${esc(s.name)}</b> on ${esc(shortWhen)} has been cancelled.${booking.cancelReason ? ` Reason: ${esc(booking.cancelReason)}.` : ''} ${esc(refund)}` };
    }
  } else if (kind === 'confirmed') { subject = `New booking: ${user?.name} · ${s.name} · ${shortWhen}`; content = { title: 'New session booked', intro: `<b>${esc(user?.name)}</b> booked <b>${esc(s.name)}</b>.` }; attach = true; }
  else if (kind === 'reminder_24h') { subject = `Tomorrow: ${s.name} with ${user?.name} · ${shortWhen}`; content = { title: 'Session in 24 hours', intro: `You have <b>${esc(s.name)}</b> with <b>${esc(user?.name)}</b> tomorrow.` }; }
  else if (kind === 'reminder_1h') { subject = `Starting in 1 hour: ${s.name} with ${user?.name}`; content = { title: 'Session starts in 1 hour', intro: `<b>${esc(s.name)}</b> with <b>${esc(user?.name)}</b> begins soon.` }; }
  else if (kind === 'rescheduled') { subject = `Rescheduled: ${user?.name} · ${shortWhen}`; content = { title: 'Booking rescheduled', intro: `<b>${esc(user?.name)}</b>'s session moved to the time below.` }; attach = true; }
  else { subject = `Cancelled: ${user?.name} · ${s.name}`; content = { title: 'Booking cancelled', intro: `<b>${esc(user?.name)}</b>'s session (${esc(shortWhen)}) was cancelled by ${esc(booking.cancelledBy || 'system')}.${booking.cancelReason ? ` Reason: ${esc(booking.cancelReason)}.` : ''}` }; }

  const { html, text } = layout({ ...content, preheader: `${s.name} · ${shortWhen}`, details, button });
  const attachments = attach
    ? [{ filename: 'session.ics', content: Buffer.from(buildIcs({ uid: booking.id, start: booking.startAt, end: booking.endAt, summary: `${s.name} · ${env.APP_NAME}`, description: `Booking ${booking.bookingNumber}`, location: s.mode === 'online' ? booking.meetingLink : s.location, url: s.mode === 'online' ? booking.meetingLink : undefined, organizerName: env.APP_NAME })).toString('base64') }]
    : undefined;
  return { subject, html, text, attachments };
}
