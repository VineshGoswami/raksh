// River Morphology Panel Component
// Interactive map showing river boundaries, erosion zones, and affected villages

'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapContainer, TileLayer, GeoJSON, Marker, Popup, LayersControl } from 'react-leaflet';
import { AlertTriangle, MapPin, Layers, Sliders } from 'lucide-react';
import { apiService } from '@/lib/api.service';
import type { MorphologyData, AffectedVillage, RiverBoundary, ErosionZone } from '@/types/api.types';
import 'leaflet/dist/leaflet.css';

const { BaseLayer, Overlay } = LayersControl;

const RiskBadge: React.FC<{ level: string }> = ({ level }) => {
    const colors = {
        LOW: 'bg-green-500/20 text-green-400 border-green-500/50',
        MODERATE: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
        HIGH: 'bg-orange-500/20 text-orange-400 border-orange-500/50',
        CRITICAL: 'bg-red-500/20 text-red-400 border-red-500/50',
    };

    return (
        <span className={`px-2 py-1 rounded text-xs font-medium border ${colors[level as keyof typeof colors]}`}>
            {level}
        </span>
    );
};

export default function RiverMorphologyPanel() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [morphologyData, setMorphologyData] = useState<MorphologyData | null>(null);
    const [opacity, setOpacity] = useState(0.6);
    const [selectedVillage, setSelectedVillage] = useState<AffectedVillage | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const data = await apiService.getCurrentMorphology('Ganges');
                setMorphologyData(data);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) {
        return (
            <div className="bg-slate-800/50 rounded-lg p-6 h-[600px] flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4" />
                    <p className="text-slate-400">Loading river morphology data...</p>
                </div>
            </div>
        );
    }

    if (error || !morphologyData) {
        return (
            <div className="bg-red-900/20 border border-red-800 rounded-lg p-6">
                <AlertTriangle className="w-8 h-8 text-red-500 mb-2" />
                <p className="text-white">Failed to load morphology data</p>
            </div>
        );
    }

    const getErosionColor = (riskLevel: string) => {
        const colors = {
            low: '#10b981',
            moderate: '#f59e0b',
            high: '#f97316',
            critical: '#ef4444',
        };
        return colors[riskLevel as keyof typeof colors] || '#6b7280';
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-white">River Morphology Analysis</h2>
                    <p className="text-slate-400 text-sm mt-1">
                        {morphologyData.river_name} • {morphologyData.forecast_months}-month prediction
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-slate-400" />
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={opacity}
                            onChange={(e) => setOpacity(parseFloat(e.target.value))}
                            className="w-24"
                        />
                        <span className="text-sm text-slate-400">{(opacity * 100).toFixed(0)}%</span>
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-5 h-5 text-orange-400" />
                        <span className="text-slate-400 text-sm">Erosion Risk Score</span>
                    </div>
                    <div className="text-2xl font-bold text-white">
                        {morphologyData.erosion_risk_score.toFixed(1)}/100
                    </div>
                </div>

                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <MapPin className="w-5 h-5 text-blue-400" />
                        <span className="text-slate-400 text-sm">Affected Villages</span>
                    </div>
                    <div className="text-2xl font-bold text-white">
                        {morphologyData.affected_villages.length}
                    </div>
                </div>

                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                        <Layers className="w-5 h-5 text-green-400" />
                        <span className="text-slate-400 text-sm">Prediction Confidence</span>
                    </div>
                    <div className="text-2xl font-bold text-white">
                        {(morphologyData.prediction_confidence * 100).toFixed(0)}%
                    </div>
                </div>
            </div>

            {/* Map */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden">
                <MapContainer
                    center={[30.4, 78.4]}
                    zoom={10}
                    style={{ height: '500px', width: '100%' }}
                    className="z-0"
                >
                    <LayersControl position="topright">
                        <BaseLayer checked name="Dark">
                            <TileLayer
                                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                            />
                        </BaseLayer>
                        <BaseLayer name="Satellite">
                            <TileLayer
                                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                                attribution='&copy; Esri'
                            />
                        </BaseLayer>

                        {/* Current Boundary */}
                        <Overlay checked name="Current Boundary">
                            <GeoJSON
                                data={morphologyData.current_boundary as any}
                                style={{ color: '#3b82f6', weight: 3, opacity: 0.8 }}
                            />
                        </Overlay>

                        {/* Historical Boundaries */}
                        {morphologyData.historical_boundaries.map((boundary: RiverBoundary, idx: number) => (
                            <Overlay key={idx} name={`Historical (${boundary.properties.date})`}>
                                <GeoJSON
                                    data={boundary as any}
                                    style={{ color: '#60a5fa', weight: 2, opacity: 0.5, dashArray: '5, 5' }}
                                />
                            </Overlay>
                        ))}

                        {/* Erosion Zones */}
                        <Overlay checked name="Predicted Drift Zone">
                            {morphologyData.predicted_drift_zone.map((zone: ErosionZone, idx: number) => (
                                <GeoJSON
                                    key={idx}
                                    data={zone as any}
                                    style={{
                                        fillColor: getErosionColor(zone.properties.risk_level),
                                        fillOpacity: opacity,
                                        color: getErosionColor(zone.properties.risk_level),
                                        weight: 2,
                                    }}
                                />
                            ))}
                        </Overlay>
                    </LayersControl>

                    {/* Village Markers */}
                    {morphologyData.affected_villages.map((village: AffectedVillage) => (
                        <Marker
                            key={village.village_id}
                            position={[village.location.lat, village.location.lon]}
                            eventHandlers={{
                                click: () => setSelectedVillage(village),
                            }}
                        >
                            <Popup>
                                <div className="text-sm">
                                    <h4 className="font-semibold mb-1">{village.village_name}</h4>
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-slate-600">Risk:</span>
                                            <RiskBadge level={village.risk_category} />
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <span className="text-slate-600">Score:</span>
                                            <span className="font-medium">{village.risk_score.toFixed(1)}</span>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <span className="text-slate-600">Distance:</span>
                                            <span className="font-medium">{village.distance_to_erosion_m.toFixed(0)}m</span>
                                        </div>
                                        <div className="flex justify-between gap-2">
                                            <span className="text-slate-600">Population:</span>
                                            <span className="font-medium">{village.affected_population}</span>
                                        </div>
                                    </div>
                                </div>
                            </Popup>
                        </Marker>
                    ))}
                </MapContainer>
            </div>

            {/* Legend */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-white mb-3">Legend</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-blue-500 rounded" />
                        <span className="text-sm text-slate-400">Current Boundary</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-blue-400/50 rounded border-2 border-dashed border-blue-400" />
                        <span className="text-sm text-slate-400">Historical</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 bg-gradient-to-r from-green-500 to-red-500 rounded" />
                        <span className="text-sm text-slate-400">Erosion Risk</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-slate-400" />
                        <span className="text-sm text-slate-400">Villages</span>
                    </div>
                </div>
            </div>

            {/* Affected Villages List */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Affected Villages</h3>
                <div className="space-y-3">
                    {morphologyData.affected_villages
                        .sort((a: AffectedVillage, b: AffectedVillage) => b.risk_score - a.risk_score)
                        .slice(0, 5)
                        .map((village: AffectedVillage) => (
                            <div
                                key={village.village_id}
                                className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg hover:bg-slate-900/70 transition-colors cursor-pointer"
                                onClick={() => setSelectedVillage(village)}
                            >
                                <div>
                                    <div className="font-medium text-white">{village.village_name}</div>
                                    <div className="text-sm text-slate-400">
                                        {village.distance_to_erosion_m.toFixed(0)}m from erosion zone •{' '}
                                        {village.affected_population} people
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="text-right">
                                        <div className="text-sm text-slate-400">Risk Score</div>
                                        <div className="text-lg font-bold text-white">
                                            {village.risk_score.toFixed(1)}
                                        </div>
                                    </div>
                                    <RiskBadge level={village.risk_category} />
                                </div>
                            </div>
                        ))}
                </div>
            </div>
        </div>
    );
}
