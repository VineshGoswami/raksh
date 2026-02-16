import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5003;

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'alert-engine' });
});

// TODO: Add routes for:
// - Alert generation (/api/alerts/generate)
// - Alert history (/api/alerts/history)
// - SMS/WhatsApp sending
// - Kafka event publishing

app.listen(PORT, () => {
    console.log(`🚨 Alert Engine running on port ${PORT}`);
});
