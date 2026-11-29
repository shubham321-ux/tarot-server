import mongoose from 'mongoose';
import ApiError from '#common/utils/ApiError';
import Address from '#features/address/address.model';

const MAX_ADDRESSES = 10;

async function makeDefault(userId, addressId) {
  await Address.updateMany({ user: userId, _id: mongoose.trusted({ $ne: addressId }) }, { $set: { isDefault: false } });
}

export const listAddresses = (userId) => Address.find({ user: userId }).sort({ isDefault: -1, createdAt: -1 });

export async function getAddress(userId, id) {
  const address = await Address.findOne({ _id: id, user: userId }); // always scoped to the owner (no IDOR)
  if (!address) throw ApiError.notFound('Address not found');
  return address;
}

export async function createAddress(userId, data) {
  const count = await Address.countDocuments({ user: userId });
  if (count >= MAX_ADDRESSES) throw ApiError.badRequest(`You can save up to ${MAX_ADDRESSES} addresses`, { code: 'ADDRESS_LIMIT' });
  const address = await Address.create({ ...data, user: userId, isDefault: count === 0 ? true : Boolean(data.isDefault) });
  if (address.isDefault) await makeDefault(userId, address._id);
  return address;
}

export async function updateAddress(userId, id, data) {
  const address = await getAddress(userId, id);
  address.set(data);
  if (data.isDefault === false && address.isModified('isDefault')) address.isDefault = true; // always keep one default
  await address.save();
  if (address.isDefault) await makeDefault(userId, address._id);
  return address;
}

export async function deleteAddress(userId, id) {
  const address = await getAddress(userId, id);
  await address.deleteOne();
  if (address.isDefault) {
    const next = await Address.findOne({ user: userId }).sort({ createdAt: -1 });
    if (next) await Address.updateOne({ _id: next._id }, { $set: { isDefault: true } });
  }
}
