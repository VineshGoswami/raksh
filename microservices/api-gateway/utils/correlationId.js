import { v4 as uuidv4 } from 'uuid';

/**
 * Correlation ID middleware
 * Adds a unique correlation ID to each request for distributed tracing
 */
export default function correlationId(req, res, next) {
    // Check if correlation ID already exists in headers (from upstream service)
    const existingId = req.headers['x-correlation-id'];

    // Use existing ID or generate new one
    const correlationId = existingId || uuidv4();

    // Attach to request object
    req.correlationId = correlationId;

    // Add to response headers
    res.setHeader('X-Correlation-ID', correlationId);

    // Add to request headers for downstream services
    req.headers['x-correlation-id'] = correlationId;

    next();
}
