import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import pool from './config/database.js';
import dashboardRoutes from './routes/dashboard.js';
import regionsRoutes from './routes/regions.js';
import alertRoutes from './routes/alertRoutes.js';
import { startRealtimeDataStream } from './services/csvIngestionService.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
        methods: ['GET', 'POST']
    }
});

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000'
}));
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/regions', regionsRoutes);
app.use('/api/alerts', alertRoutes);

// WebSocket connection handling
io.on('connection', (socket) => {
    console.log(`✓ Client connected: ${socket.id}`);

    socket.on('subscribe:region', (regionCode) => {
        socket.join(`region:${regionCode}`);
        console.log(`Client ${socket.id} subscribed to region: ${regionCode}`);
    });

    socket.on('disconnect', () => {
        console.log(`✗ Client disconnected: ${socket.id}`);
    });
});

// Make io accessible to routes
app.set('io', io);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
    console.log(`\n🚀 RakshaDhara Backend Server`);
    console.log(`📡 API Server: http://localhost:${PORT}`);
    console.log(`🔌 WebSocket Server: ws://localhost:${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}\n`);

    // Start Real-time Data Stream (CSV Based)
    startRealtimeDataStream(io);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM signal received: closing HTTP server');
    httpServer.close(() => {
        console.log('HTTP server closed');
        pool.end();
    });
});

export { io };
