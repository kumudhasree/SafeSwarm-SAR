import { useMemo, useState } from 'react';
import { Check, Copy, Send, Truck } from 'lucide-react';
import type { ActionCard, Priority, RouteStatus } from '@/types';

const PRIORITY_STYLE: Record<Priority, string> = {
  P0: 'border-rose-500/60 bg-rose-500/15 text-rose-300',
  P1: 'border-amber-500/60 bg-amber-500/15 text-amber-300',
  P2: 'border-sky-500/60 bg-sky-500/15 text-sky-300',
};

const ROUTE_BADGE: Record<RouteStatus, { label: string; cls: string }> = {
  clear: { label: 'Route clear', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  constrained: { label: 'Constrained', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  severed: { label: 'Severed', cls: 'bg-rose-500/15 text-rose-300 border-rose-500/40' },
};

interface Props {
  cards: ActionCard[];
  dispatchState: Record<string, 'queued' | 'dispatched'>;
  onToggleDispatch: (id: string) => void;
  activeId: string | null;
}

export default function ActionCardPanel({ cards, dispatchState, onToggleDispatch, activeId }: Props) {
  const [filter, setFilter] = useState<'ALL' | Priority>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(
    () => (filter === 'ALL' ? cards : cards.filter((c) => c.priority === filter)),
    [cards, filter]
  );

  const copyDispatch = async (c: ActionCard) => {
    const text = `DISPATCH ${c.priority} — ${c.unitType}\nTarget: ${c.targetZone} (${c.coordinates})\nRoute: ${c.routeStatus.toUpperCase()}\nAction: ${c.recommendedAction}\nETA: ${c.etaMinutes} min`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedId(c.id);
    setTimeout(() => setCopiedId((id) => (id === c.id ? null : id)), 1600);
  };

  const filters: Array<'ALL' | Priority> = ['ALL', 'P0', 'P1', 'P2'];

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/70 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
          <Truck className="h-4 w-4 text-emerald-400" /> Dispatch Cards
        </h2>
        <div className="flex gap-1 rounded-md border border-slate-700 bg-slate-950 p-0.5">
          {filters.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={
                'rounded px-2.5 py-1 text-[10px] font-bold transition ' +
                (filter === f ? 'bg-slate-700 text-slate-100' : 'text-slate-500 hover:text-slate-300')
              }
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 && (
        <p className="py-6 text-center text-xs text-slate-500">No cards for this filter.</p>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map((c) => {
          const status = dispatchState[c.id] ?? 'queued';
          const highlighted = activeId !== null;
          const route = ROUTE_BADGE[c.routeStatus];
          return (
            <article
              key={c.id}
              className={
                'rounded-lg border bg-slate-950/70 p-3 transition ' +
                (activeId === c.id
                  ? 'border-emerald-400/70 shadow-[0_0_14px_rgba(52,211,153,0.25)]'
                  : 'border-slate-800')
              }
            >
              <div className="mb-2 flex items-center gap-2">
                <span className={'rounded border px-1.5 py-0.5 text-[10px] font-black tracking-wider ' + PRIORITY_STYLE[c.priority]}>
                  {c.priority}
                </span>
                <h3 className="min-w-0 flex-1 truncate text-xs font-bold text-slate-200">{c.unitType}</h3>
                <span className={'shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-semibold ' + route.cls}>
                  {route.label}
                </span>
              </div>

              <div className="space-y-1 text-[11px] text-slate-400">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Target</span>
                  <span className="text-right text-slate-300">{c.targetZone}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Coords</span>
                  <span className="text-right font-mono text-slate-300">{c.coordinates}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">ETA</span>
                  <span className="tabular-nums text-slate-300">{c.etaMinutes} min</span>
                </div>
                <p className="border-t border-slate-800 pt-1.5 leading-relaxed text-slate-400">{c.recommendedAction}</p>
              </div>

              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => copyDispatch(c)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-slate-700 px-2 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-emerald-500/60 hover:text-emerald-300"
                >
                  {copiedId === c.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedId === c.id ? 'Copied!' : 'Copy Dispatch'}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleDispatch(c.id)}
                  disabled={status === 'dispatched'}
                  className={
                    'inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-bold transition disabled:cursor-default ' +
                    (status === 'dispatched'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400')
                  }
                >
                  {status === 'dispatched' ? <Check className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
                  {status === 'dispatched' ? 'Dispatched' : 'Queued'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
