import { rateLimit } from 'express-rate-limit';

/**
 * Пять неудачных входов с одного IP за 15 минут. Удачные не считаются: токен живёт в памяти страницы,
 * поэтому администратор входит заново после каждого обновления. `@nestjs/throttler` так не умеет.
 */
export const loginLimit = () =>
  rateLimit({
    windowMs: 15 * 60_000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      const { resetTime } = (req as unknown as { rateLimit: { resetTime: Date } }).rateLimit;
      const minutes = Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 60_000));
      res.status(429).json({
        statusCode: 429,
        message: `Слишком много неудачных попыток входа. Попробуйте через ${minutes} мин.`,
      });
    },
  });
