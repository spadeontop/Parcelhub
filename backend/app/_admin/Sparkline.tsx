"use client";

import { useId, useState } from "react";

interface SparklineProps {
  data: number[];
  labels?: string[];
  color?: string;
  height?: number;
  formatValue?: (v: number) => string;
}

export function Sparkline({
  data,
  labels,
  color = "#215cd4",
  height = 56,
  formatValue = (v) => v.toLocaleString(),
}: SparklineProps) {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = data.length >= 2 ? data : [0, 0];
  const width = 260;
  const padY = 8;
  const padX = 4;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;

  const coords = points.map((v, i) => {
    const x = padX + (i / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - ((v - min) / range) * (height - padY * 2);
    return { x, y, value: v };
  });

  // Smooth cubic bezier path
  let linePath = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const cx = (p0.x + p1.x) / 2;
    linePath += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }

  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaPath = `${linePath} L ${last.x} ${height} L ${first.x} ${height} Z`;

  const activeIdx = hoverIdx !== null && hoverIdx < coords.length ? hoverIdx : null;
  const activeCoord = activeIdx !== null ? coords[activeIdx] : last;

  // Pick 3 minimalist x-axis ticks: start, middle, end
  const axisLabels =
    labels && labels.length >= 2
      ? [
          labels[0],
          labels[Math.floor((labels.length - 1) / 2)],
          labels[labels.length - 1],
        ]
      : null;

  function handleMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const idx = Math.round(ratio * (coords.length - 1));
    setHoverIdx(idx);
  }

  return (
    <div className="relative">
      {activeIdx !== null && (
        <div
          className="pointer-events-none absolute -top-6 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-white shadow-xs"
          style={{
            left: `${Math.max(12, Math.min(88, (activeCoord.x / width) * 100))}%`,
          }}
        >
          {labels?.[activeIdx] ? `${labels[activeIdx]} · ` : ""}
          {formatValue(activeCoord.value)}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible cursor-crosshair"
        style={{ height }}
        preserveAspectRatio="none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.18" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <line
          x1={padX}
          y1={height * 0.35}
          x2={width - padX}
          y2={height * 0.35}
          stroke="#e2e8f0"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <line
          x1={padX}
          y1={height * 0.7}
          x2={width - padX}
          y2={height * 0.7}
          stroke="#e2e8f0"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        />
        {activeIdx !== null && (
          <line
            x1={activeCoord.x}
            y1={padY / 2}
            x2={activeCoord.x}
            y2={height}
            stroke={color}
            strokeOpacity="0.3"
            strokeDasharray="2 2"
            strokeWidth="1"
          />
        )}
        <circle
          cx={activeCoord.x}
          cy={activeCoord.y}
          r="4.5"
          fill={color}
          fillOpacity="0.22"
        />
        <circle cx={activeCoord.x} cy={activeCoord.y} r="2.5" fill={color} />
      </svg>

      {axisLabels && (
        <div className="mt-1.5 flex items-center justify-between text-[10px] font-medium text-slate-400 select-none">
          <span>{axisLabels[0]}</span>
          <span>{axisLabels[1]}</span>
          <span>{axisLabels[2]}</span>
        </div>
      )}
    </div>
  );
}
