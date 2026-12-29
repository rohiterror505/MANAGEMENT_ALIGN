import React, { useEffect, useState } from 'react';
import {
  LayoutGrid,
  Users,
  GraduationCap,
  FileQuestion,
  FileText,
  Landmark,
  BarChart3,
  Settings,
  BookOpen,
  Award,
  Brain,
  GitCompareArrows,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  Palette,
  LogOut,
  ChevronDown,
  ChevronUp,
  MapPin,
} from 'lucide-react';
import { ActiveView } from '../types/school';
import { LEARNING_STAGES, StageId } from '../data/stages';
import { AlignLogo } from './AlignLogo';

export type ReportMode = 'marks' | 'competency' | 'blooms';

interface SidebarProps {
  activeView: ActiveView;
  selectedStage: StageId;
  mapMode: ReportMode;
  onSelectView: (view: ActiveView) => void;
  onSelectReportStage: (mode: ReportMode, stageId: StageId) => void;
  onSelectReportMap: (mode: ReportMode, stageId?: StageId) => void;
  onSelectCompareStage: (stageId: StageId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  pinnedCount: number;
}

const REPORT_MODULES: {
  id: ReportMode;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'marks', label: 'Marks-Wise Analysis', icon: BookOpen },
  { id: 'competency', label: 'Competency-Wise', icon: Award },
  { id: 'blooms', label: 'Bloom’s Levels', icon: Brain },
];

const STATIC_TOP_ITEMS: {
  id: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  hasChevron?: boolean;
  children?: string[];
}[] = [
  { id: 'users', label: 'Users', icon: Users },
  { id: 'student-details', label: 'Student details', icon: GraduationCap },
  { id: 'question-report', label: 'Question report', icon: FileQuestion },
  {
    id: 'assessment',
    label: 'Assessment',
    icon: FileText,
    hasChevron: true,
    children: [
      'Create questions',
      'View my questions',
      'Review questions',
      'Design test papers',
      'View test papers',
    ],
  },
  { id: 'question-bank', label: 'Question bank', icon: Landmark },
];

const STATIC_REPORT_SIBLINGS = [
  { id: 'principal-report', label: 'Principal report' },
  { id: 'teacher-report', label: 'Teacher report' },
  { id: 'student-lookup', label: 'Student lookup' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  selectedStage,
  mapMode,
  onSelectView,
  onSelectReportStage,
  onSelectReportMap,
  onSelectCompareStage,
  collapsed,
  onToggleCollapse,
  pinnedCount,
}) => {
  const isInManagementReport =
    activeView === 'marks' ||
    activeView === 'competency' ||
    activeView === 'blooms' ||
    activeView === 'map' ||
    activeView === 'compare';

  const activeModule: ReportMode | null =
    activeView === 'marks' || activeView === 'competency' || activeView === 'blooms'
      ? activeView
      : activeView === 'map'
      ? mapMode
      : null;

  const [reportExpanded, setReportExpanded] = useState(true);
  const [mgmtExpanded, setMgmtExpanded] = useState(true);
  const [expandedModule, setExpandedModule] = useState<ReportMode | null>(
    activeModule ?? 'marks'
  );
  const [expandedMapModule, setExpandedMapModule] = useState<ReportMode | null>(
    activeView === 'map' ? mapMode : null
  );
  const [compareExpanded, setCompareExpanded] = useState(activeView === 'compare');
  const [assessmentExpanded, setAssessmentExpanded] = useState(false);
  const [settingsExpanded, setSettingsExpanded] = useState(false);
  const [toastLabel, setToastLabel] = useState<string | null>(null);

  useEffect(() => {
    if (isInManagementReport) {
      setReportExpanded(true);
      setMgmtExpanded(true);
    }
    if (activeModule) setExpandedModule(activeModule);
    if (activeView === 'map') setExpandedMapModule(mapMode);
    if (activeView === 'compare') setCompareExpanded(true);
  }, [isInManagementReport, activeModule, activeView, mapMode]);

  const showPreviewNotice = (label: string) => {
    setToastLabel(label);
    window.setTimeout(() => {
      setToastLabel((prev) => (prev === label ? null : prev));
    }, 2200);
  };

  const handleToggleModule = (mode: ReportMode) => {
    if (expandedModule === mode && activeView === mode) {
      setExpandedModule(null);
    } else {
      setExpandedModule(mode);
      onSelectReportStage(mode, selectedStage);
    }
  };

  return (
    <aside
      className={`fixed top-0 left-0 z-40 h-screen bg-[#1a56a8] text-white flex flex-col justify-between transition-all duration-200 border-r border-[#124387] select-none shadow-[2px_0_12px_rgba(15,23,42,0.08)] ${
        collapsed ? 'w-[72px]' : 'w-[264px]'
      }`}
    >
      {/* Top: Brand + Navigation */}
      <div className="flex flex-col min-h-0 flex-1">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-4 h-[64px] border-b border-white/15 shrink-0">
          {!collapsed ? (
            <button
              onClick={() => onSelectView('overview')}
              className="flex items-center gap-2 focus:outline-none group"
              title="aLIGN Management"
            >
              <div className="bg-white rounded-lg px-2.5 py-1.5 flex items-center shadow-sm">
                <AlignLogo />
              </div>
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
              className="p-1.5 rounded-md text-blue-100/90 hover:text-white hover:bg-white/10 transition-colors"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="w-[18px] h-[18px]" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pt-2">
            <button
              onClick={onToggleCollapse}
              className="p-1.5 rounded-md text-blue-100 hover:text-white hover:bg-white/10 transition-colors"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="w-[18px] h-[18px]" />
            </button>
          </div>
        )}

        {/* Navigation Tree */}
        <nav className="mt-2.5 px-3 space-y-0.5 overflow-y-auto flex-1 pb-3">
          {/* 1. Dashboard (Executive Overview) */}
          <button
            onClick={() => onSelectView('overview')}
            title={collapsed ? 'Dashboard (Executive Overview)' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-all ${
              activeView === 'overview'
                ? 'bg-white/18 text-white shadow-xs'
                : 'text-blue-50/90 hover:bg-white/10 hover:text-white'
            } ${collapsed ? 'justify-center px-0' : ''}`}
          >
            <LayoutGrid className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span className="truncate flex-1 text-left">Dashboard</span>}
          </button>

          {/* 2–6. Users, Student details, Question report, Assessment, Question bank */}
          {STATIC_TOP_ITEMS.map((item) => {
            const Icon = item.icon;
            const isAssessment = item.id === 'assessment';
            return (
              <div key={item.id}>
                <button
                  onClick={() => {
                    if (isAssessment && !collapsed) {
                      setAssessmentExpanded((v) => !v);
                    } else {
                      showPreviewNotice(item.label);
                    }
                  }}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium text-blue-50/90 hover:bg-white/10 hover:text-white transition-all ${
                    collapsed ? 'justify-center px-0' : ''
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {!collapsed && (
                    <>
                      <span className="truncate flex-1 text-left">{item.label}</span>
                      {item.hasChevron &&
                        (assessmentExpanded ? (
                          <ChevronUp className="w-4 h-4 text-blue-100/80 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-blue-100/80 shrink-0" />
                        ))}
                    </>
                  )}
                </button>
                {!collapsed && isAssessment && assessmentExpanded && item.children && (
                  <div className="relative mt-0.5 ml-[21px] pl-4 border-l border-white/25 space-y-0.5 pb-1">
                    {item.children.map((sub) => (
                      <button
                        key={sub}
                        onClick={() => showPreviewNotice(sub)}
                        className="w-full text-left px-2 py-1.5 rounded-md text-[12.5px] text-blue-100/80 hover:text-white hover:bg-white/8 transition-colors"
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* 7. Report (Expandable accordion — matches reference screenshot) */}
          {!collapsed ? (
            <div className="pt-0.5">
              <button
                onClick={() => setReportExpanded((v) => !v)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-semibold transition-all ${
                  isInManagementReport || reportExpanded
                    ? 'bg-white/15 text-white shadow-xs'
                    : 'text-blue-50/90 hover:bg-white/10 hover:text-white'
                }`}
                aria-expanded={reportExpanded}
              >
                <BarChart3 className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate flex-1 text-left">Report</span>
                {reportExpanded ? (
                  <ChevronUp className="w-4 h-4 text-blue-100 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-blue-100 shrink-0" />
                )}
              </button>

              {reportExpanded && (
                <div className="relative mt-1 ml-[21px] pl-4 border-l border-white/25 space-y-0.5 pb-1">
                  {/* Management report (with active white dot) */}
                  <div className="relative">
                    {isInManagementReport && (
                      <span className="absolute -left-[21.5px] top-[13px] w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.22)]" />
                    )}
                    <button
                      onClick={() => setMgmtExpanded((v) => !v)}
                      className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg text-[13px] transition-all ${
                        isInManagementReport
                          ? 'text-white font-semibold bg-white/12'
                          : 'text-blue-100/90 hover:text-white hover:bg-white/8 font-medium'
                      }`}
                      aria-expanded={mgmtExpanded}
                    >
                      <span className="truncate flex-1 text-left">Management report</span>
                      {mgmtExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 text-blue-100/80 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-blue-100/80 shrink-0" />
                      )}
                    </button>

                    {/* Inside Management report: Marks-Wise, Competency-Wise, Bloom's Levels, Compare Schools */}
                    {mgmtExpanded && (
                      <div className="relative mt-0.5 ml-[10px] pl-3.5 border-l border-white/25 space-y-0.5 pb-1">
                        {REPORT_MODULES.map((mod) => {
                          const Icon = mod.icon;
                          const isModActive = activeModule === mod.id;
                          const isModOpen = expandedModule === mod.id;

                          return (
                            <div key={mod.id} className="relative">
                              {isModActive && (
                                <span className="absolute -left-[18.5px] top-[12px] w-2 h-2 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.22)]" />
                              )}
                              <button
                                onClick={() => handleToggleModule(mod.id)}
                                className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[12.5px] transition-all ${
                                  isModActive
                                    ? 'text-white font-semibold bg-white/12'
                                    : 'text-blue-100/85 hover:text-white hover:bg-white/8 font-medium'
                                }`}
                                aria-expanded={isModOpen}
                              >
                                <Icon className="w-3.5 h-3.5 shrink-0 opacity-90" />
                                <span className="truncate flex-1 text-left">{mod.label}</span>
                                {isModOpen ? (
                                  <ChevronUp className="w-3 h-3 text-blue-100/80 shrink-0" />
                                ) : (
                                  <ChevronDown className="w-3 h-3 text-blue-100/80 shrink-0" />
                                )}
                              </button>

                              {/* Stages + India Map inside each module */}
                              {isModOpen && (
                                <div className="relative mt-0.5 ml-[10px] pl-3 border-l border-white/20 space-y-0.5 pb-1">
                                  {LEARNING_STAGES.map((st) => {
                                    const isStageActive =
                                      activeView === mod.id && selectedStage === st.id;
                                    return (
                                      <div key={st.id} className="relative">
                                        {isStageActive && (
                                          <span className="absolute -left-[16.5px] top-[10px] w-2 h-2 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.22)]" />
                                        )}
                                        <button
                                          onClick={() => onSelectReportStage(mod.id, st.id)}
                                          className={`w-full flex items-center justify-between px-2 py-1 rounded-md text-[11.5px] transition-all text-left ${
                                            isStageActive
                                              ? 'text-white font-semibold bg-white/12'
                                              : 'text-blue-100/75 hover:text-white hover:bg-white/8'
                                          }`}
                                        >
                                          <span className="truncate">{st.shortLabel}</span>
                                          <span
                                            className={`text-[9.5px] font-semibold shrink-0 ml-1 ${
                                              isStageActive ? 'text-white' : 'text-blue-200/70'
                                            }`}
                                          >
                                            {st.gradeRange}
                                          </span>
                                        </button>
                                      </div>
                                    );
                                  })}

                                  {/* India Map for this module (expandable with 5 stages) */}
                                  {(() => {
                                    const isMapActive =
                                      activeView === 'map' && mapMode === mod.id;
                                    const isMapOpen = expandedMapModule === mod.id;
                                    return (
                                      <div className="relative pt-0.5">
                                        {isMapActive && (
                                          <span className="absolute -left-[16.5px] top-[11px] w-2 h-2 rounded-full bg-amber-300 shadow-[0_0_0_3px_rgba(252,211,77,0.28)]" />
                                        )}
                                        <button
                                          onClick={() => {
                                            if (isMapOpen && isMapActive) {
                                              setExpandedMapModule(null);
                                            } else {
                                              setExpandedMapModule(mod.id);
                                              onSelectReportMap(mod.id, selectedStage);
                                            }
                                          }}
                                          className={`w-full flex items-center gap-1.5 px-2 py-1 rounded-md text-[11.5px] transition-all text-left ${
                                            isMapActive
                                              ? 'text-amber-200 font-semibold bg-white/14'
                                              : 'text-blue-100/80 hover:text-amber-200 hover:bg-white/8'
                                          }`}
                                          aria-expanded={isMapOpen}
                                        >
                                          <MapPin className="w-3 h-3 shrink-0" />
                                          <span className="truncate flex-1">India Map</span>
                                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-white/15 text-blue-50">
                                            160
                                          </span>
                                          {isMapOpen ? (
                                            <ChevronUp className="w-3 h-3 opacity-80 shrink-0" />
                                          ) : (
                                            <ChevronDown className="w-3 h-3 opacity-80 shrink-0" />
                                          )}
                                        </button>

                                        {isMapOpen && (
                                          <div className="relative mt-0.5 ml-[10px] pl-3 border-l border-amber-300/30 space-y-0.5 pb-1">
                                            {LEARNING_STAGES.map((st) => {
                                              const isMapStageActive =
                                                isMapActive && selectedStage === st.id;
                                              return (
                                                <div key={st.id} className="relative">
                                                  {isMapStageActive && (
                                                    <span className="absolute -left-[16px] top-[9px] w-1.5 h-1.5 rounded-full bg-amber-300 shadow-[0_0_0_2px_rgba(252,211,77,0.3)]" />
                                                  )}
                                                  <button
                                                    onClick={() => onSelectReportMap(mod.id, st.id)}
                                                    className={`w-full flex items-center justify-between px-2 py-1 rounded-md text-[11px] transition-all text-left ${
                                                      isMapStageActive
                                                        ? 'text-amber-200 font-semibold bg-white/12'
                                                        : 'text-blue-100/70 hover:text-amber-100 hover:bg-white/8'
                                                    }`}
                                                  >
                                                    <span className="truncate">{st.shortLabel}</span>
                                                    <span className="text-[9px] font-semibold shrink-0 ml-1 opacity-80">
                                                      {st.gradeRange}
                                                    </span>
                                                  </button>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })()}
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {/* Compare Schools (expandable with 5 stages, matching others) */}
                        <div className="relative">
                          {activeView === 'compare' && (
                            <span className="absolute -left-[18.5px] top-[12px] w-2 h-2 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.22)]" />
                          )}
                          <button
                            onClick={() => {
                              if (compareExpanded && activeView === 'compare') {
                                setCompareExpanded(false);
                              } else {
                                setCompareExpanded(true);
                                onSelectCompareStage(selectedStage);
                              }
                            }}
                            className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[12.5px] transition-all ${
                              activeView === 'compare'
                                ? 'text-white font-semibold bg-white/12'
                                : 'text-blue-100/85 hover:text-white hover:bg-white/8 font-medium'
                            }`}
                            aria-expanded={compareExpanded}
                          >
                            <GitCompareArrows className="w-3.5 h-3.5 shrink-0 opacity-90" />
                            <span className="truncate flex-1 text-left">Compare Schools</span>
                            {pinnedCount > 0 && (
                              <span className="px-1.5 py-0.5 text-[9.5px] font-bold rounded-full bg-[#f97316] text-white leading-none">
                                {pinnedCount}
                              </span>
                            )}
                            {compareExpanded ? (
                              <ChevronUp className="w-3 h-3 text-blue-100/80 shrink-0" />
                            ) : (
                              <ChevronDown className="w-3 h-3 text-blue-100/80 shrink-0" />
                            )}
                          </button>

                          {compareExpanded && (
                            <div className="relative mt-0.5 ml-[10px] pl-3 border-l border-white/20 space-y-0.5 pb-1">
                              {LEARNING_STAGES.map((st) => {
                                const isStageActive =
                                  activeView === 'compare' && selectedStage === st.id;
                                return (
                                  <div key={st.id} className="relative">
                                    {isStageActive && (
                                      <span className="absolute -left-[16.5px] top-[10px] w-2 h-2 rounded-full bg-white shadow-[0_0_0_3px_rgba(255,255,255,0.22)]" />
                                    )}
                                    <button
                                      onClick={() => onSelectCompareStage(st.id)}
                                      className={`w-full flex items-center justify-between px-2 py-1 rounded-md text-[11.5px] transition-all text-left ${
                                        isStageActive
                                          ? 'text-white font-semibold bg-white/12'
                                          : 'text-blue-100/75 hover:text-white hover:bg-white/8'
                                      }`}
                                    >
                                      <span className="truncate">{st.shortLabel}</span>
                                      <span
                                        className={`text-[9.5px] font-semibold shrink-0 ml-1 ${
                                          isStageActive ? 'text-white' : 'text-blue-200/70'
                                        }`}
                                      >
                                        {st.gradeRange}
                                      </span>
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Sibling Report items from reference screenshot */}
                  {STATIC_REPORT_SIBLINGS.map((sib) => (
                    <button
                      key={sib.id}
                      onClick={() => showPreviewNotice(sib.label)}
                      className="w-full text-left px-2 py-2 rounded-lg text-[13px] text-blue-100/80 hover:text-white hover:bg-white/8 transition-colors"
                    >
                      {sib.label}
                    </button>
                  ))}
                </div>
              )}

              {/* 8. Settings */}
              <div className="pt-0.5">
                <button
                  onClick={() => setSettingsExpanded((v) => !v)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium text-blue-50/90 hover:bg-white/10 hover:text-white transition-all"
                  aria-expanded={settingsExpanded}
                >
                  <Settings className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate flex-1 text-left">Settings</span>
                  {settingsExpanded ? (
                    <ChevronUp className="w-4 h-4 text-blue-100/80 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-blue-100/80 shrink-0" />
                  )}
                </button>
                {settingsExpanded && (
                  <div className="relative mt-0.5 ml-[21px] pl-4 border-l border-white/25 space-y-0.5 pb-1">
                    {['Profile', 'Academic Year', 'Permissions'].map((sub) => (
                      <button
                        key={sub}
                        onClick={() => showPreviewNotice(sub)}
                        className="w-full text-left px-2 py-1.5 rounded-md text-[12.5px] text-blue-100/80 hover:text-white hover:bg-white/8 transition-colors"
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Collapsed icon-only shortcuts */
            <div className="space-y-1 pt-1 border-t border-white/10">
              {REPORT_MODULES.map((mod) => {
                const Icon = mod.icon;
                const active = activeModule === mod.id;
                return (
                  <button
                    key={mod.id}
                    onClick={() => onSelectReportStage(mod.id, selectedStage)}
                    title={mod.label}
                    className={`w-full flex items-center justify-center py-2.5 rounded-lg transition-all ${
                      active
                        ? 'bg-white/18 text-white shadow-xs'
                        : 'text-blue-100/90 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                  </button>
                );
              })}
              <button
                onClick={() => onSelectView('compare')}
                title="Compare Schools"
                className={`relative w-full flex items-center justify-center py-2.5 rounded-lg transition-all ${
                  activeView === 'compare'
                    ? 'bg-white/18 text-white shadow-xs'
                    : 'text-blue-100/90 hover:bg-white/10 hover:text-white'
                }`}
              >
                <GitCompareArrows className="w-[18px] h-[18px]" />
                {pinnedCount > 0 && (
                  <span className="absolute top-1 right-2.5 w-2 h-2 rounded-full bg-[#f97316]" />
                )}
              </button>
              <button
                onClick={() => showPreviewNotice('Settings')}
                title="Settings"
                className="w-full flex items-center justify-center py-2.5 rounded-lg text-blue-100/90 hover:bg-white/10 hover:text-white transition-all"
              >
                <Settings className="w-[18px] h-[18px]" />
              </button>
            </div>
          )}
        </nav>

        {/* Subtle inline feedback when clicking reference-only portal links */}
        {!collapsed && toastLabel && (
          <div className="mx-3 mb-2 px-3 py-1.5 rounded-lg bg-white/15 border border-white/25 text-[11px] font-medium text-blue-50 text-center">
            {toastLabel} — Portal module preview
          </div>
        )}
      </div>

      {/* Bottom: Profile & Utility Links (matches reference screenshot) */}
      <div className="border-t border-white/12 px-3 py-2.5 space-y-0.5 shrink-0">
        <div
          className={`flex items-center gap-2.5 px-2 py-2 rounded-lg ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="w-8 h-8 rounded-full bg-white text-[#1a56a8] flex items-center justify-center font-extrabold text-xs shrink-0 ring-2 ring-white/30 shadow-sm">
            RK
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-white truncate leading-tight">
                Dr. Rohit Kapoor
              </div>
              <div className="text-[10px] uppercase tracking-wider text-blue-200/85 truncate">
                Chairman · 160 Schools
              </div>
            </div>
          )}
        </div>

        {!collapsed && (
          <div className="space-y-0.5 text-[13px] text-blue-50/90">
            <button
              onClick={() => showPreviewNotice('Theme')}
              className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span className="flex-1 text-left">Theme</span>
              <ChevronDown className="w-3.5 h-3.5 text-blue-200/80" />
            </button>
            <button
              onClick={() => showPreviewNotice('Notifications')}
              className="w-full flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-white/10 hover:text-white transition-colors"
            >
              <Bell className="w-4 h-4 shrink-0" />
              <span className="flex-1 text-left">Notifications</span>
            </button>
          </div>
        )}

        <div className="pt-1.5 mt-1 border-t border-white/12">
          <button
            onClick={() => showPreviewNotice('Logout')}
            className={`w-full flex items-center gap-3 px-2.5 py-1.5 rounded-lg text-[13px] text-blue-50/85 hover:bg-white/10 hover:text-white transition-colors ${
              collapsed ? 'justify-center px-0' : ''
            }`}
            title="Logout"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">Logout</span>
                <span className="text-[10.5px] text-blue-200/75">v2.5</span>
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};
