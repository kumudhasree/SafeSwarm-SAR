# Project memory

## Product intent & audience

- Emergency command dashboard for agentic AI-powered disaster assessment and rescue coordination.
- End users: emergency responders, command-center operators, disaster coordination teams.
- Core capabilities: multimodal input assessment via Gemini, detections with bounding boxes, spatial map markers, mission timeline stages, triage/dispatch action cards, facilities, routes, insights.

## Brand personality & voice

- Command-center tone: clear, reliable, calm under pressure.
- Status communication is informative and non-alarming; failures framed as "offline demo telemetry active" rather than scary errors.

## Visual design & UX direction

- Multi-panel dashboard layout: detections, bounding-box overlays, spatial map, timeline stages, triage/dispatch cards, facilities, routes, insights.
- Source/status badges per panel: "Live Gemini Analysis", "Refining with Live Gemini Analysis…", "Offline Demo Telemetry".
- Dismissible non-blocking status banners above results: amber for API failure (503/high demand/network error) or missing key; sky for informational state.
- Avoid skeleton-then-blank states; panels must always be fully populated.
- Avoid inline error pills in favor of banner-style status.
- Icons via lucide-react; styling via Tailwind CSS; React hooks; JSX only.

## Decisions, constraints & rationale

- Stack: Vite + React + Tailwind. No extra UI/theme/icon packages beyond lucide-react.
- Import alias `@/` → `src/` (e.g. `@/components/Foo`).
- Fallback strategy: full offline demo dataset renders instantly on every demo click / assessment run; live Gemini request runs in background and refines panels in place on success.
- Sparse/partial Gemini responses auto-backfill missing sections (detections, cards, stages, routes, facilities, insights) from demo data so no placeholder cards appear.
- Rationale: ensure dashboard is never empty or waiting; preserve full interactivity during API outages.
- Build and typecheck must pass.

## Open questions & assumptions

- Assumed demo dataset schema mirrors Gemini response shape across all panel sections.
- Specific multimodal input modalities (image/audio/text/telemetry) not yet detailed.
- Map provider/rendering approach for spatial markers not yet confirmed.
- Auth/key management UX for Gemini API key entry not fully specified beyond banner behavior.