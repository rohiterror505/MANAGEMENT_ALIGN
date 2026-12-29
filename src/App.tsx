import React, { useMemo, useState } from 'react';
import { Menu, Info } from 'lucide-react';
import { SCHOOLS } from './data/schoolsData';
import { getCommonSubjectsForGrade } from './data/benchmarks';
import { ActiveView, GradeKey, School, Zone } from './types/school';
import { getStageById, StageId } from './data/stages';
import { AcademicScope, computeScopedSchools } from './utils/academicScope';
import { ReportMode, Sidebar } from './components/Sidebar';
import { AlignLogo } from './components/AlignLogo';
import { ScientificScopeBar } from './components/ScientificScopeBar';
import { ExecutiveOverview } from './components/ExecutiveOverview';
import { IndiaMapExplorer } from './components/IndiaMapExplorer';
import { MarksWiseView } from './components/MarksWiseView';
import { CompetencyWiseView } from './components/CompetencyWiseView';
import { BloomsLevelsView } from './components/BloomsLevelsView';
import { CompareView } from './components/CompareView';
import { CompareTray } from './components/CompareTray';
import { DescriptorsDrawer } from './components/DescriptorsDrawer';

const VIEW_LABELS: Record<ActiveView, string> = {
  overview: 'Executive Overview',
  marks: 'Marks-Wise Analysis',
  competency: 'Competency-Wise',
  blooms: 'Bloom’s Levels',
  map: 'India Map Explorer',
  compare: 'Compare Schools',
};

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>('marks');
  const [selectedStage, setSelectedStage] = useState<StageId>('secondary');
  const [mapMode, setMapMode] = useState<ReportMode>('marks');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [descriptorsOpen, setDescriptorsOpen] = useState(false);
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

  const handleSelectReportStage = (mode: ReportMode, stageId: StageId) => {
    setSelectedStage(stageId);
    setMapMode(mode);
    setActiveView(mode);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectReportMap = (mode: ReportMode, stageId?: StageId) => {
    setMapMode(mode);
    if (stageId) setSelectedStage(stageId);
    setActiveView('map');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCompareStage = (stageId: StageId) => {
    setSelectedStage(stageId);
    setActiveView('compare');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeStageMeta = getStageById(selectedStage);
  const breadcrumbSub =
    activeView === 'marks' || activeView === 'competency' || activeView === 'blooms' || activeView === 'compare'
      ? `${activeStageMeta.shortLabel} (${activeStageMeta.gradeRange})`
      : activeView === 'map'
      ? `${mapMode === 'marks' ? 'Marks-Wise' : mapMode === 'competency' ? 'Competency-Wise' : 'Bloom’s'} · ${activeStageMeta.shortLabel}`
      : null;

  // Marks-Wise, Competency-Wise, Map & Compare have their own 5-Stage (1-2, 3-5, 6-8, 9-10, 11-12) controls
  const showGlobalScopeBar = activeView === 'overview';

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar
          activeView={activeView}
          selectedStage={selectedStage}
          mapMode={mapMode}
          onSelectView={(v) => handleNavigate(v)}
          onSelectReportStage={handleSelectReportStage}
          onSelectReportMap={handleSelectReportMap}
          onSelectCompareStage={handleSelectCompareStage}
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
              selectedStage={selectedStage}
              mapMode={mapMode}
              onSelectView={(v) => handleNavigate(v)}
              onSelectReportStage={handleSelectReportStage}
              onSelectReportMap={handleSelectReportMap}
              onSelectCompareStage={handleSelectCompareStage}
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
          sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[264px]'
        }`}
      >
        {/* Desktop Top Utility Bar */}
        <header className="hidden lg:flex sticky top-0 z-30 h-[52px] bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-6 items-center justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 text-xs min-w-0">
              <span className="font-semibold text-slate-400 whitespace-nowrap">
                {activeView === 'overview' ? 'aLIGN Management Suite' : 'Management Report'}
              </span>
              <span className="text-slate-300">/</span>
              <span className="font-bold text-slate-800 truncate">
                {VIEW_LABELS[activeView]}
              </span>
              {breadcrumbSub && (
                <>
                  <span className="text-slate-300">/</span>
                  <span className="font-semibold text-[#114b9e] whitespace-nowrap">
                    {breadcrumbSub}
                  </span>
                </>
              )}
            </div>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-[#114b9e] bg-blue-50/90 border border-blue-200/80 px-2.5 py-0.5 rounded-full whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              160 Schools · 4 Zones
            </span>
          </div>

          <button
            type="button"
            onClick={() => setDescriptorsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-blue-200/90 bg-white hover:bg-[#114b9e] text-[#114b9e] hover:text-white text-xs font-bold shadow-xs transition-all duration-150 shrink-0"
            title="Open Descriptors & Guide (i)"
            aria-label="Open Descriptors & Guide"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Descriptors</span>
          </button>
        </header>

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
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-[10.5px] font-semibold text-blue-100">
              {scope.grade}
            </span>
            <button
              type="button"
              onClick={() => setDescriptorsOpen(true)}
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 flex items-center justify-center text-white transition-colors"
              aria-label="Open Descriptors & Guide"
              title="Descriptors & Guide"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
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
          key={activeView}
          className={`flex-1 p-4 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto animate-fade-in ${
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
              mode={mapMode}
              onChangeMode={setMapMode}
              stageId={selectedStage}
              onChangeStage={setSelectedStage}
            />
          )}

          {activeView === 'marks' && (
            <MarksWiseView
              allSchools={SCHOOLS}
              zoneFilter={scope.zone}
              onChangeZone={handleChangeZone}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
              stageId={selectedStage}
              onChangeStage={setSelectedStage}
              onOpenMap={() => handleSelectReportMap('marks')}
            />
          )}

          {activeView === 'competency' && (
            <CompetencyWiseView
              allSchools={SCHOOLS}
              zoneFilter={scope.zone}
              onChangeZone={handleChangeZone}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
              stageId={selectedStage}
              onChangeStage={setSelectedStage}
              onOpenMap={() => handleSelectReportMap('competency')}
            />
          )}

          {activeView === 'blooms' && (
            <BloomsLevelsView
              allSchools={SCHOOLS}
              zoneFilter={scope.zone}
              onChangeZone={handleChangeZone}
              pinnedIds={pinnedIds}
              onTogglePin={handleTogglePin}
              stageId={selectedStage}
              onChangeStage={setSelectedStage}
              onOpenMap={() => handleSelectReportMap('blooms')}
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
              stageId={selectedStage}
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

      {/* Descriptors & Guide Drawer */}
      <DescriptorsDrawer
        open={descriptorsOpen}
        onClose={() => setDescriptorsOpen(false)}
        activeView={activeView}
      />
    </div>
  );
}

export default App;
