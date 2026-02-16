// API Test Page - Verify all mock endpoints are working

'use client';

import { useState } from 'react';

export default function APITestPage() {
    const [results, setResults] = useState<any>({});
    const [testing, setTesting] = useState(false);

    const endpoints = [
        '/api/predictions/latest',
        '/api/predictions/trends',
        '/api/predictions/explainability',
        '/api/trust/latest',
        '/api/trust/trends',
        '/api/system/health',
        '/api/morphology/current?river_name=Ganges',
        '/api/morphology/prediction?river_name=Ganges&forecast_months=12'
    ];

    const testAllEndpoints = async () => {
        setTesting(true);
        const newResults: any = {};

        for (const endpoint of endpoints) {
            try {
                const response = await fetch(endpoint);
                const data = await response.json();
                newResults[endpoint] = {
                    status: response.status,
                    success: response.ok,
                    data: data
                };
            } catch (error: any) {
                newResults[endpoint] = {
                    status: 'ERROR',
                    success: false,
                    error: error.message
                };
            }
        }

        setResults(newResults);
        setTesting(false);
    };

    return (
        <div className="min-h-screen bg-slate-900 p-8">
            <div className="max-w-6xl mx-auto">
                <h1 className="text-3xl font-bold text-white mb-6">API Endpoint Test</h1>

                <button
                    onClick={testAllEndpoints}
                    disabled={testing}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold mb-6 disabled:opacity-50"
                >
                    {testing ? 'Testing...' : 'Test All Endpoints'}
                </button>

                <div className="space-y-4">
                    {endpoints.map((endpoint) => {
                        const result = results[endpoint];
                        return (
                            <div
                                key={endpoint}
                                className="bg-slate-800 border border-slate-700 rounded-lg p-4"
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <code className="text-sm text-blue-400">{endpoint}</code>
                                    {result && (
                                        <span
                                            className={`px-3 py-1 rounded text-sm font-medium ${result.success
                                                    ? 'bg-green-500/20 text-green-400'
                                                    : 'bg-red-500/20 text-red-400'
                                                }`}
                                        >
                                            {result.status}
                                        </span>
                                    )}
                                </div>
                                {result && (
                                    <pre className="text-xs text-slate-400 overflow-auto max-h-40 bg-slate-900 p-2 rounded">
                                        {JSON.stringify(result.data || result.error, null, 2)}
                                    </pre>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
