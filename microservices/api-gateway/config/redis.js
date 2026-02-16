import { createClient } from 'redis';
import logger from './logger.js';

let redisClient = null;

export async function getRedisClient() {
    if (redisClient && redisClient.isOpen) {
        return redisClient;
    }

    try {
        redisClient = createClient({
            url: process.env.REDIS_URL || 'redis://localhost:6379',
            socket: {
                reconnectStrategy: (retries) => {
                    if (retries > 10) {
                        logger.error('Redis reconnection failed after 10 attempts');
                        return new Error('Redis reconnection failed');
                    }
                    return Math.min(retries * 100, 3000);
                }
            }
        });

        redisClient.on('error', (err) => {
            logger.error('Redis client error:', err);
        });

        redisClient.on('connect', () => {
            logger.info('Redis client connected');
        });

        redisClient.on('ready', () => {
            logger.info('Redis client ready');
        });

        redisClient.on('reconnecting', () => {
            logger.warn('Redis client reconnecting');
        });

        await redisClient.connect();
        return redisClient;
    } catch (error) {
        logger.error('Failed to connect to Redis:', error);
        throw error;
    }
}

export async function closeRedisClient() {
    if (redisClient && redisClient.isOpen) {
        await redisClient.quit();
        logger.info('Redis client disconnected');
    }
}

export default { getRedisClient, closeRedisClient };
