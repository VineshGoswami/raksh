
export interface SimulationStats {
    total_water_volume_m3: number;
    max_depth_m: number;
    flooded_cells_count: number;
    avg_flood_duration_min: number;

    // Enhanced Fields
    grid_metadata?: {
        bounding_box: string;
        grid_size: string;
    };
    cell_analysis?: {
        flood_risk: number;
        landslide_risk: number;
        confidence: number;
    };
    pipeline_decision_log?: string[];
    evaluation_summary?: {
        max_flood_risk: string;
        max_landslide_risk: string;
        confidence: string;
        highest_risk_cell: string;
    };
}
