import React, { useState } from 'react';

interface FourBandBarProps {
  below40Pct: number;
  adequatePct: number;
  goodPct: number;
  excellentPct: number;
  height?: number;
  defaultExpanded?: boolean;
}

export const FourBandBar: React.FC<FourBandBarProps> = ({
  below40Pct,
  adequatePct,
  goodPct,
  excellentPct,
  height = 12,
  defaultExpanded = false,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        setExpanded((v) => !v);
      }}
      className="cursor-pointer group select-none"
      title="Click to show / hide exact 4-band percentages"
    >
      <div
        className={`flex w-full rounded overflow-hidden border transition-all ${
          expanded ? 'border-slate-800 shadow-xs' : 'border-slate-200 group-hover:border-slate-500'
        }`}
        style={{ height }}
      >
        {below40Pct > 0 && (
          <div style={{ width: `${below40Pct}%`, backgroundColor: '#ef4444' }} />
        )}
        {adequatePct > 0 && (
          <div style={{ width: `${adequatePct}%`, backgroundColor: '#f59e0b' }} />
        )}
        {goodPct > 0 && (
          <div style={{ width: `${goodPct}%`, backgroundColor: '#3b82f6' }} />
        )}
        {excellentPct > 0 && (
          <div style={{ width: `${excellentPct}%`, backgroundColor: '#10b981' }} />
        )}
      </div>

      {expanded && (
        <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[10px] font-bold">
          <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
            0–40%: {below40Pct}%
          </span>
          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
            41–60%: {adequatePct}%
          </span>
          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
            61–80%: {goodPct}%
          </span>
          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
            81–100%: {excellentPct}%
          </span>
        </div>
      )}
    </div>
  );
};
