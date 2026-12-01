import { Bot, Eye, Map, Package } from 'lucide-react';
import type { AgentInsights as Insights } from '@/types';

const AGENTS: Array<{ key: keyof Insights; icon: typeof Eye; title: string; color: string }> = [
  { key: 'visionAgent', icon: Eye, title: 'Vision & Damage Agent', color: 'text-sky-400 border-sky-500/40' },
  { key: 'geoAccessAgent', icon: Map, title: 'Georeferencing & Access Agent', color: 'text-amber-400 border-amber-500/40' },
  { key: 'resourceAgent', icon: Package, title: 'Resource & Priority Agent', color: 'text-emerald-400 border-emerald-500/40' },
];

export default function AgentInsightsPanel({ insights }: { insights: Insights }) {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/70 p-4">
      <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
        <Bot className="h-4 w-4 text-emerald-400" /> Multi-Agent Insights
      </h2>
      <div className="grid gap-3 md:grid-cols-3">
        {AGENTS.map((a) => (
          <div key={a.key} className={'rounded-lg border bg-slate-950/60 p-3 ' + a.color}>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold">
              <a.icon className="h-3.5 w-3.5" />
              {a.title}
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">{insights[a.key]}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
