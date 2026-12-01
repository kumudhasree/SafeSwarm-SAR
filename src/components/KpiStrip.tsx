import { Activity, Crosshair, Gauge, Target } from 'lucide-react';

interface Props {
  detected: number;
  p0Zones: number;
  posError: number | null;
  activeUnits: number;
}

export default function KpiStrip({ detected, p0Zones, posError, activeUnits }: Props) {
  const items = [
    { icon: Crosshair, label: 'Detected Objects', value: String(detected), accent: 'text-sky-300' },
    { icon: Activity, label: 'P0 Critical Zones', value: String(p0Zones), accent: 'text-rose-300' },
    { icon: Target, label: 'Est. Positional Error', value: posError === null ? '—' : `${posError.toFixed(1)} m`, accent: 'text-amber-300', badge: '≤10 m Target' },
    { icon: Gauge, label: 'Active Response Units', value: String(activeUnits), accent: 'text-emerald-300' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((it) => (
        <div key={it.label} className="rounded-lg border border-slate-800 bg-slate-900/70 px-4 py-3">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <it.icon className="h-3.5 w-3.5" />
            {it.label}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className={'text-2xl font-black tabular-nums ' + it.accent}>{it.value}</span>
            {it.badge && (
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-400">
                {it.badge}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
