const CODES = {
  400: 'BAD_REQUEST', 401: 'UNAUTHENTICATED', 403: 'FORBIDDEN', 404: 'NOT_FOUND', 409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE', 415: 'UNSUPPORTED_MEDIA_TYPE', 423: 'LOCKED', 429: 'RATE_LIMITED',
};

export default class ApiError extends Error {
  constructor(status, message, { code, details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code ?? CODES[status] ?? 'INTERNAL_ERROR';
    this.details = details;
    this.isOperational = true;
  }
  static badRequest = (m = 'Bad request', o) => new ApiError(400, m, o);
  static unauthorized = (m = 'Authentication required', o) => new ApiError(401, m, o);
  static forbidden = (m = 'Forbidden', o) => new ApiError(403, m, o);
  static notFound = (m = 'Not found', o) => new ApiError(404, m, o);
  static conflict = (m = 'Conflict', o) => new ApiError(409, m, o);
}
