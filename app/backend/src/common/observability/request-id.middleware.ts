import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

export function RequestIdMiddleware() {
  return (req: Request, res: Response, next: NextFunction) => {
    const existing = req.headers['x-request-id'];
    const requestId =
      typeof existing === 'string' && existing.trim().length > 0
        ? existing
        : randomUUID();

    (req as any).id = requestId;
    res.setHeader('x-request-id', requestId);
    next();
  };
}

