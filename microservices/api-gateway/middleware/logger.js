import logger from '../config/logger.js';

/**
 * Request logging middleware
 * Logs all incoming requests with timing information
 */
export default function loggerMiddleware(req, res, next) {
    const startTime = Date.now();

    // Log request
    logger.info('Incoming request', {
        method: req.method,
        path: req.path,
        query: req.query,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        correlationId: req.correlationId,
        userId: req.user?.userId
    });

    // Capture response
    const originalSend = res.send;
    res.send = function (data) {
        const duration = Date.now() - startTime;

        logger.info('Request completed', {
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            duration: `${duration}ms`,
            correlationId: req.correlationId,
            userId: req.user?.userId
        });

        res.send = originalSend;
        return originalSend.call(this, data);
    };

    next();
}
