import type { Assessment, GpsMeta } from './types';

function jitter(n: number, spread = 0.003): number {
  return +(n + (Math.random() - 0.5) * spread).toFixed(5);
}

export function buildOfflineAssessment(gps: GpsMeta, variant: 'flood' | 'cyclone'): Assessment {
  const isCyclone = variant === 'cyclone';

  return {
    detections: [
      {
        id: 'det-1',
        label: 'Stranded persons on rooftop',
        category: 'person',
        severity: 'critical',
        confidence: 0.93,
        bbox: [318, 370, 410, 470],
        lat: jitter(gps.lat + 0.0012),
        lon: jitter(gps.lon + 0.0009),
        estErrorMeters: 6.4,
        damageSummary: 'Three individuals visible waving for help, awaiting boat evacuation.',
      },
      {
        id: 'det-2',
        label: isCyclone ? 'Breached embankment section' : 'Collapsed bridge span',
        category: 'road_block',
        severity: 'critical',
        confidence: 0.88,
        bbox: [430, 520, 560, 640],
        lat: jitter(gps.lat + 0.0004),
        lon: jitter(gps.lon - 0.0011),
        estErrorMeters: 8.1,
        damageSummary: isCyclone
          ? 'Storm surge overtopping with structural breach, seawater inflow ongoing.'
          : 'Middle span has failed into the channel; no vehicular crossing possible.',
      },
      {
        id: 'det-3',
        label: 'Damaged residential structure',
        category: 'building',
        severity: 'high',
        confidence: 0.81,
        bbox: [600, 120, 760, 240],
        lat: jitter(gps.lat - 0.0015),
        lon: jitter(gps.lon + 0.0014),
        estErrorMeters: 9.6,
        damageSummary: 'Partial wall collapse, roof intact. Possible occupants inside.',
      },
      {
        id: 'det-4',
        label: 'Submerged vehicle',
        category: 'vehicle',
        severity: 'high',
        confidence: 0.74,
        bbox: [620, 640, 720, 760],
        lat: jitter(gps.lat - 0.0006),
        lon: jitter(gps.lon - 0.0006),
        estErrorMeters: 11.2,
        damageSummary: 'Roof visible above waterline; occupant status unknown.',
      },
      {
        id: 'det-5',
        label: 'Flood zone (deep water)',
        category: 'flood_zone',
        severity: 'medium',
        confidence: 0.95,
        bbox: [200, 60, 900, 940],
        lat: jitter(gps.lat),
        lon: jitter(gps.lon),
        estErrorMeters: 4.8,
        damageSummary: 'Wide inundation across low-lying streets, 1.2-1.6 m depth estimate.',
      },
    ],
    agentInsights: {
      visionAgent: `Image pass shows ${isCyclone ? 'coastal surge overtopping the embankment with debris-strewn highway' : 'widespread street inundation with one collapsed bridge span'}. Highest-value rescue cue: cluster of stranded persons on rooftop with clear thermal contrast. Structural damage concentrated on low-lying structures near the waterline.`,
      geoAccessAgent: `Sensor geometry (alt ${gps.altM} m, pitch ${gps.pitchDeg}\u00B0, FOV ${gps.fovDeg}\u00B0) projects detections to within 4.8-11.2 m of ground truth against the \u226410 m target. One access route severed, two constrained by standing water.`,
      resourceAgent: `Two P0 rescues requiring immediate dispatch: inflatable rescue boat for rooftop cluster, debris-clearing crew for the blocked corridor. Shelter capacity confirmed within 4 km; hospital operational.`,
    },
    actionCards: [
      {
        id: 'ac-1',
        priority: 'P0',
        unitType: 'Inflatable rescue boat + 2 swimmers',
        targetZone: 'Rooftop cluster, north bank',
        coordinates: `${gps.lat + 0.0012}, ${gps.lon + 0.0009}`,
        routeStatus: 'constrained',
        recommendedAction: 'Launch from the high ground 300 m upstream; extract all three, triage on shore.',
        etaMinutes: 12,
      },
      {
        id: 'ac-2',
        priority: 'P0',
        unitType: 'Structural rescue team',
        targetZone: isCyclone ? 'Breached embankment sector' : 'Collapsed bridge span',
        coordinates: `${gps.lat + 0.0004}, ${gps.lon - 0.0011}`,
        routeStatus: 'severed',
        recommendedAction: 'Establish boat relay across the breach; no ground route currently viable.',
        etaMinutes: 25,
      },
      {
        id: 'ac-3',
        priority: 'P1',
        unitType: 'Debris-clearing crew + dozer',
        targetZone: isCyclone ? 'NH-16 debris field' : 'Submerged street corridor',
        coordinates: `${gps.lat - 0.0006}, ${gps.lon - 0.0006}`,
        routeStatus: 'constrained',
        recommendedAction: 'Clear debris and reopen corridor for ambulance access.',
        etaMinutes: 40,
      },
      {
        id: 'ac-4',
        priority: 'P2',
        unitType: 'Assessment drone (thermal)',
        targetZone: 'Damaged residential row',
        coordinates: `${gps.lat - 0.0015}, ${gps.lon + 0.0014}`,
        routeStatus: 'clear',
        recommendedAction: 'Thermal sweep to confirm occupancy before ground entry.',
        etaMinutes: 18,
      },
    ],
    timelineStages: [
      {
        id: 'stage-0',
        name: 'T-24h Baseline',
        description: 'Pre-event satellite mosaic: streets dry, bridge intact, normal drainage.',
        severityIndex: isCyclone ? 30 : 20,
        floodIndex: 10,
        accessIndex: 92,
      },
      {
        id: 'stage-1',
        name: 'Active UAV/SAR Pass',
        description: 'Current UAV pass: live inundation, stranded persons, one severed corridor.',
        severityIndex: isCyclone ? 82 : 74,
        floodIndex: isCyclone ? 78 : 72,
        accessIndex: 34,
      },
      {
        id: 'stage-2',
        name: '+6h Risk Projection',
        description: 'Model forecast: water level rising, secondary access routes degrade further.',
        severityIndex: isCyclone ? 90 : 84,
        floodIndex: isCyclone ? 88 : 82,
        accessIndex: 22,
      },
    ],
    facilities: [
      { id: 'fac-1', name: 'Relief Shelter Alpha', kind: 'shelter', lat: jitter(gps.lat + 0.006), lon: jitter(gps.lon - 0.005) },
      { id: 'fac-2', name: 'General Hospital', kind: 'hospital', lat: jitter(gps.lat + 0.008), lon: jitter(gps.lon + 0.006) },
      { id: 'fac-3', name: 'Resupply Depot', kind: 'resource', lat: jitter(gps.lat - 0.007), lon: jitter(gps.lon + 0.004) },
    ],
    routes: [
      {
        id: 'rt-1',
        status: 'clear',
        from: { lat: jitter(gps.lat + 0.008), lon: jitter(gps.lon + 0.006) },
        to: { lat: jitter(gps.lat + 0.002), lon: jitter(gps.lon + 0.002) },
        label: 'Ridge road to staging area',
      },
      {
        id: 'rt-2',
        status: 'constrained',
        from: { lat: jitter(gps.lat + 0.002), lon: jitter(gps.lon + 0.002) },
        to: { lat: jitter(gps.lat - 0.001), lon: jitter(gps.lon - 0.001) },
        label: 'Causeway approach (0.8 m water)',
      },
      {
        id: 'rt-3',
        status: 'severed',
        from: { lat: jitter(gps.lat - 0.001), lon: jitter(gps.lon - 0.001) },
        to: { lat: jitter(gps.lat - 0.003), lon: jitter(gps.lon - 0.002) },
        label: isCyclone ? 'NH-16 debris section' : 'Bridge crossing',
      },
    ],
  };
}
