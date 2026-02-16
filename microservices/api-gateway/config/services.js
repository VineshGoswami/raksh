// Service registry for microservices
export const services = {
    prediction: {
        name: 'Prediction Service',
        url: process.env.PREDICTION_SERVICE_URL || 'http://prediction-service:5001',
        healthEndpoint: '/health',
        timeout: 30000,
        circuitBreaker: {
            failureThreshold: 3,
            resetTimeout: 30000
        }
    },
    geospatial: {
        name: 'Geospatial Service',
        url: process.env.GEOSPATIAL_SERVICE_URL || 'http://geospatial-service:5002',
        healthEndpoint: '/health',
        timeout: 30000,
        circuitBreaker: {
            failureThreshold: 3,
            resetTimeout: 30000
        }
    },
    alert: {
        name: 'Alert Engine',
        url: process.env.ALERT_ENGINE_URL || 'http://alert-engine:5003',
        healthEndpoint: '/health',
        timeout: 15000,
        circuitBreaker: {
            failureThreshold: 3,
            resetTimeout: 30000
        }
    },
    ingestion: {
        name: 'Data Ingestion',
        url: process.env.DATA_INGESTION_URL || 'http://data-ingestion:5004',
        healthEndpoint: '/health',
        timeout: 15000,
        circuitBreaker: {
            failureThreshold: 3,
            resetTimeout: 30000
        }
    },
    broadcast: {
        name: 'Broadcast Service',
        url: process.env.BROADCAST_SERVICE_URL || 'http://broadcast-service:5005',
        healthEndpoint: '/health',
        timeout: 10000,
        circuitBreaker: {
            failureThreshold: 3,
            resetTimeout: 30000
        }
    }
};

// Route mapping to services
export const routeMap = {
    '/api/predictions': 'prediction',
    '/api/geospatial': 'geospatial',
    '/api/alerts': 'alert',
    '/api/ingest': 'ingestion',
    '/api/broadcast': 'broadcast'
};

export default { services, routeMap };
