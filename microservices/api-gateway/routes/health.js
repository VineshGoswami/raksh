import express from 'express';
import axios from 'axios';
import { services } from '../config/services.js';
import logger from '../config/logger.js';

const router = express.Router();

/**
 * Health check endpoint
 * Aggregates health status from all microservices
 */
router.get('/', async (req, res) => {
    const healthChecks = {
        gateway: {
            status: 'healthy',
            timestamp: new Date().toISOString(),
            uptime: process.uptime()
        },
        services: {}
    };

    // Check health of all microservices
    const healthPromises = Object.entries(services).map(async ([key, service]) => {
        try {
            const response = await axios.get(
                `${service.url}${service.healthEndpoint}`,
                { timeout: 5000 }
            );

            healthChecks.services[key] = {
                name: service.name,
                status: 'healthy',
                responseTime: response.headers['x-response-time'] || 'N/A'
            };
        } catch (error) {
            healthChecks.services[key] = {
                name: service.name,
                status: 'unhealthy',
                error: error.message
            };

            logger.warn(`Health check failed for ${service.name}`, {
                error: error.message
            });
        }
    });

    await Promise.all(healthPromises);

    // Determine overall health status
    const allHealthy = Object.values(healthChecks.services).every(
        service => service.status === 'healthy'
    );

    healthChecks.overall = allHealthy ? 'healthy' : 'degraded';

    const statusCode = allHealthy ? 200 : 503;
    res.status(statusCode).json(healthChecks);
});

export default router;
