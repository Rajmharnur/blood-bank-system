export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  if (err?.code === 'P2002') {
    return res.status(409).json({
      error: 'A record with this unique value already exists',
      target: err.meta?.target,
    });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ error: 'Requested record not found' });
  }

  const status = err.statusCode || 500;
  const message = status >= 500 ? 'Internal server error' : err.message;

  if (status >= 500) {
    console.error('[ERROR]', err);
  }

  res.status(status).json({ error: message });
}
