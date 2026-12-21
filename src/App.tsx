import React, { useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import { SCHOOLS } from './data/schoolsData';
import { getCommonSubjectsForGrade } from './data/benchmarks';
import { ActiveView, GradeKey, School, Zone } from './types/school';
import { AcademicScope, computeScopedSchools } from './utils/academicScope';
import { Sidebar } from './components/Sidebar';
import { AlignLogo } from './components/AlignLogo';
import { ScientificScopeBar } from './components/ScientificScopeBar';
import { ExecutiveOverview } from './components/ExecutiveOverview';
import { IndiaMapExplorer } from './components/IndiaMapExplorer';
import { BalanceMatrixView } from './components/BalanceMatrixView';
import { ThresholdGrowthView } from './components/ThresholdGrowthView';
import { CoreCompetencyView } from './components/CoreCompetencyView';
import { CompareView } from './components/CompareView';
import { CompareTray } from './components/CompareTray';

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);

  // Global Scientific Academic Scope — shared across ALL views so NO metric is an arbitrary cumulative avg!
  const [scope, setScope] = useState<AcademicScope>(() => ({
    grade: 'Class 10',
    subjects: getCommonSubjectsForGrade('Class 10'),
    zone: 'All',
  }));

  const scopedResult = useMemo(() => computeScopedSchools(SCHOOLS, scope), [scope]);

  const totalAssessedEntries = useMemo(
    () => scopedResult.filteredScoped.reduce((sum, s) => sum + s.scopedAssessed, 0),
    [scopedResult.filteredScoped]
  );

  const pinnedSchools = useMemo(() => {
    const byId = new Map(scopedResult.allScoped.map((s) => [s.id, s]));
    return pinnedIds.map((id) => byId.get(id)).filter(Boolean) as School[];
  }, [pinnedIds, scopedResult.allScoped]);

  const handleChangeGrade = (grade: GradeKey) => {
    setScope((prev) => ({
      ...prev,
      grade,
      subjects: getCommonSubjectsForGrade(grade),
    }));
  };

  const handleToggleSubject = (subject: string) => {
    setScope((prev) => {
      const exists = prev.subjects.includes(subject);
      if (exists) {
        if (prev.subjects.length === 1) return prev; // Keep at least 1 common subject selected
        return { ...prev, subjects: prev.subjects.filter((s) => s !== subject) };
      }
      return { ...prev, subjects: [...prev.subjects, subject] };
    });
  };

  const handleSelectAllCommon = () => {
    setScope((prev) => ({
      ...prev,
      subjects: getCommonSubjectsForGrade(prev.grade),
    }));
  };

  const handleChangeZone = (zone: Zone | 'All') => {
    setScope((prev) => ({ ...prev, zone }));
  };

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
    if (zone) {
      setScope((prev) => ({ ...prev, zone }));
    }
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Show global Grade/Subject/Zone bar on every management view
  const showGlobalScopeBar = true;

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
        <header className="lg:hidden sticky top-0 z-40 h-14 bg-[#114b9e] text-white px-4 flex items-center justify-between shadow-sm">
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
          <span className="text-[10.5px] font-semibold text-blue-100">{scope.grade}</span>
        </header>

        {/* Global Scientific Scope Filter Bar (Grade + Common Subjects + Zone) */}
        {showGlobalScopeBar && (
          <ScientificScopeBar
            scope={scope}
            onChangeGrade={handleChangeGrade}
            onToggleSubject={handleToggleSubject}
            onSelectAllCommon={handleSelectAllCommon}
            onChangeZone={handleChangeZone}
            activeSchoolCount={scopedResult.filteredScoped.length}
            assessedCount={totalAssessedEntries}
          />
        )}

        {/* Active View Body */}
        <main
          className={`flex-1 p-4 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto ${
            pinnedIds.length > 0 && activeView !== 'compare' ? 'pb-24' : ''
          }`}
        >
          {activeView === 'overview' && (
            <ExecutiveOverview
              schools={scopedResult.allScoped}
              scopedSchools={scopedResult.filteredScoped}
              scopeLabel={scopedResult.scopeLabel}
              groupAvgAcademic={scopedResult.groupAvgAcademic}
              groupAvgCoCurricular={scopedResult.groupAvgCoCurricular}
              selectedZone={scope.zone}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
              onNavigate={handleNavigate}
            />
          )}

          {activeView === 'map' && (
            <IndiaMapExplorer
              schools={scopedResult.allScoped}
              initialZone={scope.zone}
              onChangeZone={handleChangeZone}
              scopeLabel={scopedResult.scopeLabel}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
              onOpenCompare={() => handleNavigate('compare')}
            />
          )}

          {activeView === 'matrix' && (
            <BalanceMatrixView
              schools={scopedResult.filteredScoped}
              scopeLabel={scopedResult.scopeLabel}
              groupAvgAcademic={scopedResult.groupAvgAcademic}
              groupAvgCoCurricular={scopedResult.groupAvgCoCurricular}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeView === 'threshold' && (
            <ThresholdGrowthView
              rawSchools={SCHOOLS}
              scopedSchools={scopedResult.filteredScoped}
              globalGrade={scope.grade}
              globalSubjects={scope.subjects}
              zoneFilter={scope.zone}
              onChangeGrade={handleChangeGrade}
              onToggleSubject={handleToggleSubject}
              onSelectAllCommon={handleSelectAllCommon}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeView === 'competency' && (
            <CoreCompetencyView
              schools={scopedResult.allScoped}
              selectedGrade={scope.grade}
              selectedSubjects={scope.subjects}
              scopeLabel={scopedResult.scopeLabel}
            />
          )}

          {activeView === 'compare' && (
            <CompareView
              schools={scopedResult.allScoped}
              scopeLabel={scopedResult.scopeLabel}
              pinnedIds={pinnedIds}
              onSetPinnedIds={setPinnedIds}
              onRemovePin={(id) => setPinnedIds((p) => p.filter((x) => x !== id))}
              onAddPin={handleAddPin}
            />
          )}
        </main>

        {/* Clean Footer */}
        <footer className="mt-auto px-4 sm:px-6 py-3 border-t border-slate-200/80 bg-white/70 flex flex-col sm:flex-row items-center justify-between gap-1 text-center sm:text-left text-[11px] text-slate-500">
          <span>© sanskrit-e-solutions · aLIGN Management Suite (Scientifically scoped to {scopedResult.scopeLabel})</span>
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
