import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

// Get all regions
router.get('/', async (req, res) => {
    try {
        const query = 'SELECT region_code, region_name, config_data FROM regions_config';
        const result = await pool.query(query);

        res.json({
            regions: result.rows,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Regions fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch regions' });
    }
});

// Get specific region
router.get('/:code', async (req, res) => {
    try {
        const { code } = req.params;
        const query = 'SELECT * FROM regions_config WHERE region_code = $1';
        const result = await pool.query(query, [code]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Region not found' });
        }

        res.json({
            region: result.rows[0],
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('Region fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch region' });
    }
});

export default router;
