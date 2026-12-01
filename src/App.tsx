import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileJson, Satellite, TriangleAlert, Wifi, WifiOff, X } from 'lucide-react';
import TopBar from '@/components/TopBar';
import InputPanel from '@/components/InputPanel';
import SceneViewer from '@/components/SceneViewer';
import SpatialMap from '@/components/SpatialMap';
import TimelineScrubber from '@/components/TimelineScrubber';
import ActionCardPanel from '@/components/ActionCardPanel';
import KpiStrip from '@/components/KpiStrip';
import AgentInsightsPanel from '@/components/AgentInsightsPanel';
import { runGeminiAssessment } from '@/gemini';
import { buildOfflineAssessment } from '@/offlineAssessment';
import {
  CYCLONE_GPS,
  CYCLONE_TRANSCRIPT,
  FLOOD_GPS,
  FLOOD_TRANSCRIPT,
  renderCycloneScene,
  renderFloodScene,
} from '@/demoScenes';
import { downloadFile, toGeoJson, triageCardsToCsv } from '@/exportUtils';
import type { AssessmentRun, GpsMeta, PositionSource } from '@/types';

const KEY_STORAGE = 'safeswarm.gemini_key';
const MODEL_STORAGE = 'safeswarm.model';

// Guarantee every panel has content even if Gemini returns a sparse/partial result:
// any missing section falls back to the full offline demo dataset.
function fillSparseAssessment(fromAi: AssessmentRun['assessment'], fallback: AssessmentRun['assessment']) {
  return {
    detections:
      fromAi.detections.length > 0
        ? fromAi.detections
        : fallback.detections,
    agentInsights: {
      visionAgent: fromAi.agentInsights.visionAgent || fallback.agentInsights.visionAgent,
      geoAccessAgent: fromAi.agentInsights.geoAccessAgent || fallback.agentInsights.geoAccessAgent,
      resourceAgent: fromAi.agentInsights.resourceAgent || fallback.agentInsights.resourceAgent,
    },
    actionCards: fromAi.actionCards.length > 0 ? fromAi.actionCards : fallback.actionCards,
    timelineStages:
      fromAi.timelineStages.length >= 2 ? fromAi.timelineStages : fallback.timelineStages,
    facilities: fromAi.facilities.length > 0 ? fromAi.facilities : fallback.facilities,
    routes: fromAi.routes.length > 0 ? fromAi.routes : fallback.routes,
  };
}

export default function App() {
  const [apiKey, setApiKey] = useState(() => sessionStorage.getItem(KEY_STORAGE) ?? '');
  const [model, setModel] = useState(() => sessionStorage.getItem(MODEL_STORAGE) ?? 'gemini-4-hydrogen');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [showBoxes, setShowBoxes] = useState(true);
  const [gps, setGps] = useState<GpsMeta>(FLOOD_GPS);
  const [note, setNote] = useState('');
  const [sheetText, setSheetText] = useState('');
  const [variant, setVariant] = useState<'flood' | 'cyclone'>('flood');
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<AssessmentRun | null>(null);
  const [status, setStatus] = useState<{ tone: 'info' | 'warning'; message: string } | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const runIdRef = useRef(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [stageIndex, setStageIndex] = useState(1);
  const [dispatchState, setDispatchState] = useState<Record<string, 'queued' | 'dispatched'>>({});

  useEffect(() => {
    sessionStorage.setItem(KEY_STORAGE, apiKey);
  }, [apiKey]);
  useEffect(() => {
    sessionStorage.setItem(MODEL_STORAGE, model);
  }, [model]);

  const executeRun = useCallback(
    async (img: string, g: GpsMeta, n: string, v: 'flood' | 'cyclone') => {
      const runId = ++runIdRef.current;
      setStatus(null);
      // Full offline demo dataset renders immediately — never leave empty panels.
      const offline = buildOfflineAssessment(g, v);
      setRun({
        assessment: offline,
        source: 'offline',
        imageDataUrl: img,
        gps: g,
        note: n,
        createdAt: Date.now(),
      });
      setDispatchState({});
      setStageIndex(1);
      setActiveId(null);

      const key = apiKey.trim();
      if (!key) {
        setStatus({
          tone: 'info',
          message: 'No API key set — showing full offline demo telemetry. Enter a Gemini key for live analysis.',
        });
        return;
      }
      setAnalyzing(true);
      try {
        const res = await runGeminiAssessment(key, model, img, g, n);
        if (runId !== runIdRef.current) return; // a newer run superseded this one
        const enriched = fillSparseAssessment(res.assessment, offline);
        setRun((prev) =>
          prev && prev.imageDataUrl === img
            ? { ...prev, assessment: enriched, source: 'gemini' }
            : prev
        );
        setStatus(null);
      } catch (err) {
        if (runId !== runIdRef.current) return;
        setStatus({
          tone: 'warning',
          message:
            err instanceof Error
              ? `${err.message} — Gemini is at capacity or unreachable. Full offline demo telemetry is active below.`
              : 'Gemini request failed — full offline demo telemetry is active below.',
        });
      } finally {
        if (runId === runIdRef.current) setAnalyzing(false);
      }
    },
    [apiKey, model]
  );

  const loadDemo = useCallback(
    (v: 'flood' | 'cyclone') => {
      const img = v === 'flood' ? renderFloodScene() : renderCycloneScene();
      const g = v === 'flood' ? FLOOD_GPS : CYCLONE_GPS;
      const t = v === 'flood' ? FLOOD_TRANSCRIPT : CYCLONE_TRANSCRIPT;
      setVariant(v);
      setImageDataUrl(img);
      setGps(g);
      setNote(t);
      setSheetText('');
      setActiveId(null);
      setStageIndex(1);
      void executeRun(img, g, t, v);
    },
    [executeRun]
  );

  const handleRun = useCallback(async () => {
    if (!imageDataUrl) return;
    await executeRun(imageDataUrl, gps, note, variant);
  }, [imageDataUrl, gps, note, variant, executeRun]);

  const changeSource = useCallback(
    (source: PositionSource) => {
      setGps((g) => ({
        ...g,
        source,
        signals: source === 'gps' ? { l5: false, sband: false, l1: false } : g.signals,
      }));
    },
    []
  );

  const toggleDispatch = useCallback((id: string) => {
    setDispatchState((s) => ({ ...s, [id]: s[id] === 'dispatched' ? 'queued' : 'dispatched' }));
  }, []);

  const stats = useMemo(() => {
    if (!run) return { detected: 0, p0: 0, posError: null as number | null, units: 0 };
    const { detections, actionCards } = run.assessment;
    const p0 = new Set(actionCards.filter((c) => c.priority === 'P0').map((c) => c.id)).size;
    const posErrors = detections.map((d) => d.estErrorMeters);
    return {
      detected: detections.length,
      p0,
      posError: posErrors.length ? posErrors.reduce((a, b) => a + b, 0) / posErrors.length : null,
      units: actionCards.length,
    };
  }, [run]);

  const exportGeoJson = () => {
    if (run) downloadFile('detections.geojson', toGeoJson(run.assessment.detections), 'application/geo+json');
  };
  const exportCsv = () => {
    if (run) downloadFile('triage-report.csv', triageCardsToCsv(run.assessment.actionCards), 'text/csv');
  };

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-200 [font-feature-settings:'tnum']">
      <TopBar
        apiKey={apiKey}
        onApiKeyChange={setApiKey}
        model={model}
        onModelChange={setModel}
        onDemo={loadDemo}
        busy={analyzing}
      />

      <main className="mx-auto max-w-[1600px] px-4 py-4 grid gap-4 lg:grid-cols-[340px_1fr]">
        <div>
          <InputPanel
            imageDataUrl={imageDataUrl}
            onImage={setImageDataUrl}
            showBoxes={showBoxes}
            onToggleBoxes={setShowBoxes}
            gps={gps}
            onGpsChange={setGps}
            onSourceChange={changeSource}
            note={note}
            onNoteChange={setNote}
            sheetText={sheetText}
            onSheetText={setSheetText}
            onRun={handleRun}
            busy={analyzing}
          />
        </div>

        <div className="space-y-4 min-w-0">
          {/* Status banner (non-blocking) + exports */}
          {status && (
            <div
              role="status"
              className={
                'flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] leading-relaxed ' +
                (status.tone === 'warning'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                  : 'border-sky-500/40 bg-sky-500/10 text-sky-200')
              }
            >
              {status.tone === 'warning' ? (
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <WifiOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              <p className="flex-1">{status.message}</p>
              <button
                type="button"
                onClick={() => setStatus(null)}
                aria-label="Dismiss status message"
                className="rounded p-0.5 opacity-70 transition hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {run && (
              <span
                className={
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ' +
                  (analyzing
                    ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                    : run.source === 'gemini'
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                      : 'border-sky-500/50 bg-sky-500/10 text-sky-300')
                }
              >
                {analyzing ? (
                  <>
                    <Wifi className="h-3.5 w-3.5 animate-pulse" />
                    Refining with Live Gemini Analysis…
                  </>
                ) : run.source === 'gemini' ? (
                  <>
                    <Wifi className="h-3.5 w-3.5" />
                    Live Gemini Analysis
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3.5 w-3.5" />
                    Offline Demo Telemetry
                  </>
                )}
              </span>
            )}
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={exportGeoJson}
                disabled={!run}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-sky-500/60 hover:text-sky-300 disabled:opacity-40"
              >
                <FileJson className="h-3.5 w-3.5" /> detections.geojson
              </button>
              <button
                type="button"
                onClick={exportCsv}
                disabled={!run}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-sky-500/60 hover:text-sky-300 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" /> triage-report.csv
              </button>
            </div>
          </div>

          {!run && (
            <div className="grid place-items-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-20 text-center">
              <Satellite className="mb-3 h-10 w-10 text-slate-700" />
              <h2 className="text-sm font-bold text-slate-300">No active assessment</h2>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
                Click a demo sample above to load a synthetic UAV scene and run the multi-agent assessment, or
                upload your own image and telemetry on the left.
              </p>
            </div>
          )}

          {run && (
            <>
              <KpiStrip detected={stats.detected} p0Zones={stats.p0} posError={stats.posError} activeUnits={stats.units} />

              <div className="grid gap-4 xl:grid-cols-2">
                <div>
                  <SceneViewer
                    imageDataUrl={run.imageDataUrl}
                    detections={run.assessment.detections}
                    showBoxes={showBoxes}
                    activeId={activeId}
                    onSelect={setActiveId}
                  />
                </div>
                <div>
                  <SpatialMap
                    assessment={run.assessment}
                    detections={run.assessment.detections}
                    activeId={activeId}
                    onSelect={setActiveId}
                  />
                </div>
              </div>

              <TimelineScrubber stages={run.assessment.timelineStages} activeIndex={stageIndex} onSelect={setStageIndex} />

              <AgentInsightsPanel insights={run.assessment.agentInsights} />

              <ActionCardPanel
                cards={run.assessment.actionCards}
                dispatchState={dispatchState}
                onToggleDispatch={toggleDispatch}
                activeId={activeId}
              />
            </>
          )}
        </div>
      </main>
    </div>
  );
}
