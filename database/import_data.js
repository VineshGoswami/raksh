import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import csv from 'csv-parser';
import pool from '../backend/config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '..');

async function importRainfallHistorical() {
    console.log('\n📊 Importing historical rainfall data...');
    const filePath = path.join(DATA_DIR, 'rainfall in india 1901-2015.csv');

    const results = [];

    return new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', async () => {
                try {
                    let inserted = 0;
                    for (const row of results) {
                        await pool.query(`
              INSERT INTO rainfall_historical 
              (subdivision, year, jan, feb, mar, apr, may, jun, jul, aug, sep, oct, nov, dec, annual, jan_feb, mar_may, jun_sep, oct_dec)
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
            `, [
                            row.SUBDIVISION || row.subdivision,
                            parseInt(row.YEAR || row.year),
                            parseFloat(row.JAN || row.jan) || null,
                            parseFloat(row.FEB || row.feb) || null,
                            parseFloat(row.MAR || row.mar) || null,
                            parseFloat(row.APR || row.apr) || null,
                            parseFloat(row.MAY || row.may) || null,
                            parseFloat(row.JUN || row.jun) || null,
                            parseFloat(row.JUL || row.jul) || null,
                            parseFloat(row.AUG || row.aug) || null,
                            parseFloat(row.SEP || row.sep) || null,
                            parseFloat(row.OCT || row.oct) || null,
                            parseFloat(row.NOV || row.nov) || null,
                            parseFloat(row.DEC || row.dec) || null,
                            parseFloat(row.ANNUAL || row.annual) || null,
                            parseFloat(row['JAN-FEB'] || row.jan_feb) || null,
                            parseFloat(row['MAR-MAY'] || row.mar_may) || null,
                            parseFloat(row['JUN-SEP'] || row.jun_sep) || null,
                            parseFloat(row['OCT-DEC'] || row.oct_dec) || null
                        ]);
                        inserted++;
                    }
                    console.log(`✓ Imported ${inserted} rainfall historical records`);
                    resolve();
                } catch (error) {
                    reject(error);
                }
            })
            .on('error', reject);
    });
}

async function importDistrictRainfall() {
    console.log('\n📊 Importing district-wise rainfall data...');
    const filePath = path.join(DATA_DIR, 'district wise rainfall normal.csv');

    const results = [];

    return new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', async () => {
                try {
                    let inserted = 0;
                    for (const row of results) {
                        await pool.query(`
              INSERT INTO rainfall_district_normal 
              (state_name, district_name, jan, feb, mar, apr, may, jun, jul, aug, sep, oct, nov, dec, annual)
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
            `, [
                            row.STATE_UT_NAME || row.state_name,
                            row.DISTRICT || row.district_name,
                            parseFloat(row.JAN || row.jan) || null,
                            parseFloat(row.FEB || row.feb) || null,
                            parseFloat(row.MAR || row.mar) || null,
                            parseFloat(row.APR || row.apr) || null,
                            parseFloat(row.MAY || row.may) || null,
                            parseFloat(row.JUN || row.jun) || null,
                            parseFloat(row.JUL || row.jul) || null,
                            parseFloat(row.AUG || row.aug) || null,
                            parseFloat(row.SEP || row.sep) || null,
                            parseFloat(row.OCT || row.oct) || null,
                            parseFloat(row.NOV || row.nov) || null,
                            parseFloat(row.DEC || row.dec) || null,
                            parseFloat(row.ANNUAL || row.annual) || null
                        ]);
                        inserted++;
                    }
                    console.log(`✓ Imported ${inserted} district rainfall records`);
                    resolve();
                } catch (error) {
                    reject(error);
                }
            })
            .on('error', reject);
    });
}

async function importFloodRisk() {
    console.log('\n📊 Importing flood risk data...');
    const filePath = path.join(DATA_DIR, 'flood_risk_dataset_india.csv');

    const results = [];

    return new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', async () => {
                try {
                    let inserted = 0;
                    for (const row of results) {
                        const lat = parseFloat(row.Latitude || row.latitude);
                        const lon = parseFloat(row.Longitude || row.longitude);

                        if (lat && lon) {
                            await pool.query(`
                INSERT INTO flood_risk 
                (state, district, location, latitude, longitude, geom, flood_probability, risk_level, 
                 population_affected, infrastructure_risk, historical_floods, monsoon_vulnerability, 
                 drainage_capacity, elevation_m)
                VALUES ($1, $2, $3, $4, $5, ST_SetSRID(ST_MakePoint($6, $7), 4326), $8, $9, $10, $11, $12, $13, $14, $15)
              `, [
                                row.State || row.state,
                                row.District || row.district,
                                row.Location || row.location || 'Unknown',
                                lat,
                                lon,
                                lon,
                                lat,
                                parseFloat(row['Flood Probability'] || row.flood_probability) || 0,
                                row['Risk Level'] || row.risk_level || 'LOW',
                                parseInt(row['Population Affected'] || row.population_affected) || 0,
                                row['Infrastructure Risk'] || row.infrastructure_risk,
                                parseInt(row['Historical Floods'] || row.historical_floods) || 0,
                                parseFloat(row['Monsoon Vulnerability'] || row.monsoon_vulnerability) || 0,
                                row['Drainage Capacity'] || row.drainage_capacity,
                                parseFloat(row.Elevation || row.elevation) || null
                            ]);
                            inserted++;
                        }
                    }
                    console.log(`✓ Imported ${inserted} flood risk records`);
                    resolve();
                } catch (error) {
                    reject(error);
                }
            })
            .on('error', reject);
    });
}

async function importLandslideData() {
    console.log('\n📊 Importing landslide susceptibility data...');
    const filePath = path.join(DATA_DIR, 'landslide.csv');

    const results = [];

    return new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', async () => {
                try {
                    let inserted = 0;
                    for (const row of results) {
                        const lat = parseFloat(row.Latitude || row.latitude || row.lat);
                        const lon = parseFloat(row.Longitude || row.longitude || row.lon);

                        if (lat && lon) {
                            await pool.query(`
                INSERT INTO landslide_susceptibility 
                (state, district, location, latitude, longitude, geom, susceptibility_level, 
                 slope_angle, soil_type, vegetation_cover, rainfall_intensity, geological_formation, risk_score)
                VALUES ($1, $2, $3, $4, $5, ST_SetSRID(ST_MakePoint($6, $7), 4326), $8, $9, $10, $11, $12, $13, $14)
              `, [
                                row.State || row.state,
                                row.District || row.district,
                                row.Location || row.location || 'Unknown',
                                lat,
                                lon,
                                lon,
                                lat,
                                row['Susceptibility Level'] || row.susceptibility_level || 'MODERATE',
                                parseFloat(row['Slope Angle'] || row.slope_angle) || null,
                                row['Soil Type'] || row.soil_type,
                                row['Vegetation Cover'] || row.vegetation_cover,
                                parseFloat(row['Rainfall Intensity'] || row.rainfall_intensity) || null,
                                row['Geological Formation'] || row.geological_formation,
                                parseFloat(row['Risk Score'] || row.risk_score) || 0.5
                            ]);
                            inserted++;
                        }
                    }
                    console.log(`✓ Imported ${inserted} landslide susceptibility records`);
                    resolve();
                } catch (error) {
                    reject(error);
                }
            })
            .on('error', reject);
    });
}

async function importLandslideIncidents() {
    console.log('\n📊 Importing landslide incidents data...');
    const filePath = path.join(DATA_DIR, 'LandslideIncidences.csv');

    const results = [];

    return new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', async () => {
                try {
                    let inserted = 0;
                    for (const row of results) {
                        const lat = parseFloat(row.Latitude || row.latitude || row.lat);
                        const lon = parseFloat(row.Longitude || row.longitude || row.lon);

                        if (lat && lon) {
                            await pool.query(`
                INSERT INTO landslide_incidents 
                (state, district, location, incident_date, latitude, longitude, geom, 
                 casualties, damage_description, trigger_factor, severity)
                VALUES ($1, $2, $3, $4, $5, $6, ST_SetSRID(ST_MakePoint($7, $8), 4326), $9, $10, $11, $12)
              `, [
                                row.State || row.state,
                                row.District || row.district,
                                row.Location || row.location || 'Unknown',
                                row.Date || row.incident_date || null,
                                lat,
                                lon,
                                lon,
                                lat,
                                parseInt(row.Casualties || row.casualties) || 0,
                                row.Description || row.damage_description,
                                row['Trigger Factor'] || row.trigger_factor,
                                row.Severity || row.severity || 'MODERATE'
                            ]);
                            inserted++;
                        }
                    }
                    console.log(`✓ Imported ${inserted} landslide incident records`);
                    resolve();
                } catch (error) {
                    reject(error);
                }
            })
            .on('error', reject);
    });
}

async function importCatchmentData() {
    console.log('\n📊 Importing catchment characteristics data...');
    const filePath = path.join(DATA_DIR, 'catchment_characteristics_indofloods.csv');

    const results = [];

    return new Promise((resolve, reject) => {
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', async () => {
                try {
                    let inserted = 0;
                    for (const row of results) {
                        await pool.query(`
              INSERT INTO catchment_characteristics 
              (catchment_id, catchment_name, area_sqkm, perimeter_km, elevation_mean_m, 
               elevation_max_m, elevation_min_m, slope_mean, drainage_density, stream_order)
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
              ON CONFLICT (catchment_id) DO NOTHING
            `, [
                            row.catchment_id || row.CatchmentID,
                            row.catchment_name || row.CatchmentName,
                            parseFloat(row.area_sqkm || row.Area) || null,
                            parseFloat(row.perimeter_km || row.Perimeter) || null,
                            parseFloat(row.elevation_mean || row.MeanElevation) || null,
                            parseFloat(row.elevation_max || row.MaxElevation) || null,
                            parseFloat(row.elevation_min || row.MinElevation) || null,
                            parseFloat(row.slope_mean || row.MeanSlope) || null,
                            parseFloat(row.drainage_density || row.DrainageDensity) || null,
                            parseInt(row.stream_order || row.StreamOrder) || null
                        ]);
                        inserted++;
                    }
                    console.log(`✓ Imported ${inserted} catchment records`);
                    resolve();
                } catch (error) {
                    reject(error);
                }
            })
            .on('error', reject);
    });
}

async function seedSampleData() {
    console.log('\n📊 Seeding sample real-time data...');

    // Insert sample current rainfall data
    await pool.query(`
    INSERT INTO rainfall_current (station_id, station_name, latitude, longitude, geom, intensity_mmhr, cumulative_24h, is_anomaly, anomaly_percentage)
    VALUES 
    ('TG001', 'Tehri Dam Station', 30.3753, 78.4804, ST_SetSRID(ST_MakePoint(78.4804, 30.3753), 4326), 72.0, 145.5, true, 15.0),
    ('TG002', 'New Tehri Station', 30.3890, 78.4350, ST_SetSRID(ST_MakePoint(78.4350, 30.3890), 4326), 68.5, 138.2, true, 12.0),
    ('TG003', 'Chamba Station', 30.3333, 78.5167, ST_SetSRID(ST_MakePoint(78.5167, 30.3333), 4326), 55.2, 112.8, false, 5.0)
  `);

    // Insert sample alerts
    await pool.query(`
    INSERT INTO alerts (alert_type, severity, title, description, location, latitude, longitude, geom, region_code, status)
    VALUES 
    ('LANDSLIDE', 'CRITICAL', 'Soil displacement detected', 'Sector 4, Near Dam Axis', 'Sector 4, Near Dam Axis', 30.3753, 78.4804, ST_SetSRID(ST_MakePoint(78.4804, 30.3753), 4326), 'tehri-garhwal', 'active'),
    ('FLOOD', 'WARNING', 'Water level rising rapidly', 'Ganges Tributary Point B', 'Ganges Tributary Point B', 30.3890, 78.4350, ST_SetSRID(ST_MakePoint(78.4350, 30.3890), 4326), 'tehri-garhwal', 'active'),
    ('INFO', 'INFO', 'NDRF Team 2 deployed', 'Route clearance initiated', 'Route Clearance Zone', 30.3333, 78.5167, ST_SetSRID(ST_MakePoint(78.5167, 30.3333), 4326), 'tehri-garhwal', 'active')
  `);

    // Insert sample resource deployment
    await pool.query(`
    INSERT INTO resource_deployment (resource_type, resource_name, total_units, deployed_units, available_units, region_code)
    VALUES 
    ('NDRF', 'NDRF Teams', 10, 8, 2, 'tehri-garhwal'),
    ('MEDICAL', 'Medical Units', 15, 12, 3, 'tehri-garhwal'),
    ('EQUIPMENT', 'Heavy Machinery', 100, 45, 55, 'tehri-garhwal')
  `);

    console.log('✓ Sample data seeded successfully');
}

async function main() {
    try {
        console.log('🚀 Starting data import process...\n');

        await importRainfallHistorical();
        await importDistrictRainfall();
        await importFloodRisk();
        await importLandslideData();
        await importLandslideIncidents();
        await importCatchmentData();
        await seedSampleData();

        console.log('\n✅ All data imported successfully!');
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Import failed:', error);
        process.exit(1);
    }
}

main();
