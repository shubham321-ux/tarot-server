import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { sessionCookieName, clearCookieOptions } from '#config/session';

export const regenerateSession = (req) =>
  new Promise((resolve, reject) => req.session.regenerate((e) => (e ? reject(e) : resolve())));
export const saveSession = (req) =>
  new Promise((resolve, reject) => req.session.save((e) => (e ? reject(e) : resolve())));
export const destroySession = (req) =>
  new Promise((resolve, reject) => req.session.destroy((e) => (e ? reject(e) : resolve())));
export const clearSessionCookie = (res) => res.clearCookie(sessionCookieName, clearCookieOptions);

const sessions = () => mongoose.connection.collection('sessions');
const publicId = (sid) => crypto.createHash('sha256').update(String(sid)).digest('hex').slice(0, 16);

export const sessionMeta = (req) => ({
  ip: req.ip,
  userAgent: (req.get('user-agent') || '').slice(0, 255),
  createdAt: new Date().toISOString(),
});

/** Kill every session of a user (optionally keeping one). */
export const revokeUserSessions = (userId, exceptSid) =>
  sessions().deleteMany({ 'session.userId': String(userId), ...(exceptSid && { _id: { $ne: exceptSid } }) });

export async function listUserSessions(userId, currentSid) {
  const docs = await sessions().find({ 'session.userId': String(userId) }).toArray();
  return docs.map((d) => ({
    id: publicId(d._id), // never expose the real session id
    current: d._id === currentSid,
    ip: d.session?.meta?.ip,
    userAgent: d.session?.meta?.userAgent,
    createdAt: d.session?.meta?.createdAt,
    expiresAt: d.expires,
  }));
}

export async function revokeSessionByPublicId(userId, id) {
  const docs = await sessions().find({ 'session.userId': String(userId) }, { projection: { _id: 1 } }).toArray();
  const match = docs.find((d) => publicId(d._id) === id);
  if (!match) return false;
  await sessions().deleteOne({ _id: match._id });
  return true;
}
