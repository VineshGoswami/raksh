import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { services, routeMap } from '../config/services.js';
import { predictionRateLimiter } from '../middleware/rateLimit.js';
import logger from '../config/logger.js';

const router = express.Router();

/**
 * Circuit breaker state management
 * Tracks failures and opens circuit when threshold is reached
 */
const circuitBreakerState = {};

function initCircuitBreaker(serviceName) {
    if (!circuitBreakerState[serviceName]) {
        circuitBreakerState[serviceName] = {
            failures: 0,
            state: 'CLOSED', // CLOSED, OPEN, HALF_OPEN
            lastFailureTime: null,
            nextRetryTime: null
        };
    }
    return circuitBreakerState[serviceName];
}

function recordFailure(serviceName) {
    const breaker = initCircuitBreaker(serviceName);
    const service = services[serviceName];

    breaker.failures++;
    breaker.lastFailureTime = Date.now();

    if (breaker.failures >= service.circuitBreaker.failureThreshold) {
        breaker.state = 'OPEN';
        breaker.nextRetryTime = Date.now() + service.circuitBreaker.resetTimeout;

        logger.error(`Circuit breaker OPEN for ${service.name}`, {
            failures: breaker.failures,
            resetTimeout: service.circuitBreaker.resetTimeout
        });
    }
}

function recordSuccess(serviceName) {
    const breaker = initCircuitBreaker(serviceName);
    breaker.failures = 0;
    breaker.state = 'CLOSED';
    breaker.nextRetryTime = null;
}

function canAttemptRequest(serviceName) {
    const breaker = initCircuitBreaker(serviceName);

    if (breaker.state === 'CLOSED') {
        return true;
    }

    if (breaker.state === 'OPEN') {
        if (Date.now() >= breaker.nextRetryTime) {
            breaker.state = 'HALF_OPEN';
            logger.info(`Circuit breaker HALF_OPEN for ${services[serviceName].name}`);
            return true;
        }
        return false;
    }

    // HALF_OPEN state
    return true;
}

/**
 * Create proxy middleware for each service
 */
function createServiceProxy(serviceName) {
    const service = services[serviceName];

    return createProxyMiddleware({
        target: service.url,
        changeOrigin: true,
        timeout: service.timeout,
        pathRewrite: (path, req) => {
            // Remove the service prefix from the path
            const prefix = Object.keys(routeMap).find(key => routeMap[key] === serviceName);
            return path.replace(prefix, '');
        },
        onProxyReq: (proxyReq, req, res) => {
            // Check circuit breaker before sending request
            if (!canAttemptRequest(serviceName)) {
                res.status(503).json({
                    success: false,
                    error: 'ServiceUnavailable',
                    message: `${service.name} is temporarily unavailable. Please try again later.`,
                    correlationId: req.correlationId
                });
                return;
            }

            logger.debug(`Proxying request to ${service.name}`, {
                path: req.path,
                correlationId: req.correlationId
            });
        },
        onProxyRes: (proxyRes, req, res) => {
            // Record success for circuit breaker
            recordSuccess(serviceName);

            logger.debug(`Response from ${service.name}`, {
                statusCode: proxyRes.statusCode,
                correlationId: req.correlationId
            });
        },
        onError: (err, req, res) => {
            // Record failure for circuit breaker
            recordFailure(serviceName);

            logger.error(`Proxy error for ${service.name}`, {
                error: err.message,
                correlationId: req.correlationId
            });

            res.status(503).json({
                success: false,
                error: 'ServiceUnavailable',
                message: `${service.name} is currently unavailable. Please try again later.`,
                correlationId: req.correlationId
            });
        }
    });
}

/**
 * Route definitions with service proxies
 */

// Prediction Service routes (with stricter rate limiting)
router.use('/predictions', predictionRateLimiter, createServiceProxy('prediction'));

// Geospatial Service routes
router.use('/geospatial', createServiceProxy('geospatial'));

// Alert Engine routes
router.use('/alerts', createServiceProxy('alert'));

// Data Ingestion routes
router.use('/ingest', createServiceProxy('ingestion'));

// Broadcast Service routes (WebSocket handled separately)
router.use('/broadcast', createServiceProxy('broadcast'));

export default router;
