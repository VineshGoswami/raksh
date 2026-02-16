import logger from '../config/logger.js';

/**
 * Centralized error handling middleware
 * Catches all errors and returns consistent error responses
 */
export default function errorHandler(err, req, res, next) {
    // Log the error with correlation ID
    logger.error('Error occurred', {
        error: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method,
        correlationId: req.correlationId,
        userId: req.user?.userId
    });

    // Default error response
    let statusCode = err.statusCode || 500;
    let errorResponse = {
        success: false,
        error: err.name || 'InternalServerError',
        message: err.message || 'An unexpected error occurred',
        correlationId: req.correlationId
    };

    // Handle specific error types
    if (err.name === 'ValidationError') {
        statusCode = 400;
        errorResponse.details = err.details;
    } else if (err.name === 'UnauthorizedError') {
        statusCode = 401;
    } else if (err.name === 'ForbiddenError') {
        statusCode = 403;
    } else if (err.name === 'NotFoundError') {
        statusCode = 404;
    } else if (err.name === 'ConflictError') {
        statusCode = 409;
    } else if (err.name === 'ServiceUnavailableError') {
        statusCode = 503;
        errorResponse.message = 'Service temporarily unavailable. Please try again later.';
    }

    // Don't expose internal error details in production
    if (process.env.NODE_ENV === 'production' && statusCode === 500) {
        errorResponse.message = 'An internal server error occurred';
        delete errorResponse.stack;
    } else if (process.env.NODE_ENV !== 'production') {
        errorResponse.stack = err.stack;
    }

    res.status(statusCode).json(errorResponse);
}

/**
 * Custom error classes for different error types
 */
export class ValidationError extends Error {
    constructor(message, details) {
        super(message);
        this.name = 'ValidationError';
        this.statusCode = 400;
        this.details = details;
    }
}

export class UnauthorizedError extends Error {
    constructor(message = 'Unauthorized') {
        super(message);
        this.name = 'UnauthorizedError';
        this.statusCode = 401;
    }
}

export class ForbiddenError extends Error {
    constructor(message = 'Forbidden') {
        super(message);
        this.name = 'ForbiddenError';
        this.statusCode = 403;
    }
}

export class NotFoundError extends Error {
    constructor(message = 'Resource not found') {
        super(message);
        this.name = 'NotFoundError';
        this.statusCode = 404;
    }
}

export class ServiceUnavailableError extends Error {
    constructor(message = 'Service unavailable') {
        super(message);
        this.name = 'ServiceUnavailableError';
        this.statusCode = 503;
    }
}
