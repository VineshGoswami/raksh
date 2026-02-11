import pool from '../config/database.js';

class RiskService {
    /**
     * Calculate comprehensive risk scores for a region
     * @param {string} regionCode 
     */
    async calculateRisk(regionCode) {
        try {
            // 1. Fetch Key Data Points
            const [
                rainfallData,
                floodRiskData,
                landslideRiskData,
                latestPrediction
            ] = await Promise.all([
                this.getCurrentRainfall(),
                this.getStaticFloodRisk(regionCode),
                this.getStaticLandslideRisk(regionCode),
                this.getLatestPrediction(regionCode)
            ]);

            // 2. Process Rainfall Factors
            const rainfallScore = this.calculateRainfallScore(rainfallData);

            // 3. Calculate Domain-Specific Risks
            const floodScore = this.calculateFloodRisk(rainfallScore, floodRiskData);
            const landslideScore = this.calculateLandslideRisk(rainfallScore, landslideRiskData);

            // 4. Calculate Compound Risk
            const compoundScore = (floodScore * 0.6) + (landslideScore * 0.4);

            // 5. Generate Confidence Score & Explanation
            const confidence = this.calculateConfidence(rainfallData);

            // 6. Neural AI Inference Fusion & Risk Analysis
            let aiMetrics = null;
            let riskAnalysis = null;

            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 2000); // 2 second timeout

                const [predictResponse, analysisResponse] = await Promise.all([
                    fetch('http://localhost:8000/predict', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            latitude: rainfallData.latitude || 30.3753,
                            longitude: rainfallData.longitude || 78.4804,
                            elevation_m: 1500,
                            historical_floods: 5,
                            monsoon_vulnerability: 0.75
                        }),
                        signal: controller.signal
                    }),
                    fetch('http://localhost:8000/analyze-risk', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            elevation_m: 1500,
                            flood_prediction_class: 3,
                            flood_risk_score: floodScore,
                            model_confidence: confidence
                        }),
                        signal: controller.signal
                    })
                ]);

                clearTimeout(timeoutId);


                if (predictResponse.ok) {
                    aiMetrics = await predictResponse.json();
                }
                if (analysisResponse.ok) {
                    riskAnalysis = await analysisResponse.json();
                }
            } catch (err) {
                console.warn('AI Service unavailable, using heuristic model only');
            }

            // Blend scores: 40% Heuristic + 60% Neural (if available and valid)
            const hasAiPrediction = aiMetrics && aiMetrics.probabilities;
            const finalFloodScore = hasAiPrediction ? (floodScore * 0.4 + (aiMetrics.probabilities.critical * 100) * 0.6) : floodScore;
            const finalCompoundScore = (finalFloodScore * 0.6) + (landslideScore * 0.4);

            let explanation = this.generateExplanation(finalFloodScore, landslideScore, rainfallData);

            // Append AI Analysis reasons if available
            if (riskAnalysis && riskAnalysis.reasons && riskAnalysis.reasons.length > 0) {
                explanation += " AI Analysis: " + riskAnalysis.reasons.join(" ");
            }

            // 7. Save and Return Prediction
            const factors = {
                rainfall_intensity: rainfallData.avg_intensity,
                rainfall_24h: rainfallData.cumulative_24h,
                flood_vulnerability: floodRiskData.avg_probability,
                landslide_susceptibility: landslideRiskData.avg_susceptibility,
                neural_engine: aiMetrics ? 'active' : 'inactive',
                ai_trust_level: riskAnalysis ? riskAnalysis.trust_level : 'Unknown',
                ai_trust_score: riskAnalysis ? riskAnalysis.trust_score : 0,
                ai_physical_validity: riskAnalysis ? riskAnalysis.physical_validity : 'Unknown'
            };

            await this.savePrediction(regionCode, finalFloodScore, landslideScore, finalCompoundScore, confidence, factors, explanation);

            return {
                region: regionCode,
                floodRisk: parseFloat(finalFloodScore.toFixed(1)),
                landslideRisk: parseFloat(landslideScore.toFixed(1)),
                compoundRisk: parseFloat(finalCompoundScore.toFixed(1)),
                confidence: parseFloat(confidence.toFixed(2)),
                explanation,
                factors,
                ai_neural: aiMetrics,
                risk_analysis: riskAnalysis,
                timestamp: new Date().toISOString()
            };

        } catch (error) {
            console.error('Risk calculation failed:', error);
            throw error;
        }
    }

    async getCurrentRainfall() {
        // Fetch average intensity from last 1 hour
        const query = `
            SELECT 
                COALESCE(AVG(intensity_mmhr), 0) as avg_intensity,
                COALESCE(MAX(cumulative_24h), 0) as cumulative_24h,
                COUNT(*) as station_count
            FROM rainfall_current 
            WHERE recorded_at > NOW() - INTERVAL '1 hour'
        `;
        const result = await pool.query(query);
        return result.rows[0];
    }

    async getStaticFloodRisk(regionCode) {
        // Fetch static flood vulnerability average
        const query = `
            SELECT AVG(flood_probability) as avg_probability 
            FROM flood_risk 
            WHERE district = 'Tehri Garhwal' -- simplified for demo, should match regionCode mapping
        `;
        const result = await pool.query(query);
        return { avg_probability: parseFloat(result.rows[0]?.avg_probability || 0.3) };
    }

    async getStaticLandslideRisk(regionCode) {
        // Fetch static landslide susceptibility average
        const query = `
            SELECT AVG(risk_score) as avg_susceptibility 
            FROM landslide_susceptibility 
            WHERE district = 'Tehri Garhwal'
        `;
        const result = await pool.query(query);
        return { avg_susceptibility: parseFloat(result.rows[0]?.avg_susceptibility || 3.0) };
    }

    async getLatestPrediction(regionCode) {
        const query = `
            SELECT * FROM risk_predictions
            WHERE region_code = $1
            ORDER BY created_at DESC
            LIMIT 1
        `;
        const result = await pool.query(query, [regionCode]);
        return result.rows[0];
    }

    calculateRainfallScore(data) {
        // Normalize rainfall intensity (0-100mm/hr -> 0-1.0)
        // Cap at 1.0 for > 100mm/hr
        const intensityScore = Math.min(data.avg_intensity / 50.0, 1.0);

        // Normalize 24h accumulation (0-200mm -> 0-1.0)
        const accumulatedScore = Math.min(data.cumulative_24h / 150.0, 1.0);

        // Weighted combination: Intensity (60%) + Accumulation (40%)
        return (intensityScore * 0.6) + (accumulatedScore * 0.4);
    }

    calculateFloodRisk(rainfallScore, staticData) {
        // Base risk from static vulnerability (0.0 - 1.0)
        const baseRisk = staticData.avg_probability;

        // Dynamic risk heavily influenced by rainfall
        // Formula: (Base * 0.3) + (Rainfall * 0.7) * 100
        let score = (baseRisk * 0.3 + rainfallScore * 0.7) * 100;

        // Ensure range 0-100
        return Math.min(Math.max(score, 0), 100);
    }

    calculateLandslideRisk(rainfallScore, staticData) {
        // Base risk from static susceptibility (scale 0-10 in DB, normalize to 0-1)
        const baseRisk = staticData.avg_susceptibility / 10.0;

        // Landslides need saturation (rainfall score) + susceptibility
        // Formula: (Susceptibility * 0.5 + Rainfall * 0.5) * 100
        let score = (baseRisk * 0.5 + rainfallScore * 0.5) * 100;

        return Math.min(Math.max(score, 0), 100);
    }

    calculateConfidence(rainfallData) {
        // Higher confidence if we have recent station data
        if (parseInt(rainfallData.station_count) > 0) {
            return 0.90; // High confidence
        }
        // Lower confidence if missing real-time data
        return 0.65; // Moderate confidence (relying on static models mostly)
    }

    generateExplanation(floodScore, landslideScore, rainfallData) {
        const triggers = [];

        if (rainfallData.avg_intensity > 30) triggers.push("high rainfall intensity");
        if (rainfallData.cumulative_24h > 80) triggers.push("significant 24h accumulation");

        let riskDesc = "Low to Moderate risk levels detected.";
        if (floodScore > 70 || landslideScore > 70) {
            riskDesc = "CRITICAL risk levels detected.";
        } else if (floodScore > 40 || landslideScore > 40) {
            riskDesc = "Elevated risk levels detected.";
        }

        if (triggers.length > 0) {
            return `${riskDesc} Primary drivers are ${triggers.join(" and ")}. Recommendation: Monitor low-lying areas and steep slopes.`;
        } else {
            return `${riskDesc} No immediate meteorological triggers detected. Risks are primarily baseline vulnerabilities.`;
        }
    }

    async savePrediction(regionCode, flood, landslide, compound, confidence, factors, explanation) {
        const query = `
            INSERT INTO risk_predictions 
            (region_code, flood_risk_score, landslide_risk_score, compound_risk_score, confidence_score, factors, explanation)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;
        await pool.query(query, [
            regionCode, flood, landslide, compound, confidence, factors, explanation
        ]);
    }
}

export default new RiskService();
