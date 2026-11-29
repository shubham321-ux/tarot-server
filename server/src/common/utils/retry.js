import mongoose from 'mongoose';

/** Re-run a read-modify-save when a concurrent request bumped the document version. */
export async function withVersionRetry(fn, attempts = 3) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (err) {
      if (!(err instanceof mongoose.Error.VersionError) || i >= attempts) throw err;
    }
  }
}
