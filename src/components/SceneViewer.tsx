import { useMemo } from 'react';
import type { Detection } from '@/types';

const CATEGORY_COLOR: Record<Detection['category'], string> = {
  person: '#f59e0b',
  building: '#38bdf8',
  vehicle: '#a78bfa',
  flood_zone: '#22d3ee',
  road_block: '#f43f5e',
};

interface Props {
  imageDataUrl: string;
  detections: Detection[];
  showBoxes: boolean;
  showBoxesToggle?: boolean;
  onToggleBoxes?: (v: boolean) => void;
  activeId: string | null;
  onSelect: (id: string | null) => void;
  label?: string;
}

export default function SceneViewer({
  imageDataUrl,
  detections,
  showBoxes,
  activeId,
  onSelect,
}: Props) {
  const boxes = useMemo(
    () => detections.filter((d) => d.category !== 'flood_zone' || d.bbox[2] - d.bbox[0] < 900),
    [detections]
  );

  return (
    <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
      <img
        src={imageDataUrl}
        alt="UAV / satellite scene"
        className="block w-full select-none"
        draggable={false}
        onClick={() => onSelect(null)}
      />
      {showBoxes &&
        boxes.map((d) => {
          const [ymin, xmin, ymax, xmax] = d.bbox;
          const color = CATEGORY_COLOR[d.category] ?? '#38bdf8';
          const active = activeId === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(active ? null : d.id);
              }}
              aria-label={`Detection: ${d.label}`}
              className="absolute text-left transition-all"
              style={{
                left: `${xmin / 10}%`,
                top: `${ymin / 10}%`,
                width: `${(xmax - xmin) / 10}%`,
                height: `${(ymax - ymin) / 10}%`,
                border: `2px solid ${color}`,
                boxShadow: active ? `0 0 0 2px ${color}, 0 0 18px ${color}` : `0 0 8px ${color}66`,
                background: active ? `${color}22` : 'transparent',
                borderRadius: 3,
              }}
            >
              <span
                className="absolute -top-[18px] left-0 whitespace-nowrap rounded px-1 text-[9px] font-bold uppercase tracking-wide"
                style={{ background: color, color: '#0f172a' }}
              >
                {d.label} · {Math.round(d.confidence * 100)}%
              </span>
            </button>
          );
        })}
    </div>
  );
}

export { CATEGORY_COLOR };
