import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5002;

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', service: 'geospatial-service' });
});

// TODO: Add routes for:
// - GeoJSON endpoints (/api/geojson/flood-zones, /api/geojson/landslide-zones)
// - Evacuation routing (/api/routing/evacuation)
// - Terrain analysis (/api/terrain/analysis)

app.listen(PORT, () => {
    console.log(`🗺️  Geospatial Service running on port ${PORT}`);
});
