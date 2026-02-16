import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:3001',
        methods: ['GET', 'POST']
    }
});

const PORT = process.env.PORT || 5005;

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        service: 'broadcast-service',
        connections: io.engine.clientsCount
    });
});

// WebSocket connection handling
io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.on('join-region', (region) => {
        socket.join(region);
        console.log(`Client ${socket.id} joined region: ${region}`);
    });

    socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
    });
});

// TODO: Add Kafka consumer to subscribe to events and broadcast to clients

httpServer.listen(PORT, () => {
    console.log(`📡 Broadcast Service running on port ${PORT}`);
});
