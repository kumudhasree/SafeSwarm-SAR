import type {
  ActionCard,
  Assessment,
  Detection,
  DetectionCategory,
  Facility,
  GpsMeta,
  Priority,
  RouteLine,
  RouteStatus,
  Severity,
  TimelineStage,
} from './types';

export const GEMINI_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'gemini-4-hydrogen' },
  { id: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite' },
] as const;

const SCHEMA = {
  type: 'object',
  properties: {
    detections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          category: { type: 'string', enum: ['person', 'building', 'vehicle', 'flood_zone', 'road_block'] },
          severity: { type: 'string', enum: ['critical', 'high', 'medium'] },
          confidence: { type: 'number' },
          bbox: { type: 'array', items: { type: 'number' } },
          lat: { type: 'number' },
          lon: { type: 'number' },
          estErrorMeters: { type: 'number' },
          damageSummary: { type: 'string' },
        },
        required: ['id', 'label', 'category', 'severity', 'confidence', 'bbox', 'lat', 'lon', 'estErrorMeters', 'damageSummary'],
      },
    },
    agentInsights: {
      type: 'object',
      properties: {
        visionAgent: { type: 'string' },
        geoAccessAgent: { type: 'string' },
        resourceAgent: { type: 'string' },
      },
      required: ['visionAgent', 'geoAccessAgent', 'resourceAgent'],
    },
    actionCards: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          priority: { type: 'string', enum: ['P0', 'P1', 'P2'] },
          unitType: { type: 'string' },
          targetZone: { type: 'string' },
          coordinates: { type: 'string' },
          routeStatus: { type: 'string', enum: ['clear', 'constrained', 'severed'] },
          recommendedAction: { type: 'string' },
          etaMinutes: { type: 'number' },
        },
        required: ['id', 'priority', 'unitType', 'targetZone', 'coordinates', 'routeStatus', 'recommendedAction', 'etaMinutes'],
      },
    },
    timelineStages: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          severityIndex: { type: 'number' },
          floodIndex: { type: 'number' },
          accessIndex: { type: 'number' },
        },
        required: ['name', 'description', 'severityIndex', 'floodIndex', 'accessIndex'],
      },
    },
    facilities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          kind: { type: 'string', enum: ['shelter', 'hospital', 'resource'] },
          lat: { type: 'number' },
          lon: { type: 'number' },
        },
        required: ['id', 'name', 'kind', 'lat', 'lon'],
      },
    },
    routes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          status: { type: 'string', enum: ['clear', 'constrained', 'severed'] },
          fromLat: { type: 'number' },
          fromLon: { type: 'number' },
          toLat: { type: 'number' },
          toLon: { type: 'number' },
          label: { type: 'string' },
        },
        required: ['id', 'status', 'fromLat', 'fromLon', 'toLat', 'toLon', 'label'],
      },
    },
  },
  required: ['detections', 'agentInsights', 'actionCards', 'timelineStages', 'facilities', 'routes'],
};

export interface GeminiRunResult {
  assessment: Assessment;
  source: 'gemini' | 'offline';
  error?: string;
}

export function parseDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const match = /^data:([^;]+);base64,(.*)$/.exec(dataUrl);
  if (!match) throw new Error('Unsupported image format for analysis');
  return { mimeType: match[1], data: match[2] };
}

const VALID_CATEGORIES: DetectionCategory[] = ['person', 'building', 'vehicle', 'flood_zone', 'road_block'];
const VALID_SEVERITIES: Severity[] = ['critical', 'high', 'medium'];
const VALID_PRIORITIES: Priority[] = ['P0', 'P1', 'P2'];
const VALID_ROUTES: RouteStatus[] = ['clear', 'constrained', 'severed'];

function num(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function str(v: unknown, fallback: string): string {
  return typeof v === 'string' && v.length > 0 ? v : fallback;
}

function bbox(v: unknown): [number, number, number, number] {
  if (Array.isArray(v) && v.length === 4 && v.every((n) => typeof n === 'number')) {
    const [ymin, xmin, ymax, xmax] = v.map((n) => Math.min(1000, Math.max(0, n)));
    return [ymin, xmin, ymax, xmax];
  }
  return [100, 100, 400, 400];
}

export async function runGeminiAssessment(
  apiKey: string,
  model: string,
  imageDataUrl: string,
  gps: GpsMeta,
  note: string
): Promise<GeminiRunResult> {
  const { mimeType, data } = parseDataUrl(imageDataUrl);
  const prompt = `You are the multi-agent coordinator of a Search & Rescue disaster assessment system (ISRO DMSP aligned).
Analyze the attached UAV/satellite image for flood/cyclone damage.
GPS context: sensor lat ${gps.lat}, lon ${gps.lon}, altitude ${gps.altM}m, camera pitch ${gps.pitchDeg}deg, horizontal FOV ${gps.fovDeg}deg.
${note ? `Field spotter note: ${note}` : ''}
Return JSON: detections (persons needing rescue, damaged buildings, vehicles, flood zones, road blocks; bbox [ymin,xmin,ymax,xmax] on 0-1000 scale relative to the image; lat/lon estimated by projecting bbox center onto the ground; estErrorMeters under 10 for high-confidence items), agentInsights (visionAgent: vision & damage findings; geoAccessAgent: georeferencing & route access findings; resourceAgent: resource & triage priority findings), actionCards (3-5 dispatch cards with priority P0/P1/P2, unitType, targetZone, coordinates as "lat,lon" string, routeStatus, recommendedAction, etaMinutes), timelineStages (exactly 3: "T-24h Baseline", "Active UAV/SAR Pass", "+6h Risk Projection", each with 0-100 severityIndex, floodIndex, accessIndex), facilities (nearby shelters/hospitals/resources with lat/lon), routes (access routes with status clear/constrained/severed and from/to lat/lon endpoints).`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: prompt }, { inlineData: { mimeType, data } }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: SCHEMA,
          temperature: 0.4,
        },
      }),
    }
  );

  if (!res.ok) {
    let msg = `Gemini API error (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error?.message) msg = body.error.message;
    } catch {
      // keep default message
    }
    throw new Error(msg);
  }

  const body = await res.json();
  const text: string | undefined = body?.candidates?.[0]?.content?.parts?.find(
    (p: { text?: string }) => typeof p.text === 'string'
  )?.text;
  if (!text) throw new Error('Gemini returned an empty response');

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Gemini returned malformed JSON');
  }
  return { assessment: normalizeAssessment(parsed, gps), source: 'gemini' };
}

export function normalizeAssessment(raw: unknown, gps: GpsMeta): Assessment {
  const o = (raw ?? {}) as Record<string, unknown>;
  const detsRaw = Array.isArray(o.detections) ? o.detections : [];

  const detections: Detection[] = detsRaw.slice(0, 24).map((d, i) => {
    const det = (d ?? {}) as Record<string, unknown>;
    const category = VALID_CATEGORIES.includes(det.category as DetectionCategory)
      ? (det.category as DetectionCategory)
      : 'building';
    const severity = VALID_SEVERITIES.includes(det.severity as Severity)
      ? (det.severity as Severity)
      : 'medium';
    return {
      id: str(det.id, `det-${i + 1}`),
      label: str(det.label, category),
      category,
      severity,
      confidence: Math.min(1, Math.max(0, num(det.confidence, 0.7))),
      bbox: bbox(det.bbox),
      lat: num(det.lat, gps.lat),
      lon: num(det.lon, gps.lon),
      estErrorMeters: num(det.estErrorMeters, 9),
      damageSummary: str(det.damageSummary, 'No summary provided.'),
    };
  });

  const insightsRaw = (o.agentInsights ?? {}) as Record<string, unknown>;
  const agentInsights = {
    visionAgent: str(insightsRaw.visionAgent, 'Vision agent unavailable.'),
    geoAccessAgent: str(insightsRaw.geoAccessAgent, 'Geo agent unavailable.'),
    resourceAgent: str(insightsRaw.resourceAgent, 'Resource agent unavailable.'),
  };

  const cardsRaw = Array.isArray(o.actionCards) ? o.actionCards : [];
  const actionCards: ActionCard[] = cardsRaw.slice(0, 12).map((c, i) => {
    const card = (c ?? {}) as Record<string, unknown>;
    const priority = VALID_PRIORITIES.includes(card.priority as Priority)
      ? (card.priority as Priority)
      : 'P2';
    return {
      id: str(card.id, `ac-${i + 1}`),
      priority,
      unitType: str(card.unitType, 'Rescue Unit'),
      targetZone: str(card.targetZone, 'Unnamed zone'),
      coordinates: str(card.coordinates, `${gps.lat.toFixed(5)}, ${gps.lon.toFixed(5)}`),
      routeStatus: VALID_ROUTES.includes(card.routeStatus as RouteStatus)
        ? (card.routeStatus as RouteStatus)
        : 'constrained',
      recommendedAction: str(card.recommendedAction, 'Assess and report.'),
      etaMinutes: Math.max(0, num(card.etaMinutes, 20)),
    };
  });

  const stagesRaw = Array.isArray(o.timelineStages) ? o.timelineStages : [];
  const defaultNames = ['T-24h Baseline', 'Active UAV/SAR Pass', '+6h Risk Projection'];
  const timelineStages: TimelineStage[] = [0, 1, 2].map((i) => {
    const s = (stagesRaw[i] ?? {}) as Record<string, unknown>;
    return {
      id: `stage-${i}`,
      name: str(s.name, defaultNames[i]),
      description: str(s.description, ''),
      severityIndex: Math.min(100, Math.max(0, num(s.severityIndex, 50))),
      floodIndex: Math.min(100, Math.max(0, num(s.floodIndex, 50))),
      accessIndex: Math.min(100, Math.max(0, num(s.accessIndex, 50))),
    };
  });

  const facRaw = Array.isArray(o.facilities) ? o.facilities : [];
  const facilities: Facility[] = facRaw.slice(0, 12).map((f, i) => {
    const fac = (f ?? {}) as Record<string, unknown>;
    const kind = ['shelter', 'hospital', 'resource'].includes(fac.kind as string)
      ? (fac.kind as Facility['kind'])
      : 'shelter';
    return {
      id: str(fac.id, `fac-${i + 1}`),
      name: str(fac.name, 'Facility'),
      kind,
      lat: num(fac.lat, gps.lat + 0.004),
      lon: num(fac.lon, gps.lon - 0.004),
    };
  });

  const routesRaw = Array.isArray(o.routes) ? o.routes : [];
  const routes: RouteLine[] = routesRaw.slice(0, 12).map((r, i) => {
    const rt = (r ?? {}) as Record<string, unknown>;
    return {
      id: str(rt.id, `rt-${i + 1}`),
      status: VALID_ROUTES.includes(rt.status as RouteStatus) ? (rt.status as RouteStatus) : 'constrained',
      from: { lat: num(rt.fromLat, gps.lat), lon: num(rt.fromLon, gps.lon) },
      to: { lat: num(rt.toLat, gps.lat + 0.005), lon: num(rt.toLon, gps.lon + 0.005) },
      label: str(rt.label, 'Access route'),
    };
  });

  return { detections, agentInsights, actionCards, timelineStages, facilities, routes };
}
