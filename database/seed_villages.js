import pool from '../backend/config/database.js';
import dotenv from 'dotenv';
dotenv.config({ path: '../backend/.env' });

const villages = [
  // Tehri Garhwal Region (High Density)
  { name: "New Tehri", lat: 30.3753, lon: 78.4804, district: "Tehri Garhwal" },
  { name: "Chamba", lat: 30.3396, lon: 78.4312, district: "Tehri Garhwal" },
  { name: "Dhanaulti", lat: 30.4578, lon: 78.2323, district: "Tehri Garhwal" },
  { name: "Narendranagar", lat: 30.1583, lon: 78.2917, district: "Tehri Garhwal" },
  { name: "Devprayag", lat: 30.1458, lon: 78.5986, district: "Tehri Garhwal" },
  { name: "Ghansali", lat: 30.4431, lon: 78.6472, district: "Tehri Garhwal" },
  { name: "Lambgaon", lat: 30.5283, lon: 78.4116, district: "Tehri Garhwal" },
  { name: "Kirtinagar", lat: 30.2173, lon: 78.7303, district: "Tehri Garhwal" },
  { name: "Gaja", lat: 30.1833, lon: 78.4333, district: "Tehri Garhwal" },
  { name: "Jakhnidhar", lat: 30.3500, lon: 78.5833, district: "Tehri Garhwal" },

  // Uttarkashi
  { name: "Uttarkashi", lat: 30.7268, lon: 78.4353, district: "Uttarkashi" },
  { name: "Barkot", lat: 30.8083, lon: 78.2083, district: "Uttarkashi" },
  { name: "Chinyalisaur", lat: 30.5500, lon: 78.3167, district: "Uttarkashi" },

  // Pauri Garhwal
  { name: "Pauri", lat: 30.1453, lon: 78.7841, district: "Pauri Garhwal" },
  { name: "Srinagar", lat: 30.2234, lon: 78.7839, district: "Pauri Garhwal" },
  { name: "Lansdowne", lat: 29.8377, lon: 78.6877, district: "Pauri Garhwal" },

  // Dehradun
  { name: "Rishikesh", lat: 30.0869, lon: 78.2676, district: "Dehradun" },
  { name: "Mussoorie", lat: 30.4599, lon: 78.0664, district: "Dehradun" },

  // Rudraprayag
  { name: "Rudraprayag", lat: 30.2844, lon: 78.9811, district: "Rudraprayag" },
  { name: "Guptkashi", lat: 30.5229, lon: 79.0797, district: "Rudraprayag" },
];

const safeZones = [
  { name: "Tehri Helipad Safe Zone", lat: 30.3800, lon: 78.4750, type: "HELIPAD" },
  { name: "Chamba Community Center", lat: 30.3400, lon: 78.4320, type: "SHELTER" },
  { name: "Ghansali School Grounds", lat: 30.4450, lon: 78.6500, type: "OPEN_GROUND" },
  { name: "Narendranagar Stadium", lat: 30.1600, lon: 78.2950, type: "STADIUM" },
  { name: "Devprayag High Ground", lat: 30.1500, lon: 78.6000, type: "HIGH_GROUND" }
];

async function seed() {
  try {
    console.log("🌱 Seeding Extended Village & Safe Zone Data...");

    // 1. Drop tables to ensure clean schema (Dev mode only)
    await pool.query('DROP TABLE IF EXISTS villages');
    await pool.query('DROP TABLE IF EXISTS safe_zones');

    // 2. Create Villages Table
    await pool.query(`
      CREATE TABLE villages (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        district VARCHAR(100),
        latitude DOUBLE PRECISION NOT NULL,
        longitude DOUBLE PRECISION NOT NULL,
        geom GEOMETRY(Point, 4326),
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 3. Create Safe Zones Table
    await pool.query(`
      CREATE TABLE safe_zones (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(50),
        latitude DOUBLE PRECISION NOT NULL,
        longitude DOUBLE PRECISION NOT NULL,
        geom GEOMETRY(Point, 4326),
        status VARCHAR(20) DEFAULT 'active',
        capacity INTEGER DEFAULT 500,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // 4. Insert Villages
    for (const v of villages) {
      await pool.query(`
        INSERT INTO villages (name, district, latitude, longitude, geom)
        VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($4, $3), 4326))
      `, [v.name, v.district, v.lat, v.lon]);
      console.log(`Added Village: ${v.name}`);
    }

    // 5. Insert Safe Zones
    const status = 'active';
    const capacity = 500;
    for (const s of safeZones) {
      await pool.query(`
        INSERT INTO safe_zones (name, type, latitude, longitude, geom, status, capacity)
        VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($4, $3), 4326), $5, $6)
      `, [s.name, s.type, s.lat, s.lon, status, capacity]);
      console.log(`Added Safe Zone: ${s.name}`);
    }

    console.log("✅ Seeding completed successfully!");
    process.exit(0);

  } catch (error) {
    console.error("❌ Seeding failed:", error);
    process.exit(1);
  }
}

seed();
