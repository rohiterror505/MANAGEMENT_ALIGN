import React from 'react';
import {
  LayoutGrid,
  Map as MapIcon,
  ScatterChart,
  ListChecks,
  SlidersHorizontal,
  Award,
  GitCompareArrows,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  HelpCircle,
  Palette,
  LogOut,
} from 'lucide-react';
import { ActiveView } from '../types/school';
import { AlignLogo } from './AlignLogo';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  pinnedCount: number;
}

const NAV_ITEMS: {
  id: ActiveView;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: string;
}[] = [
  { id: 'overview', label: 'Executive Overview', icon: LayoutGrid },
  { id: 'map', label: 'India Map Explorer', icon: MapIcon, badge: '160' },
  { id: 'matrix', label: 'Balance Matrix', icon: ScatterChart },
  { id: 'subjects', label: 'Common Subject Scale', icon: ListChecks },
  { id: 'threshold', label: 'Threshold & Growth', icon: SlidersHorizontal },
  { id: 'competency', label: 'Core Competency', icon: Award },
  { id: 'compare', label: 'Compare Schools', icon: GitCompareArrows },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  pinnedCount,
}) => {
  return (
    <aside
      className={`fixed top-0 left-0 z-40 h-screen bg-[#114b9e] text-white flex flex-col justify-between transition-all duration-200 border-r border-[#0c3b80] select-none ${
        collapsed ? 'w-[72px]' : 'w-[244px]'
      }`}
    >
      {/* Top: Brand + Navigation */}
      <div className="flex flex-col min-h-0 flex-1">
        <div className="flex items-center justify-between px-4 h-[64px] border-b border-white/10">
          {!collapsed ? (
            <button
              onClick={() => onSelectView('overview')}
              className="flex items-center gap-2 focus:outline-none group"
              title="aLIGN Management"
            >
              <div className="bg-white rounded-lg px-2.5 py-1.5 flex items-center shadow-sm">
                <AlignLogo />
              </div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/90 leading-tight text-left">
                Mgmt
                <br />
                Suite
              </span>
            </button>
          ) : (
            <button
              onClick={() => onSelectView('overview')}
              className="mx-auto bg-white rounded-lg px-1.5 py-1 flex items-center justify-center shadow-sm"
              title="aLIGN Management"
            >
              <AlignLogo compact />
            </button>
          )}
          {!collapsed && (
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-md text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pt-2">
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-md text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        <nav className="mt-3 px-2.5 space-y-1 overflow-y-auto flex-1">
          {!collapsed && (
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200/70">
              Management Reports
            </div>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            const showPinned = item.id === 'compare' && pinnedCount > 0;
            return (
              <button
                key={item.id}
                onClick={() => onSelectView(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all ${
                  active
                    ? 'bg-white/18 text-white shadow-sm ring-1 ring-white/20'
                    : 'text-blue-100/90 hover:bg-white/10 hover:text-white'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!collapsed && (
                  <>
                    <span className="truncate flex-1 text-left">{item.label}</span>
                    {showPinned ? (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#f97316] text-white leading-none">
                        {pinnedCount}
                      </span>
                    ) : item.badge ? (
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-white/15 text-blue-100 leading-none">
                        {item.badge}
                      </span>
                    ) : null}
                  </>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom: Profile & Utility Links */}
      <div className="border-t border-white/12 px-3 py-3 space-y-2">
        <div
          className={`flex items-center gap-2.5 px-1.5 py-1.5 rounded-lg bg-white/8 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center text-[#0c3b80] font-bold text-xs shrink-0 ring-2 ring-white/30">
            RK
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-semibold text-white truncate leading-tight">
                Dr. Rohit Kapoor
              </div>
              <div className="text-[10px] uppercase tracking-wider text-blue-200/80 truncate">
                Chairman · 160 Schools
              </div>
            </div>
          )}
        </div>

        {!collapsed && (
          <div className="grid grid-cols-3 gap-1 pt-0.5 text-blue-200/85">
            <button className="flex items-center justify-center gap-1 py-1.5 rounded hover:bg-white/10 hover:text-white text-[11px] transition-colors" title="Theme">
              <Palette className="w-3.5 h-3.5" />
            </button>
            <button className="flex items-center justify-center gap-1 py-1.5 rounded hover:bg-white/10 hover:text-white text-[11px] transition-colors relative" title="Alerts">
              <Bell className="w-3.5 h-3.5" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#f97316] absolute top-1 right-4" />
            </button>
            <button className="flex items-center justify-center gap-1 py-1.5 rounded hover:bg-white/10 hover:text-white text-[11px] transition-colors" title="Help">
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center justify-between px-1.5 pt-1 border-t border-white/10 text-[10.5px] text-blue-200/75">
          {!collapsed ? (
            <>
              <span className="flex items-center gap-1.5">
                <LogOut className="w-3 h-3" /> Demo Mode
              </span>
              <span>v2.5</span>
            </>
          ) : (
            <LogOut className="w-3.5 h-3.5 mx-auto" />
          )}
        </div>
      </div>
    </aside>
  );
};
