import { Satellite, Signal } from 'lucide-react';
import type { PositionSource } from '@/types';

const SOURCE_LABEL: Record<PositionSource, string> = {
  navic: 'NavIC (IRNSS)',
  gps: 'GPS only',
  'gps+navic': 'GPS + NavIC',
};

const SIGNALS: Array<{ key: 'l5' | 'sband' | 'l1'; label: string }> = [
  { key: 'l5', label: 'L5' },
  { key: 'sband', label: 'S-band' },
  { key: 'l1', label: 'L1' },
];

interface Props {
  source: PositionSource;
  signals: { l5: boolean; sband: boolean; l1: boolean };
  lat: number;
  lon: number;
  onSourceChange: (s: PositionSource) => void;
}

// Rough dilution-of-precision model: more active signals/satellites → tighter accuracy.
export function estimateAccuracyM(source: PositionSource, signals: { l5: boolean; sband: boolean; l1: boolean }): number {
  const active = Object.values(signals).filter(Boolean).length;
  const base = source === 'gps' ? 6.2 : source === 'gps+navic' ? 4.1 : 5.0;
  return +(base - active * 1.1).toFixed(1);
}

export default function NavicPanel({ source, signals, lat, lon, onSourceChange }: Props) {
  const withinServiceArea = lat > 5 && lat < 42 && lon > 40 && lon < 140; // NavIC primary service area
  const locked = source !== 'gps';
  const accuracy = estimateAccuracyM(source, signals);
  const met = accuracy <= 10;

  return (
    <div className="rounded-md border border-slate-700 bg-slate-950/70 p-2.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
          <Satellite className="h-3.5 w-3.5 text-indigo-300" />
          NavIC (IRNSS)
        </span>
        <span
          className={
            'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ' +
            (locked
              ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
              : 'border-slate-600 bg-slate-800/60 text-slate-400')
          }
        >
          <span className={'h-1.5 w-1.5 rounded-full ' + (locked ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500')} />
          {locked ? 'Locked' : 'No lock'}
        </span>
      </div>

      <label className="block">
        <span className="sr-only">Positioning source</span>
        <select
          value={source}
          onChange={(e) => onSourceChange(e.target.value as PositionSource)}
          aria-label="Positioning source"
          className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 focus:border-indigo-400 focus:outline-none"
        >
          <option value="navic">NavIC (IRNSS)</option>
          <option value="gps+navic">GPS + NavIC</option>
          <option value="gps">GPS only</option>
        </select>
      </label>

      <div className="mt-2 flex items-center gap-1.5" role="group" aria-label="NavIC signal bands">
        <Signal className="h-3 w-3 text-slate-500" />
        {SIGNALS.map((s) => (
          <span
            key={s.key}
            aria-pressed={signals[s.key]}
            aria-label={`${s.label} ${signals[s.key] ? 'active' : 'inactive'}`}
            className={
              'rounded border px-1.5 py-0.5 text-[9px] font-bold tabular-nums ' +
              (signals[s.key]
                ? 'border-indigo-400/60 bg-indigo-500/15 text-indigo-200'
                : 'border-slate-700 bg-slate-900 text-slate-600')
            }
          >
            {s.label}
          </span>
        ))}
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px]">
        <span className="text-slate-500">
          {source === 'gps'
            ? 'NavIC excluded — GPS positioning'
            : withinServiceArea
              ? 'In primary service area'
              : 'Outside primary service area (accuracy may vary)'}
        </span>
        <span
          className={
            'rounded border px-1.5 py-0.5 font-bold tabular-nums ' +
            (met
              ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
              : 'border-amber-500/50 bg-amber-500/10 text-amber-300')
          }
        >
          {accuracy} m · {met ? '≤10 m met' : 'over target'}
        </span>
      </div>
    </div>
  );
}
