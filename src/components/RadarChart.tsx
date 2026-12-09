import React from 'react';
import { PlayerAttributes } from '../types/football';

interface RadarChartProps {
  attributes: PlayerAttributes;
  isGK?: boolean;
  size?: number;
  accentColor?: string;
}

export const RadarChart: React.FC<RadarChartProps> = ({
  attributes,
  isGK = false,
  size = 220,
  accentColor = '#10B981',
}) => {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.34;

  const axes = isGK
    ? [
        { key: 'ritmo', label: 'VEL', val: attributes.ritmo },
        { key: 'tiro', label: 'REF', val: attributes.tiro },
        { key: 'pase', label: 'SAQ', val: attributes.pase },
        { key: 'regate', label: 'MAN', val: attributes.regate },
        { key: 'defensa', label: 'POS', val: attributes.defensa },
        { key: 'fisico', label: 'EST', val: attributes.fisico },
      ]
    : [
        { key: 'ritmo', label: 'RIT', val: attributes.ritmo },
        { key: 'tiro', label: 'TIR', val: attributes.tiro },
        { key: 'pase', label: 'PAS', val: attributes.pase },
        { key: 'regate', label: 'REG', val: attributes.regate },
        { key: 'defensa', label: 'DEF', val: attributes.defensa },
        { key: 'fisico', label: 'FIS', val: attributes.fisico },
      ];

  const getPoint = (index: number, valueRatio: number) => {
    const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius * valueRatio,
      y: cy + Math.sin(angle) * radius * valueRatio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1.0];
  const dataPoints = axes.map((a, i) => getPoint(i, Math.max(0.15, a.val / 100)));
  const dataPolygon = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mx-auto block max-w-full h-auto">
      {rings.map((r) => {
        const pts = axes.map((_, i) => getPoint(i, r)).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        return (
          <polygon
            key={r}
            points={pts}
            fill="none"
            stroke="rgba(148,163,184,0.16)"
            strokeWidth="1"
          />
        );
      })}

      {axes.map((_, i) => {
        const outer = getPoint(i, 1);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={outer.x}
            y2={outer.y}
            stroke="rgba(148,163,184,0.16)"
            strokeWidth="1"
          />
        );
      })}

      <polygon
        points={dataPolygon}
        fill={`${accentColor}38`}
        stroke={accentColor}
        strokeWidth="2"
      />

      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="3" fill={accentColor} />
      ))}

      {axes.map((a, i) => {
        const labelPt = getPoint(i, 1.24);
        return (
          <g key={a.key}>
            <text
              x={labelPt.x}
              y={labelPt.y - 4}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#94A3B8"
              fontSize="10"
              fontWeight="600"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {a.label}
            </text>
            <text
              x={labelPt.x}
              y={labelPt.y + 8}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#F8FAFC"
              fontSize="11"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              {a.val}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
