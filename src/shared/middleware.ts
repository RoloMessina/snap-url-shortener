import type { Request, Response, NextFunction } from 'express'

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now()
  res.on('finish', () => {
    const ms = Date.now() - start
    console.log(`${req.method} ${req.path} → ${res.statusCode} (${ms}ms)`)
  })
  next()
}

export function notFound(req: Request, res: Response): void {
  res.status(404).json({ error: `Cannot ${req.method} ${req.path}` })
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const isDev = process.env.NODE_ENV !== 'production'
  res.status(500).json({
    error: 'Internal server error',
    ...(isDev && { message: err.message }),
  })
}
