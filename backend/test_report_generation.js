import pool from './config/database.js';

const testReportGeneration = async () => {
    try {
        console.log("Testing Incident Report Generation...");
        const alertsQuery = `
            SELECT created_at, alert_type, severity, location, title, description 
            FROM alerts 
            ORDER BY created_at DESC 
            LIMIT 5
        `;
        const alertsResult = await pool.query(alertsQuery);

        console.log("--- INCIDENT LOG CSV PREVIEW ---");
        console.log('Timestamp,Type,Severity,Location,Title,Description');
        alertsResult.rows.forEach(row => {
            const cleanDesc = row.description ? row.description.replace(/,/g, ' ') : '';
            console.log(`${new Date(row.created_at).toISOString()},${row.alert_type},${row.severity},${row.location},${row.title},${cleanDesc}`);
        });

        console.log("\nTesting Rainfall Report Generation...");
        const rainQuery = `
            SELECT recorded_at, station_name, intensity_mmhr, cumulative_24h 
            FROM rainfall_current 
            ORDER BY recorded_at DESC 
            LIMIT 5
        `;
        const rainResult = await pool.query(rainQuery);

        console.log("--- RAINFALL DATA CSV PREVIEW ---");
        console.log('Timestamp,Location,Intensity (mm/hr),Cumulative 24h (mm)');
        rainResult.rows.forEach(row => {
            console.log(`${new Date(row.recorded_at).toISOString()},${row.station_name},${row.intensity_mmhr},${row.cumulative_24h}`);
        });

        console.log("\n✅ Test Completed Successfully");
        process.exit(0);

    } catch (error) {
        console.error("❌ Test Failed:", error);
        process.exit(1);
    }
};

testReportGeneration();
