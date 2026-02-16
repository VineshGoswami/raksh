import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createProxyMiddleware } from 'http-proxy-middleware';
import authMiddleware from './middleware/auth.js';
import rateLimitMiddleware from './middleware/rateLimit.js';
import errorHandler from './middleware/errorHandler.js';
import loggerMiddleware from './middleware/logger.js';
import correlationId from './utils/correlationId.js';
import healthRouter from './routes/health.js';
import proxyRouter from './routes/proxy.js';
import logger from './config/logger.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware chain
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3001',
    credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Add correlation ID to all requests for tracing
app.use(correlationId);

// Request logging
app.use(loggerMiddleware);

// Health check endpoint (no auth required)
app.use('/health', healthRouter);

// Public endpoints (no auth required)
app.post('/api/auth/login', (req, res) => {
    // TODO: Implement actual authentication logic
    // For now, return a mock JWT token
    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
        { userId: 'user123', role: 'admin' },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRY || '15m' }
    );

    res.json({
        success: true,
        token,
        expiresIn: process.env.JWT_EXPIRY || '15m'
    });
});

// Apply rate limiting to all API routes
app.use('/api', rateLimitMiddleware);

// Apply authentication to all API routes (except auth endpoints)
app.use('/api', (req, res, next) => {
    if (req.path.startsWith('/auth/')) {
        return next();
    }
    return authMiddleware(req, res, next);
});

// Proxy routes to microservices
app.use('/api', proxyRouter);

// Error handling middleware (must be last)
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Route not found',
        path: req.path
    });
});

// Graceful shutdown
process.on('SIGTERM', () => {
    logger.info('SIGTERM signal received: closing HTTP server');
    server.close(() => {
        logger.info('HTTP server closed');
        process.exit(0);
    });
});

const server = app.listen(PORT, () => {
    logger.info(`🚀 API Gateway running on port ${PORT}`);
    logger.info(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    logger.info(`🔒 CORS enabled for: ${process.env.CORS_ORIGIN || 'http://localhost:3001'}`);
});

export default app;
