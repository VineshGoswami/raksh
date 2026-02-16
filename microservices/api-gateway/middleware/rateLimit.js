import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { getRedisClient } from '../config/redis.js';
import logger from '../config/logger.js';

/**
 * Redis-backed rate limiting middleware
 * Implements sliding window rate limiting per user and per IP
 */

// Initialize Redis store for rate limiting
let redisStore;

async function initializeRateLimitStore() {
    try {
        const client = await getRedisClient();
        redisStore = new RedisStore({
            client: client,
            prefix: 'rl:',
            sendCommand: (...args) => client.sendCommand(args)
        });
        logger.info('Rate limit Redis store initialized');
    } catch (error) {
        logger.error('Failed to initialize rate limit store:', error);
        // Fallback to memory store if Redis is unavailable
        redisStore = undefined;
    }
}

// Initialize on module load
initializeRateLimitStore();

// General rate limiter for all API endpoints
export const generalRateLimiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) || 60000, // 1 minute
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
    standardHeaders: true,
    legacyHeaders: false,
    store: redisStore,
    keyGenerator: (req) => {
        // Rate limit by user ID if authenticated, otherwise by IP
        return req.user?.userId || req.ip;
    },
    handler: (req, res) => {
        logger.warn('Rate limit exceeded', {
            ip: req.ip,
            userId: req.user?.userId,
            path: req.path,
            correlationId: req.correlationId
        });

        res.status(429).json({
            success: false,
            error: 'TooManyRequests',
            message: 'Rate limit exceeded. Please try again later.',
            retryAfter: Math.ceil(req.rateLimit.resetTime / 1000)
        });
    },
    skip: (req) => {
        // Skip rate limiting for health checks
        return req.path === '/health';
    }
});

// Stricter rate limiter for expensive prediction endpoints
export const predictionRateLimiter = rateLimit({
    windowMs: 60000, // 1 minute
    max: parseInt(process.env.RATE_LIMIT_PREDICTION_MAX) || 20,
    standardHeaders: true,
    legacyHeaders: false,
    store: redisStore,
    keyGenerator: (req) => {
        return req.user?.userId || req.ip;
    },
    handler: (req, res) => {
        logger.warn('Prediction rate limit exceeded', {
            ip: req.ip,
            userId: req.user?.userId,
            path: req.path,
            correlationId: req.correlationId
        });

        res.status(429).json({
            success: false,
            error: 'TooManyRequests',
            message: 'Prediction rate limit exceeded. Please reduce request frequency.',
            retryAfter: Math.ceil(req.rateLimit.resetTime / 1000)
        });
    }
});

export default generalRateLimiter;
