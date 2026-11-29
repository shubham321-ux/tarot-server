import crypto from 'node:crypto';

export const slugify = (s) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100);

/** slug, slug-2f9a… until it is free in `Model` (checks the unique `slug` field). */
export async function uniqueSlug(Model, base, excludeId) {
  const root = slugify(base) || 'item';
  let slug = root;
  for (let i = 0; i < 5; i++) {
    const clash = await Model.exists({ slug, ...(excludeId && { _id: { $ne: excludeId } }) });
    if (!clash) return slug;
    slug = `${root}-${crypto.randomBytes(2).toString('hex')}`;
  }
  return `${root}-${crypto.randomBytes(4).toString('hex')}`;
}
