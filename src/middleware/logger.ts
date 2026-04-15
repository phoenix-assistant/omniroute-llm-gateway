import winston from 'winston';

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json(),
  ),
  transports: [new winston.transports.Console({ format: winston.format.combine(winston.format.colorize(), winston.format.simple()) })],
});

export function requestLogger() {
  return (req: any, _res: any, next: any) => {
    const start = Date.now();
    const origEnd = _res.end;
    _res.end = function (...args: any[]) {
      logger.info({ method: req.method, path: req.path, status: _res.statusCode, ms: Date.now() - start });
      origEnd.apply(_res, args);
    };
    next();
  };
}
