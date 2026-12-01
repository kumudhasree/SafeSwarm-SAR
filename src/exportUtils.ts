import type { ActionCard, Detection } from './types';

export function toGeoJson(detections: Detection[]): string {
  const fc = {
    type: 'FeatureCollection',
    features: detections.map((d) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [d.lon, d.lat] },
      properties: {
        id: d.id,
        label: d.label,
        category: d.category,
        severity: d.severity,
        confidence: d.confidence,
        est_error_meters: d.estErrorMeters,
        damage_summary: d.damageSummary,
      },
    })),
  };
  return JSON.stringify(fc, null, 2);
}

function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function triageCardsToCsv(cards: ActionCard[]): string {
  const header = ['id', 'priority', 'unitType', 'targetZone', 'coordinates', 'routeStatus', 'recommendedAction', 'etaMinutes'];
  const rows = cards.map((c) =>
    [c.id, c.priority, c.unitType, c.targetZone, c.coordinates, c.routeStatus, c.recommendedAction, c.etaMinutes]
      .map(csvCell)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
