import React from 'react';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  AlertCircle,
  Compass,
  Info,
  ArrowRight,
} from 'lucide-react';
import { InsightItem, InsightTone } from '../utils/insights';

interface InsightsPanelProps {
  title?: string;
  subtitle?: string;
  insights: InsightItem[];
}

const TONE_STYLE: Record<
  InsightTone,
  { border: string; bg: string; badgeBg: string; badgeText: string; icon: React.ReactNode; metricColor: string }
> = {
  positive: {
    border: 'border-emerald-200',
    bg: 'bg-emerald-50/45',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-800',
    icon: <TrendingUp className="w-4 h-4 text-emerald-600" />,
    metricColor: 'text-emerald-700',
  },
  warning: {
    border: 'border-amber-200',
    bg: 'bg-amber-50/45',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-800',
    icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
    metricColor: 'text-amber-700',
  },
  critical: {
    border: 'border-rose-200',
    bg: 'bg-rose-50/45',
    badgeBg: 'bg-rose-100',
    badgeText: 'text-rose-800',
    icon: <AlertCircle className="w-4 h-4 text-rose-600" />,
    metricColor: 'text-rose-600',
  },
  strategy: {
    border: 'border-violet-200',
    bg: 'bg-violet-50/45',
    badgeBg: 'bg-violet-100',
    badgeText: 'text-violet-800',
    icon: <Compass className="w-4 h-4 text-violet-600" />,
    metricColor: 'text-violet-700',
  },
  info: {
    border: 'border-blue-200',
    bg: 'bg-blue-50/45',
    badgeBg: 'bg-blue-100',
    badgeText: 'text-[#114b9e]',
    icon: <Info className="w-4 h-4 text-[#114b9e]" />,
    metricColor: 'text-[#114b9e]',
  },
};

export const InsightsPanel: React.FC<InsightsPanelProps> = ({
  title = 'Executive Insights & Action Brief',
  subtitle = 'Auto-computed takeaways from the active portfolio slice',
  insights,
}) => {
  if (!insights.length) return null;

  return (
    <section className="card-surface p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#114b9e] to-[#2563eb] text-white flex items-center justify-center shadow-xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-[15.5px] font-bold text-[#114b9e] leading-tight">
              {title}
            </h2>
            <p className="text-[11.5px] text-slate-500">{subtitle}</p>
          </div>
        </div>
        <span className="text-[10.5px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-50 text-[#114b9e] border border-blue-100">
          {insights.length} Live {insights.length === 1 ? 'Insight' : 'Insights'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {insights.map((item) => {
          const st = TONE_STYLE[item.tone];
          return (
            <div
              key={item.id}
              className={`rounded-xl border ${st.border} ${st.bg} p-4 flex flex-col justify-between gap-2.5`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${st.badgeBg} ${st.badgeText}`}>
                    {st.icon}
                    {item.tag}
                  </span>
                  {item.metric && (
                    <span className={`text-[15px] font-extrabold ${st.metricColor}`}>
                      {item.metric}
                    </span>
                  )}
                </div>

                <h3 className="text-[13px] font-bold text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <p className="text-[11.5px] text-slate-600 leading-relaxed">
                  {item.detail}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-900/8 flex items-start gap-1.5 text-[11px] font-semibold text-slate-800">
                <ArrowRight className="w-3.5 h-3.5 text-[#f97316] shrink-0 mt-0.5" />
                <span>{item.action}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
