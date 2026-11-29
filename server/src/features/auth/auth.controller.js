import asyncHandler from '#common/utils/asyncHandler';
import ApiError from '#common/utils/ApiError';
import { sendSuccess } from '#common/utils/response';
import { buildAuthContext } from '#common/utils/permissions';
import { issueCsrfToken } from '#common/middleware/csrf';
import {
  regenerateSession, saveSession, destroySession, clearSessionCookie, sessionMeta,
  revokeUserSessions, listUserSessions, revokeSessionByPublicId,
} from '#common/utils/session';
import * as service from '#features/auth/auth.service';
import { authPayload } from '#features/auth/auth.helpers';

/** Start a fresh session (new id => no session fixation) and return the new CSRF token. */
async function startSession(req, user) {
  await regenerateSession(req);
  req.session.userId = user.id;
  req.session.meta = sessionMeta(req);
  const csrfToken = issueCsrfToken(req);
  await saveSession(req);
  return csrfToken;
}

export const csrf = asyncHandler(async (req, res) => sendSuccess(res, { csrfToken: issueCsrfToken(req) }));

export const register = asyncHandler(async (req, res) => {
  const user = await service.register(req.body);
  sendSuccess(res, { user }, { status: 201 });
});

export const login = asyncHandler(async (req, res) => {
  const user = await service.verifyCredentials(req.body);
  const csrfToken = await startSession(req, user);
  sendSuccess(res, { ...authPayload(user, buildAuthContext(user)), csrfToken });
});

export const logout = asyncHandler(async (req, res) => {
  await destroySession(req);
  clearSessionCookie(res);
  sendSuccess(res, { message: 'Logged out' });
});

export const logoutAll = asyncHandler(async (req, res) => {
  await revokeUserSessions(req.user.id);
  clearSessionCookie(res);
  sendSuccess(res, { message: 'Logged out from all devices' });
});

export const me = asyncHandler(async (req, res) => sendSuccess(res, authPayload(req.user, req.auth)));

export const changePassword = asyncHandler(async (req, res) => {
  await service.changePassword(req.user.id, req.body);
  await revokeUserSessions(req.user.id); // every device must sign in again
  const user = req.user;
  user.mustChangePassword = false;
  const csrfToken = await startSession(req, user); // keep THIS device signed in with a fresh session
  sendSuccess(res, { message: 'Password changed', csrfToken });
});

export const sessions = asyncHandler(async (req, res) =>
  sendSuccess(res, await listUserSessions(req.user.id, req.sessionID)),
);

export const revokeSession = asyncHandler(async (req, res) => {
  if (!(await revokeSessionByPublicId(req.user.id, req.params.id))) throw ApiError.notFound('Session not found');
  sendSuccess(res, { message: 'Session revoked' });
});
