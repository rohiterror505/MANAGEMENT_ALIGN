import React from 'react';

export interface ViewTabOption<T extends string> {
  id: T;
  label: string;
  badge?: string | number;
}

interface ViewTabsProps<T extends string> {
  tabs: ViewTabOption<T>[];
  activeTab: T;
  onChange: (id: T) => void;
}

export function ViewTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
}: ViewTabsProps<T>) {
  return (
    <div className="max-w-full overflow-x-auto">
      <div className="inline-flex flex-nowrap items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
              active
                ? 'bg-[#114b9e] text-white shadow-xs'
                : 'text-slate-600 hover:bg-blue-50 hover:text-[#114b9e]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
      </div>
    </div>
  );
}
