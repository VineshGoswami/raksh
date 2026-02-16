# RakshaDhara Microservices Architecture

## 🏗️ Enterprise-Grade Disaster Intelligence Platform

This directory contains the microservices architecture for RakshaDhara, transforming the monolithic application into a scalable, fault-tolerant, distributed system aligned with Government of India (Namami Gange) requirements.

## 📋 Architecture Overview

### Services
1. **API Gateway** (Port 3000) - Node.js + Express
   - Single entry point with JWT authentication
   - Redis-backed rate limiting
   - Circuit breaker pattern for fault tolerance
   - Request routing to microservices

2. **Prediction Service** (Port 5001) - Python + FastAPI
   - AI/ML inference for flood and landslide predictions
   - Model versioning and caching
   - Async database operations

3. **Geospatial Service** (Port 5002) - Node.js + Express
   - PostGIS spatial queries
   - Evacuation routing (A* pathfinding)
   - Terrain analysis

4. **Alert Engine** (Port 5003) - Node.js + Express
   - Multi-channel alerts (SMS, WhatsApp, WebSocket)
   - Risk-based prioritization
   - Kafka event publishing

5. **Data Ingestion** (Port 5004) - Node.js + Express
   - High-volume sensor data ingestion
   - TimescaleDB hypertable management
   - Batch processing

6. **Broadcast Service** (Port 5005) - Node.js + Socket.IO
   - Real-time WebSocket updates
   - Kafka consumer for events
   - Room-based broadcasting

### Infrastructure
- **Redis** - Caching and rate limiting
- **Kafka** - Event streaming
- **PostgreSQL + PostGIS** - Relational and spatial data
- **TimescaleDB** - Time-series sensor data

## 🚀 Quick Start

### Prerequisites
- Docker Desktop (with Docker Compose)
- Node.js 18+ (for local development)
- Python 3.11+ (for local development)
- PostgreSQL 15+ (existing database)

### 1. Environment Setup

Copy the environment file:
```powershell
cp .env.microservices .env
```

Edit `.env` and update:
- `DB_PASSWORD` - Your PostgreSQL password
- `JWT_SECRET` - Generate a secure secret (min 32 characters)
- Optional: SMS/WhatsApp credentials for alerting

### 2. Start Infrastructure Services

Start Redis, Kafka, and TimescaleDB:
```powershell
docker-compose up -d redis zookeeper kafka timescaledb
```

Wait 30 seconds for services to initialize, then verify:
```powershell
docker-compose ps
```

### 3. Initialize TimescaleDB

The TimescaleDB schema will be automatically created on first startup. Verify:
```powershell
docker-compose exec timescaledb psql -U postgres -d rakshdhara_timeseries -c "\dt"
```

### 4. Start Microservices

#### Option A: Docker Compose (Recommended for Testing)
```powershell
docker-compose up -d
```

#### Option B: Local Development
Each service can be run locally for development:

**API Gateway:**
```powershell
cd api-gateway
npm install
npm run dev
```

**Prediction Service:**
```powershell
cd prediction-service
pip install -r requirements.txt
uvicorn main:app --reload --port 5001
```

Repeat for other services as needed.

### 5. Verify Health

Check all services are healthy:
```powershell
curl http://localhost:3000/health
```

Expected response:
```json
{
  "gateway": { "status": "healthy" },
  "services": {
    "prediction": { "status": "healthy" },
    "geospatial": { "status": "healthy" },
    ...
  },
  "overall": "healthy"
}
```

## 📡 API Usage

### Authentication

Get JWT token (mock endpoint for development):
```powershell
curl -X POST http://localhost:3000/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{}'
```

Response:
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": "15m"
}
```

### Flood Prediction

```powershell
curl -X POST http://localhost:3000/api/predictions/flood `
  -H "Authorization: Bearer YOUR_TOKEN" `
  -H "Content-Type: application/json" `
  -d '{
    "latitude": 30.3753,
    "longitude": 78.2676,
    "rainfall": 150,
    "soil_moisture": 75
  }'
```

### Sensor Data Ingestion

```powershell
curl -X POST http://localhost:3000/api/ingest/sensor `
  -H "Authorization: Bearer YOUR_TOKEN" `
  -H "Content-Type: application/json" `
  -d '{
    "sensor_id": "S001",
    "sensor_type": "rainfall",
    "latitude": 30.3753,
    "longitude": 78.2676,
    "value": 125.5,
    "unit": "mm"
  }'
```

## 🔧 Development

### Adding a New Service

1. Create service directory:
```powershell
mkdir my-service
cd my-service
```

2. Add to `docker-compose.yml`:
```yaml
my-service:
  build: ./my-service
  ports:
    - "5006:5006"
  environment:
    PORT: 5006
  networks:
    - raksh-network
```

3. Update API Gateway service registry in `api-gateway/config/services.js`

4. Add routing in `api-gateway/routes/proxy.js`

### Running Tests

```powershell
# API Gateway
cd api-gateway
npm test

# Prediction Service
cd prediction-service
pytest
```

## 📊 Monitoring

### View Logs

All services:
```powershell
docker-compose logs -f
```

Specific service:
```powershell
docker-compose logs -f prediction-service
```

### Kafka Topics

List topics:
```powershell
docker-compose exec kafka kafka-topics --list --bootstrap-server localhost:9092
```

Consume messages:
```powershell
docker-compose exec kafka kafka-console-consumer `
  --bootstrap-server localhost:9092 `
  --topic alerts.generated `
  --from-beginning
```

### Redis Cache

Connect to Redis:
```powershell
docker-compose exec redis redis-cli
```

View cached keys:
```redis
KEYS *
GET rl:user123
```

## 🚢 Production Deployment

### Kubernetes

1. Build and push Docker images:
```powershell
docker build -t your-registry/raksh-api-gateway:latest ./api-gateway
docker push your-registry/raksh-api-gateway:latest
```

2. Update image references in `k8s/` manifests

3. Apply Kubernetes manifests:
```powershell
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/
```

4. Verify deployment:
```powershell
kubectl get pods -n rakshdhara
kubectl get services -n rakshdhara
```

### Environment Variables (Production)

Set these in Kubernetes Secrets or your deployment platform:
- `JWT_SECRET` - Strong random secret (32+ chars)
- `DB_PASSWORD` - PostgreSQL password
- `TIMESCALE_PASSWORD` - TimescaleDB password
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` - SMS credentials
- `WHATSAPP_API_KEY` - WhatsApp Business API key

## 🔒 Security

- **Authentication**: JWT tokens with 15-minute expiry
- **Rate Limiting**: 100 requests/minute per user, 20/minute for predictions
- **CORS**: Configured for frontend origin only
- **Input Validation**: Pydantic schemas for all API inputs
- **Error Handling**: No sensitive data in error responses (production mode)

## 📈 Scalability

### Horizontal Scaling

Scale services in Kubernetes:
```powershell
kubectl scale deployment prediction-service --replicas=3 -n rakshdhara
```

Or in Docker Compose:
```powershell
docker-compose up -d --scale prediction-service=3
```

### Database Optimization

- **PostgreSQL**: Use read replicas for geospatial queries
- **TimescaleDB**: Automatic compression after 7 days, retention policy of 1 year
- **Redis**: Sentinel for high availability

## 🐛 Troubleshooting

### Service Won't Start

Check logs:
```powershell
docker-compose logs service-name
```

Common issues:
- Database connection failed: Verify `DATABASE_URL` in `.env`
- Redis connection failed: Ensure Redis is running
- Port already in use: Change port in `docker-compose.yml`

### Circuit Breaker Open

If a service is unavailable, the circuit breaker will open after 3 failures. It will automatically retry after 30 seconds.

Check circuit breaker state in API Gateway logs:
```powershell
docker-compose logs api-gateway | grep "Circuit breaker"
```

### Rate Limit Exceeded

If you're hitting rate limits during development, increase limits in `.env`:
```
RATE_LIMIT_MAX_REQUESTS=1000
RATE_LIMIT_PREDICTION_MAX=200
```

## 📚 Additional Resources

- [Implementation Plan](../brain/implementation_plan.md)
- [Architecture Overview](../brain/architecture_overview.md)
- [API Documentation](http://localhost:3000/docs) (when running)

## 🤝 Contributing

1. Create feature branch
2. Implement changes with tests
3. Update documentation
4. Submit pull request

## 📄 License

MIT License - See LICENSE file for details
