import { useState } from 'react';
import { Eye, EyeOff, KeyRound, Play, ShieldCheck, TriangleAlert } from 'lucide-react';
import { GEMINI_MODELS } from '@/gemini';

interface Props {
  apiKey: string;
  onApiKeyChange: (k: string) => void;
  model: string;
  onModelChange: (m: string) => void;
  onDemo: (variant: 'flood' | 'cyclone') => void;
  busy: boolean;
}

export default function TopBar({ apiKey, onApiKeyChange, model, onModelChange, onDemo, busy }: Props) {
  const [showKey, setShowKey] = useState(false);
  const keyStatus = apiKey.trim().length === 0 ? 'none' : apiKey.trim().length < 20 ? 'short' : 'set';

  return (
    <header className="border-b border-slate-800 bg-slate-950/95 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-[1600px] px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2.5 mr-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-500/15 border border-emerald-500/40">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
          </span>
          <div className="leading-tight">
            <div className="font-bold tracking-wide text-slate-100">
              SafeSwarm <span className="text-emerald-400">SAR</span>
            </div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
              Agentic Disaster Assessment · ISRO DMSP
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-sm">
            <KeyRound className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => onApiKeyChange(e.target.value)}
              placeholder="GEMINI_API_KEY"
              aria-label="Gemini API key"
              spellCheck={false}
              autoComplete="off"
              className="w-full rounded-md border border-slate-700 bg-slate-900 py-1.5 pl-8 pr-9 text-sm text-slate-200 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              aria-label={showKey ? 'Hide API key' : 'Show API key'}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-300"
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <span
            className={
              'rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ' +
              (keyStatus === 'set'
                ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400'
                : keyStatus === 'short'
                  ? 'border-amber-500/50 bg-amber-500/10 text-amber-400'
                  : 'border-slate-700 bg-slate-800/60 text-slate-400')
            }
          >
            {keyStatus === 'set' ? 'Key set' : keyStatus === 'short' ? 'Too short' : 'Offline mode'}
          </span>

          <select
            value={model}
            onChange={(e) => onModelChange(e.target.value)}
            aria-label="Gemini model"
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-300 focus:border-emerald-500 focus:outline-none"
          >
            {GEMINI_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => onDemo('flood')}
            className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/60 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            Demo 1: River Flood UAV Pass
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onDemo('cyclone')}
            className="inline-flex items-center gap-1.5 rounded-md border border-orange-500/60 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-300 transition hover:bg-orange-500/25 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            Demo 2: Cyclone Coastal Surge
          </button>
        </div>
      </div>
      {keyStatus === 'none' && (
        <div className="border-t border-slate-800/70 bg-slate-900/60 px-4 py-1.5 text-center text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
          <TriangleAlert className="h-3.5 w-3.5 text-amber-400" />
          No API key entered — demo samples will run on realistic offline telemetry.
        </div>
      )}
    </header>
  );
}
