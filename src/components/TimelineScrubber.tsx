import { Clock } from 'lucide-react';
import type { TimelineStage } from '@/types';

interface Props {
  stages: TimelineStage[];
  activeIndex: number;
  onSelect: (i: number) => void;
}

function MetricBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[10px] uppercase tracking-wider text-slate-500">
        <span>{label}</span>
        <span className="tabular-nums text-slate-300">{value}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
    </div>
  );
}

export default function TimelineScrubber({ stages, activeIndex, onSelect }: Props) {
  const stage = stages[activeIndex];
  if (!stage) return null;

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/70 p-4">
      <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
        <Clock className="h-4 w-4 text-emerald-400" /> Timeline
      </h2>

      <div className="relative flex items-center justify-between">
        <div className="absolute left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 bg-slate-800" />
        <div
          className="absolute left-0 top-1/2 h-0.5 -translate-y-1/2 bg-emerald-500 transition-all duration-300"
          style={{ width: `${((activeIndex + 1) / stages.length) * 100}%` }}
        />
        {stages.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect(i)}
            aria-pressed={i === activeIndex}
            className={
              'relative z-10 rounded-full border px-3 py-1.5 text-[10px] font-semibold transition ' +
              (i === activeIndex
                ? 'border-emerald-400 bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30'
                : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500 hover:text-slate-200')
            }
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        <p className="text-xs leading-relaxed text-slate-400">{stage.description || '—'}</p>
        <div className="grid grid-cols-3 gap-3">
          <MetricBar label="Severity" value={stage.severityIndex} color="#f43f5e" />
          <MetricBar label="Flood" value={stage.floodIndex} color="#22d3ee" />
          <MetricBar label="Access" value={stage.accessIndex} color="#34d399" />
        </div>
      </div>
    </section>
  );
}
