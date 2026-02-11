import express from 'express';
import { broadcastAlert } from '../services/alertService.js';

const router = express.Router();

router.post('/broadcast', async (req, res) => {
    try {
        const { level, message, channels, audience } = req.body;

        // Validate request
        if (!message || !channels || channels.length === 0) {
            return res.status(400).json({ error: 'Message and at least one channel are required' });
        }

        const result = await broadcastAlert({ level, message, channels, audience });

        res.json({
            success: true,
            message: 'Broadcast initiated successfully',
            details: result
        });
    } catch (error) {
        console.error('Broadcast error:', error);
        res.status(500).json({ error: 'Failed to broadcast alert' });
    }
});

export default router;
