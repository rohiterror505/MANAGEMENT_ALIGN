import React from 'react';
import { GitCompareArrows, X } from 'lucide-react';
import { School } from '../types/school';
import { COMPARE_COLORS } from '../data/benchmarks';

interface CompareTrayProps {
  pinnedSchools: School[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onCompare: () => void;
}

export const CompareTray: React.FC<CompareTrayProps> = ({
  pinnedSchools,
  onRemove,
  onClear,
  onCompare,
}) => {
  if (pinnedSchools.length === 0) return null;

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 w-[calc(100vw-20px)] sm:w-auto max-w-[95vw]">
      <div className="bg-[#0c3b80] text-white rounded-2xl shadow-2xl border border-white/15 px-4 py-2.5 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 pr-2 border-r border-white/15">
          <GitCompareArrows className="w-4 h-4 text-amber-300" />
          <span className="text-xs font-semibold whitespace-nowrap">
            Compare Tray ({pinnedSchools.length}/4)
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {pinnedSchools.map((school, idx) => (
            <div
              key={school.id}
              className="flex items-center gap-1.5 bg-white/12 rounded-full pl-2.5 pr-1.5 py-1 text-[11px] font-medium"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: COMPARE_COLORS[idx % COMPARE_COLORS.length] }}
              />
              <span className="max-w-[140px] truncate">{school.city} ({school.code.replace('ALN-', '')})</span>
              <button
                onClick={() => onRemove(school.id)}
                className="p-0.5 rounded-full hover:bg-white/20 text-blue-100"
                title="Remove from compare"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 ml-auto pl-2 border-l border-white/15">
          <button
            onClick={onClear}
            className="text-[11px] text-blue-200 hover:text-white px-2 py-1"
          >
            Clear
          </button>
          <button
            onClick={onCompare}
            disabled={pinnedSchools.length < 2}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              pinnedSchools.length >= 2
                ? 'bg-[#f97316] hover:bg-orange-500 text-white shadow-sm'
                : 'bg-white/15 text-blue-200 cursor-not-allowed'
            }`}
          >
            {pinnedSchools.length >= 2 ? 'Compare Now →' : 'Pin 1 more'}
          </button>
        </div>
      </div>
    </div>
  );
};
