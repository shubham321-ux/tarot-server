import env from '#config/env';

export class MailError extends Error {
  constructor(message, { retryable, status } = {}) {
    super(message);
    this.retryable = Boolean(retryable);
    this.status = status;
  }
}

export const isConfigured = () => Boolean(env.RESEND_API_KEY && env.MAIL_FROM);

/** https://resend.com/docs/api-reference/emails/send-email  (plain REST, no SDK needed) */
export async function sendEmail({ to, subject, html, text, attachments, idempotencyKey }) {
  let res;
  try {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey.slice(0, 250) }), // retries can never double-send
      },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [to],
        subject,
        html,
        text,
        ...(env.MAIL_REPLY_TO && { reply_to: env.MAIL_REPLY_TO }),
        ...(attachments?.length && { attachments }),
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    throw new MailError(`Network error: ${err.message}`, { retryable: true });
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) return { id: data.id };
  // 429 (rate limit) and 5xx are temporary; other 4xx (bad address, unverified domain...) will not fix themselves
  throw new MailError(data.message || `Resend error ${res.status}`, { retryable: res.status === 429 || res.status >= 500, status: res.status });
}
