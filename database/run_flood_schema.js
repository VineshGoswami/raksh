import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../backend/config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runSchema() {
    try {
        const schemaPath = path.join(__dirname, 'schema_flood_grid.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        console.log('Running schema_flood_grid.sql...');
        await pool.query(schemaSql);
        console.log('Flood Grid Schema executed successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Error executing schema:', err);
        process.exit(1);
    }
}

runSchema();
