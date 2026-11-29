/** For PUBLIC, cookie-less GET endpoints (catalog). Browsers 60s, CDN 5 min, stale-while-revalidate 10 min. */
export const publicCache = (maxAge = 60, sMaxAge = 300) => (req, res, next) => {
  res.setHeader('Cache-Control', `public, max-age=${maxAge}, s-maxage=${sMaxAge}, stale-while-revalidate=600`);
  next();
};
