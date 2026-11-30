import ApiError from '#common/utils/ApiError';
import { uniqueSlug } from '#common/utils/text';
import SessionType from '#features/sessiontype/sessiontype.model';
import Booking from '#features/booking/booking.model';
import { STEP } from '#features/availability/availability.service';

function check(data) {
  const step = STEP();
  if (data.durationMinutes % step || (data.bufferMinutes ?? 0) % step) {
    throw ApiError.badRequest(`Duration and buffer must be multiples of ${step} minutes`, { code: 'INVALID_DURATION' });
  }
  if (data.mode === 'in_person' && !data.location) throw ApiError.badRequest('Location is required for in-person sessions', { code: 'LOCATION_REQUIRED' });
}

export const toPublicType = (t) => ({
  id: t._id, name: t.name, slug: t.slug, description: t.description, durationMinutes: t.durationMinutes, price: t.price,
  mode: t.mode, location: t.mode === 'in_person' ? t.location : undefined, minNoticeHours: t.minNoticeHours, maxAdvanceDays: t.maxAdvanceDays,
});

export const listPublic = async () => (await SessionType.find({ isActive: true }).sort({ sortOrder: 1, price: 1 }).lean()).map(toPublicType);
export const listAll = () => SessionType.find().sort({ sortOrder: 1, createdAt: 1 });

export async function createType(data, actor) {
  check(data);
  return SessionType.create({ ...data, slug: await uniqueSlug(SessionType, data.name), createdBy: actor.user._id });
}

export async function updateType(id, data) {
  const type = await SessionType.findById(id);
  if (!type) throw ApiError.notFound('Session type not found');
  const merged = { durationMinutes: type.durationMinutes, bufferMinutes: type.bufferMinutes, mode: type.mode, location: type.location, ...data };
  check(merged);
  for (const k of ['meetingLink']) if (data[k] === null) data[k] = undefined;
  type.set(data);
  await type.save(); // existing bookings keep their own snapshot
  return type;
}

export async function deleteType(id) {
  const type = await SessionType.findById(id);
  if (!type) throw ApiError.notFound('Session type not found');
  if (await Booking.exists({ sessionType: id })) throw ApiError.conflict('This session has bookings. Hide it instead of deleting.', { code: 'IN_USE' });
  await type.deleteOne();
}
