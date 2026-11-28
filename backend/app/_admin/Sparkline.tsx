"use client";

import { useId } from "react";

interface SparklineProps {
  data: number[];
  color?: string;
  height?: number;
}

export function Sparkline({
  data,
  color = "#215cd4",
  height = 54,
}: SparklineProps) {
  const gradId = useId();
  const points = data.length >= 2 ? data : [0, 0];
  const width = 260;
  const padY = 8;
  const padX = 4;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;

  const coords = points.map((v, i) => {
    const x = padX + (i / (points.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((v - min) / range) * (height - padY * 2);
    return { x, y };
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

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full overflow-visible"
      style={{ height }}
      preserveAspectRatio="none"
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
      <circle cx={last.x} cy={last.y} r="4.5" fill={color} fillOpacity="0.22" />
      <circle cx={last.x} cy={last.y} r="2.5" fill={color} />
    </svg>
  );
}
