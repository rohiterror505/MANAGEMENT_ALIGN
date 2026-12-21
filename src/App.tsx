import React, { useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import { SCHOOLS, SCHOOL_BY_ID } from './data/schoolsData';
import { ActiveView, School, Zone } from './types/school';
import { Sidebar } from './components/Sidebar';
import { AlignLogo } from './components/AlignLogo';
import { ExecutiveOverview } from './components/ExecutiveOverview';
import { IndiaMapExplorer } from './components/IndiaMapExplorer';
import { BalanceMatrixView } from './components/BalanceMatrixView';
import { CommonSubjectScaleView } from './components/CommonSubjectScaleView';
import { ThresholdGrowthView } from './components/ThresholdGrowthView';
import { CoreCompetencyView } from './components/CoreCompetencyView';
import { CompareView } from './components/CompareView';
import { CompareTray } from './components/CompareTray';

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mapInitialZone, setMapInitialZone] = useState<Zone | 'All'>('All');
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);

  const pinnedSchools = useMemo(
    () => pinnedIds.map((id) => SCHOOL_BY_ID[id]).filter(Boolean) as School[],
    [pinnedIds]
  );

  const handleTogglePin = (id: string) => {
    setPinnedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleAddPin = (id: string) => {
    setPinnedIds((prev) => {
      if (prev.includes(id) || prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const handleNavigate = (view: ActiveView, zone?: Zone | 'All') => {
    if (view === 'map' && zone) {
      setMapInitialZone(zone);
    }
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar
          activeView={activeView}
          onSelectView={(v) => handleNavigate(v)}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          pinnedCount={pinnedIds.length}
        />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10">
            <Sidebar
              activeView={activeView}
              onSelectView={(v) => handleNavigate(v)}
              collapsed={false}
              onToggleCollapse={() => setMobileMenuOpen(false)}
              pinnedCount={pinnedIds.length}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 min-h-screen transition-all duration-200 ${
          sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[244px]'
        }`}
      >
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-[#114b9e] text-white px-4 flex items-center justify-between shadow-sm">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-1.5 rounded-lg hover:bg-white/10"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="bg-white rounded-md px-2 py-1 flex items-center shadow-sm">
            <AlignLogo className="h-[22px]" />
          </div>
          <span className="text-[11px] font-semibold text-blue-100">160 Schools</span>
        </header>

        {/* Active View Body */}
        <main
          className={`flex-1 p-4 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto ${
            pinnedIds.length > 0 && activeView !== 'compare' ? 'pb-24' : ''
          }`}
        >
          {activeView === 'overview' && (
            <ExecutiveOverview
              schools={SCHOOLS}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'map' && (
            <IndiaMapExplorer
              key={mapInitialZone}
              schools={SCHOOLS}
              initialZone={mapInitialZone}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
              onOpenCompare={() => handleNavigate('compare')}
            />
          )}

          {activeView === 'matrix' && (
            <BalanceMatrixView
              schools={SCHOOLS}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeView === 'subjects' && (
            <CommonSubjectScaleView
              schools={SCHOOLS}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeView === 'threshold' && (
            <ThresholdGrowthView
              schools={SCHOOLS}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeView === 'competency' && <CoreCompetencyView schools={SCHOOLS} />}

          {activeView === 'compare' && (
            <CompareView
              schools={SCHOOLS}
              pinnedIds={pinnedIds}
              onSetPinnedIds={setPinnedIds}
              onRemovePin={(id) => setPinnedIds((p) => p.filter((x) => x !== id))}
              onAddPin={handleAddPin}
            />
          )}
        </main>

        {/* Clean Footer */}
        <footer className="mt-auto px-4 sm:px-6 py-3 border-t border-slate-200/80 bg-white/70 flex flex-col sm:flex-row items-center justify-between gap-1 text-center sm:text-left text-[11px] text-slate-500">
          <span>© sanskrit-e-solutions · aLIGN Management Suite (160-school executive analytics)</span>
          <span>Live Data-Driven Insights</span>
        </footer>
      </div>

      {/* Floating Compare Tray */}
      {activeView !== 'compare' && (
        <CompareTray
          pinnedSchools={pinnedSchools}
          onRemove={(id) => setPinnedIds((p) => p.filter((x) => x !== id))}
          onClear={() => setPinnedIds([])}
          onCompare={() => handleNavigate('compare')}
        />
      )}
    </div>
  );
}

export default App;
