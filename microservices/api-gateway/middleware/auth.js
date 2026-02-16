import jwt from 'jsonwebtoken';
import logger from '../config/logger.js';

/**
 * JWT Authentication Middleware
 * Validates JWT tokens and attaches user context to request
 */
export default function authMiddleware(req, res, next) {
    try {
        // Extract token from Authorization header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized',
                message: 'No token provided. Please include Authorization header with Bearer token.'
            });
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        // Verify JWT token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Attach user context to request for downstream services
        req.user = {
            userId: decoded.userId,
            role: decoded.role || 'user',
            iat: decoded.iat,
            exp: decoded.exp
        };

        // Add user context to request headers for microservices
        req.headers['x-user-id'] = decoded.userId;
        req.headers['x-user-role'] = decoded.role || 'user';

        logger.debug('Authentication successful', {
            userId: decoded.userId,
            correlationId: req.correlationId
        });

        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                error: 'TokenExpired',
                message: 'Your session has expired. Please login again.'
            });
        }

        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                error: 'InvalidToken',
                message: 'Invalid authentication token.'
            });
        }

        logger.error('Authentication error:', {
            error: error.message,
            correlationId: req.correlationId
        });

        return res.status(500).json({
            success: false,
            error: 'AuthenticationError',
            message: 'An error occurred during authentication.'
        });
    }
}
