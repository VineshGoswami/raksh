// Native fetch used

class WeatherService {
    constructor() {
        this.cache = {
            data: null,
            lastFetch: 0
        };
        this.CACHE_DURATION = 15 * 60 * 1000; // 15 minutes
        // Tehri Garhwal coordinates
        this.LAT = 30.37;
        this.LON = 78.48;
    }

    async getRealTimeRainfall() {
        const now = Date.now();
        if (this.cache.data && (now - this.cache.lastFetch < this.CACHE_DURATION)) {
            return this.cache.data;
        }

        try {
            const url = `https://api.open-meteo.com/v1/forecast?latitude=${this.LAT}&longitude=${this.LON}&current=precipitation&timezone=auto`;
            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`Open-Meteo API error: ${response.status}`);
            }

            const data = await response.json();
            const result = {
                precipitation: data.current?.precipitation || 0,
                unit: data.current_units?.precipitation || 'mm',
                timestamp: data.current?.time,
                source: 'Open-Meteo Live'
            };

            this.cache = {
                data: result,
                lastFetch: now
            };

            return result;
        } catch (error) {
            console.error('Failed to fetch real-time weather:', error);
            return null;
        }
    }
}

export default new WeatherService();
