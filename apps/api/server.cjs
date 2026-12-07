/**
 * Placeholder Fluid entry — overwritten by scripts/build-vercel-bundle.mjs on Vercel.
 */
module.exports = async function vercelApiHandlerPlaceholder(_req, res) {
  res.statusCode = 503;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ error: 'api_bundle_not_built' }));
};
