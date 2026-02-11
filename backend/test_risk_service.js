import riskService from './services/riskService.js';
import pool from './config/database.js';

async function testRiskService() {
    console.log('Testing RiskService...');
    try {
        const prediction = await riskService.calculateRisk('tehri-garhwal');
        console.log('Prediction Result:', JSON.stringify(prediction, null, 2));
    } catch (error) {
        console.error('Test Failed:', error);
    } finally {
        await pool.end();
    }
}

testRiskService();
