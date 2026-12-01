export type Severity = 'critical' | 'high' | 'medium';
export type Priority = 'P0' | 'P1' | 'P2';
export type DetectionCategory = 'person' | 'building' | 'vehicle' | 'flood_zone' | 'road_block';
export type RouteStatus = 'clear' | 'constrained' | 'severed';

export interface Detection {
  id: string;
  label: string;
  category: DetectionCategory;
  severity: Severity;
  confidence: number;
  bbox: [number, number, number, number]; // [ymin, xmin, ymax, xmax] on 0-1000 scale
  lat: number;
  lon: number;
  estErrorMeters: number;
  damageSummary: string;
}

export interface AgentInsights {
  visionAgent: string;
  geoAccessAgent: string;
  resourceAgent: string;
}

export interface ActionCard {
  id: string;
  priority: Priority;
  unitType: string;
  targetZone: string;
  coordinates: string;
  routeStatus: RouteStatus;
  recommendedAction: string;
  etaMinutes: number;
}

export interface TimelineStage {
  id: string;
  name: string;
  description: string;
  severityIndex: number; // 0-100
  floodIndex: number; // 0-100
  accessIndex: number; // 0-100 (higher = better access)
}

export interface Assessment {
  detections: Detection[];
  agentInsights: AgentInsights;
  actionCards: ActionCard[];
  timelineStages: TimelineStage[];
  facilities: Facility[];
  routes: RouteLine[];
}

export interface Facility {
  id: string;
  name: string;
  kind: 'shelter' | 'hospital' | 'resource';
  lat: number;
  lon: number;
}

export interface RouteLine {
  id: string;
  status: RouteStatus;
  from: { lat: number; lon: number };
  to: { lat: number; lon: number };
  label: string;
}

export type PositionSource = 'navic' | 'gps' | 'gps+navic';

export interface GpsMeta {
  lat: number;
  lon: number;
  altM: number;
  pitchDeg: number;
  fovDeg: number;
  source: PositionSource;
  signals: { l5: boolean; sband: boolean; l1: boolean };
}

export interface AssessmentRun {
  assessment: Assessment;
  source: 'gemini' | 'offline';
  imageDataUrl: string;
  gps: GpsMeta;
  note: string;
  createdAt: number;
}
