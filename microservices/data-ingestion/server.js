import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5004;

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'data-ingestion' });
});

// TODO: Add routes for:
// - Sensor data ingestion (/api/ingest/sensor)
// - Batch import (/api/ingest/batch)
// - TimescaleDB hypertable operations
// - Kafka event publishing

app.listen(PORT, () => {
    console.log(`📊 Data Ingestion Service running on port ${PORT}`);
});
