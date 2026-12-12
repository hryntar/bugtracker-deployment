import { Request, Response, NextFunction } from 'express';
import client from 'prom-client';

export const register = new client.Registry();

// Process-level metrics: CPU, memory, event loop lag, GC, open handles
client.collectDefaultMetrics({ register, prefix: 'bugtracker_' });

const httpRequestDuration = new client.Histogram({
   name: 'http_request_duration_seconds',
   help: 'Duration of HTTP requests handled by the API',
   labelNames: ['method', 'route', 'status_code'] as const,
   buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
   registers: [register],
});

/**
 * Records every request in a histogram. The route label uses the Express route
 * pattern (e.g. /api/issues/:id), not the raw URL, to keep label cardinality low.
 */
export const metricsMiddleware = (req: Request, res: Response, next: NextFunction): void => {
   if (req.path === '/metrics') {
      return next();
   }

   const end = httpRequestDuration.startTimer();

   res.on('finish', () => {
      const route = req.route?.path ? `${req.baseUrl}${req.route.path}` : 'unmatched';
      end({ method: req.method, route, status_code: String(res.statusCode) });
   });

   next();
};

export const metricsHandler = async (_req: Request, res: Response): Promise<void> => {
   res.set('Content-Type', register.contentType);
   res.end(await register.metrics());
};
