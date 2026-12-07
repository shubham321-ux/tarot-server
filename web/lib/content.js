// Text content kept in one place so it is easy to edit. Answers are written "answer first" (the first sentence
// answers the question on its own): that is what Google snippets and AI assistants quote.
import { site } from '@/lib/site';
import { MODE } from '@/lib/format';

const p = site.policies;

export const sessionFaqs = [
  { q: 'How does an online tarot session work?', a: `You pick a time, pay securely, and receive a confirmation email with a private video link and a calendar file. At the session time you open the link, no app or account is needed. ${site.owner.name} guides the reading live, and you can ask questions throughout.` },
  { q: 'Can I reschedule or cancel a tarot session?', a: `Yes. You can reschedule up to ${p.rescheduleHours} hours before the session, and cancel with a full refund up to ${p.cancelHours} hours before. Later cancellations are not refunded. You manage this from your account.` },
  { q: 'How do I get reminders?', a: 'We email you 24 hours and 1 hour before your session, and we send the same reminders to the reader, so nobody misses a booking.' },
  { q: 'How long is the slot held while I pay?', a: `Your chosen time is held for ${p.paymentPending} minutes while you complete payment. If payment is not completed, the time is released for other people.` },
  { q: 'What should I prepare before a reading?', a: 'Think of one or two questions or areas of life you want to explore, find a quiet place, and keep a notebook nearby. There is nothing else to prepare.' },
  { q: 'Is tarot a prediction of the future?', a: 'Tarot is a reflection tool: the cards help you look at a situation from new angles and consider your options. Sessions are for guidance and inspiration, not guaranteed predictions, and are not a substitute for medical, legal or financial advice.' },
];

export const shopFaqs = [
  { q: 'Are the crystals natural?', a: 'Every listing states the crystal type, origin (where known), size and weight so you know exactly what you receive. Each stone is unique, so colour and pattern can differ slightly from the photos.' },
  { q: 'How do I cleanse and care for my crystals?', a: 'Gently wipe with a soft dry cloth and keep delicate stones away from long direct sunlight, water and harsh chemicals. Each product page lists care notes specific to that crystal.' },
  { q: 'How much is shipping, and how long does it take?', a: `Shipping is free on orders over ₹${p.freeShippingOver}. A small flat fee applies below that. You receive tracking details by email once your order ships.` },
  { q: 'Which payment methods do you accept?', a: 'You can pay online by UPI, cards or net banking through Razorpay, or choose cash on delivery for eligible orders. Payments are processed by Razorpay; we never see or store your card details.' },
  { q: 'Can I return a crystal?', a: 'If something arrives damaged or not as described, contact us and we will make it right. See the refunds page for details and timelines.' },
];

export const generalFaqs = [...sessionFaqs.slice(0, 3), ...shopFaqs.slice(0, 3)];

export const howItWorks = [
  { title: 'Choose your session', text: `Pick a reading that fits you: ${Object.values(MODE).join(', ').toLowerCase()}.` },
  { title: 'Pick a time and pay', text: 'See real free slots in your own time zone and pay securely in under a minute.' },
  { title: 'Meet and reflect', text: 'Get a confirmation with your video link, reminders 24 hours and 1 hour before, then enjoy your reading.' },
];

// Simple legal-style pages. Review and adjust them for your business before launch.
export const policies = {
  'privacy-policy': { title: 'Privacy Policy', description: `How ${site.name} collects, uses and protects your personal information.`, sections: [
    ['What we collect', 'Your name, email, phone number and delivery address when you create an account, order or book a session; the questions or notes you choose to share; and basic technical data such as pages visited.'],
    ['How we use it', 'To process orders and bookings, send confirmations and reminders, provide support, prevent fraud and improve the website. We do not sell your personal data.'],
    ['Payments', 'Payments are handled by Razorpay. Your card or UPI details go directly to Razorpay and are never stored on our servers.'],
    ['Email', 'We send transactional emails (confirmations, reminders, order updates) through our email provider. You can contact us to stop non-essential emails.'],
    ['Your rights', `You can ask to see, correct or delete your data at any time by emailing ${site.contact.email}.`],
  ] },
  terms: { title: 'Terms of Service', description: `The terms for using ${site.name}, ordering crystals and booking tarot sessions.`, sections: [
    ['Nature of our services', 'Tarot sessions are offered for guidance, reflection and entertainment. They are not medical, legal, financial or psychological advice and no outcome is guaranteed.'],
    ['Bookings', `Booking times are held for ${p.paymentPending} minutes while payment is completed. Sessions can be rescheduled up to ${p.rescheduleHours} hours before they start.`],
    ['Orders and pricing', 'Prices are in Indian rupees. We may cancel an order if an item is unavailable and will refund any payment in full.'],
    ['Accounts', 'Please keep your login details private. You are responsible for activity on your account.'],
    ['Changes', 'We may update these terms. The date of the latest version is shown on this page.'],
  ] },
  'refund-policy': { title: 'Refunds & Cancellations', description: 'Refund rules for crystal orders and tarot session cancellations.', sections: [
    ['Tarot sessions', `Cancel at least ${p.cancelHours} hours before your session for a full refund to your original payment method. Cancellations closer to the session time are not refunded. If we cancel, you always receive a full refund.`],
    ['Rescheduling', `You can move a session to another free time up to ${p.rescheduleHours} hours before it starts, free of charge.`],
    ['Crystal orders', 'You can cancel an order before it is shipped for a full refund. If an item arrives damaged or not as described, contact us within 7 days with photos and we will repair, replace or refund it.'],
    ['Refund timing', 'Approved refunds are sent to your original payment method and usually appear within 5-7 business days.'],
  ] },
  'shipping-policy': { title: 'Shipping Policy', description: 'Delivery areas, charges and timelines for crystal orders.', sections: [
    ['Where we ship', 'We ship across India. Orders are packed carefully to protect delicate stones.'],
    ['Charges', `Shipping is free on orders over ₹${p.freeShippingOver}. A small flat fee is shown at checkout for smaller orders.`],
    ['Timelines', 'Orders are usually dispatched within 1-3 business days. You receive an email with tracking details once your order ships.'],
    ['Damaged parcels', 'Please record a short unboxing video if a parcel looks damaged and contact us within 48 hours.'],
  ] },
};
