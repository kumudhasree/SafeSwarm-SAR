import { useMemo, useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import type { Assessment, Detection, RouteStatus } from '@/types';

const ROUTE_COLOR: Record<RouteStatus, string> = {
  clear: '#34d399',
  constrained: '#fbbf24',
  severed: '#f43f5e',
};

const FACILITY_ICON: Record<string, string> = {
  shelter: 'S',
  hospital: 'H',
  resource: 'R',
};

interface Props {
  assessment: Assessment;
  detections: Detection[];
  activeId: string | null;
  onSelect: (id: string | null) => void;
}

// Local linear projection around a center — visual map, not a cartographic projection.
function makeProjector(items: Array<{ lat: number; lon: number }>, width: number, height: number, pad = 40) {
  const lats = items.map((i) => i.lat);
  const lons = items.map((i) => i.lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const spanLat = Math.max(maxLat - minLat, 1e-4);
  const spanLon = Math.max(maxLon - minLon, 1e-4);
  const scale = Math.min((width - pad * 2) / spanLon, (height - pad * 2) / spanLat);
  const cx = width / 2;
  const cy = height / 2;
  const midLat = (minLat + maxLat) / 2;
  const midLon = (minLon + maxLon) / 2;
  return (lat: number, lon: number): [number, number] => [
    cx + (lon - midLon) * scale,
    cy - (lat - midLat) * scale,
  ];
}

export default function SpatialMap({ assessment, detections, activeId, onSelect }: Props) {
  const [zoom, setZoom] = useState(1);
  const W = 640;
  const H = 420;

  const project = useMemo(() => {
    const pts = [
      ...detections.map((d) => ({ lat: d.lat, lon: d.lon })),
      ...assessment.facilities.map((f) => ({ lat: f.lat, lon: f.lon })),
      ...assessment.routes.flatMap((r) => [
        { lat: r.from.lat, lon: r.from.lon },
        { lat: r.to.lat, lon: r.to.lon },
      ]),
    ];
    return makeProjector(pts.length ? pts : [{ lat: 0, lon: 0 }], W, H);
  }, [detections, assessment.facilities, assessment.routes]);

  const sevColor = (s: Detection['severity']) =>
    s === 'critical' ? '#f43f5e' : s === 'high' ? '#fbbf24' : '#38bdf8';

  return (
    <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full"
        style={{ transform: `scale(${zoom})`, transformOrigin: 'center', transition: 'transform 200ms' }}
        role="img"
        aria-label="Spatial coordinate map of detections, routes and facilities"
      >
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#grid)" />

        {assessment.routes.map((r) => {
          const [x1, y1] = project(r.from.lat, r.from.lon);
          const [x2, y2] = project(r.to.lat, r.to.lon);
          const color = ROUTE_COLOR[r.status];
          return (
            <g key={r.id}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={color}
                strokeWidth={3}
                strokeDasharray={r.status === 'severed' ? '6 6' : r.status === 'constrained' ? '12 6' : undefined}
                strokeLinecap="round"
                opacity={0.85}
              />
              <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} fill={color} fontSize="9" textAnchor="middle">
                {r.label}
              </text>
            </g>
          );
        })}

        {assessment.facilities.map((f) => {
          const [x, y] = project(f.lat, f.lon);
          return (
            <g key={f.id}>
              <rect x={x - 9} y={y - 9} width={18} height={18} rx={4} fill="#0f172a" stroke="#475569" strokeWidth={1.5} />
              <text x={x} y={y + 4} fontSize="10" fontWeight="700" textAnchor="middle" fill="#94a3b8">
                {FACILITY_ICON[f.kind] ?? 'F'}
              </text>
              <text x={x} y={y + 22} fontSize="8.5" textAnchor="middle" fill="#64748b">
                {f.name}
              </text>
            </g>
          );
        })}

        {detections.map((d) => {
          const [x, y] = project(d.lat, d.lon);
          const active = activeId === d.id;
          const color = sevColor(d.severity);
          return (
            <g
              key={d.id}
              onClick={() => onSelect(active ? null : d.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(active ? null : d.id);
                }
              }}
              className="cursor-pointer focus:outline-none"
              role="button"
              tabIndex={0}
              aria-label={`Marker: ${d.label} (${d.severity} severity)`}
              aria-pressed={active}
            >
              {active && <circle cx={x} cy={y} r={16} fill={color} opacity={0.25} />}
              {active && <circle cx={x} cy={y} r={12} fill="none" stroke="#e2e8f0" strokeWidth={2} />}
              <circle
                cx={x}
                cy={y}
                r={active ? 9 : 7}
                fill={color}
                stroke="#0f172a"
                strokeWidth={2}
                className="transition-all"
              />
              <circle cx={x} cy={y} r={2} fill="#0f172a" />
            </g>
          );
        })}
      </svg>

      <div className="absolute bottom-2 left-2 flex gap-2 rounded-md border border-slate-700 bg-slate-950/90 p-1">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.25).toFixed(2)))}
          aria-label="Zoom in"
          className="rounded p-1 text-slate-300 hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
          aria-label="Zoom out"
          className="rounded p-1 text-slate-300 hover:bg-slate-800"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="absolute right-2 top-2 rounded-md border border-slate-700 bg-slate-950/90 px-2.5 py-1.5 text-[10px] leading-relaxed text-slate-400">
        <div><span className="mr-1 inline-block h-2 w-4 rounded-sm bg-emerald-400" />clear</div>
        <div><span className="mr-1 inline-block h-2 w-4 rounded-sm bg-amber-400" />constrained</div>
        <div><span className="mr-1 inline-block h-2 w-4 rounded-sm bg-rose-500" />severed</div>
        <div className="mt-1 border-t border-slate-800 pt-1">S shelter · H hospital · R resource</div>
      </div>
    </div>
  );
}
