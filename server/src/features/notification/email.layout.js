import env from '#config/env';

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** rows: [[label, value]] -> HTML table + plain-text twin. Values are escaped here. */
export function detailsTable(rows) {
  const clean = rows.filter(([, v]) => v);
  const html = clean
    .map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;color:#6b7280;font-size:14px;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:8px 0;font-size:14px;color:#111827;font-weight:600">${esc(v)}</td></tr>`)
    .join('');
  return { html: `<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;border-top:1px solid #e5e7eb;margin:18px 0">${html}</table>`, text: clean.map(([k, v]) => `${k}: ${v}`).join('\n') };
}

/** One responsive, inline-styled layout for every email (works in Gmail/Outlook/Apple Mail). */
export function layout({ title, preheader, intro, details, button, footer }) {
  const btn = button
    ? `<p style="margin:24px 0 8px"><a href="${esc(button.url)}" style="background:#6b46ff;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:15px;display:inline-block">${esc(button.label)}</a></p>`
    : '';
  const html = `<!doctype html><html><body style="margin:0;background:#f3f4f8;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader || '')}</span>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb">
<tr><td style="background:linear-gradient(135deg,#6b46ff,#c084fc);padding:22px 28px;color:#ffffff;font-size:18px;font-weight:700">🔮 ${esc(env.APP_NAME)}</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 10px;font-size:21px;color:#111827">${esc(title)}</h1>
<p style="margin:0;font-size:15px;line-height:1.55;color:#374151">${intro}</p>
${details?.html ?? ''}${btn}
<p style="margin:22px 0 0;font-size:12px;color:#9ca3af">${footer ?? `You are receiving this because of a booking on ${esc(env.APP_NAME)}.`}</p>
</td></tr></table></td></tr></table></body></html>`;
  const strip = (s = '') => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const text = [title, '', strip(intro), details?.text, button && `${button.label}: ${button.url}`, '', strip(footer ?? '')].filter((x) => x !== undefined && x !== null).join('\n');
  return { html, text };
}
