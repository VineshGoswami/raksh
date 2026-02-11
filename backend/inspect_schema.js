import pool from './config/database.js';

const inspectSchema = async () => {
    try {
        const query = `
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'rainfall_current';
        `;
        const result = await pool.query(query);
        console.log("Schema for rainfall_current:");
        result.rows.forEach(row => {
            console.log(`${row.column_name} (${row.data_type})`);
        });
        process.exit(0);
    } catch (error) {
        console.error("Error:", error);
        process.exit(1);
    }
};

inspectSchema();
