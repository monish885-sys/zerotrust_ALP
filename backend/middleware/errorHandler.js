export class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
    this.name = 'AppError';
  }
}

export function errorHandler(err, req, res, next) {
  const status = err.status ?? 500;
  const message = status === 500 ? 'Internal server error' : (err.message || 'Internal server error');
  if (status === 500) console.error(err);
  res.status(status).json({ error: message });
}
