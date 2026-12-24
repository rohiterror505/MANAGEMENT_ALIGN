import React, { useState } from 'react';
import { CheckSquare, Square, Filter, ChevronDown, ChevronUp } from 'lucide-react';
import { GradeKey, Zone } from '../types/school';
import { getCommonSubjectsForGrade, GRADE_KEYS } from '../data/benchmarks';
import { AcademicScope, formatSubjectLabel } from '../utils/academicScope';
import { ZONES } from '../utils/analytics';

interface ScientificScopeBarProps {
  scope: AcademicScope;
  onChangeGrade: (grade: GradeKey) => void;
  onToggleSubject: (subject: string) => void;
  onSelectAllCommon: () => void;
  onChangeZone: (zone: Zone | 'All') => void;
  activeSchoolCount: number;
  assessedCount: number;
}

export const ScientificScopeBar: React.FC<ScientificScopeBarProps> = ({
  scope,
  onChangeGrade,
  onToggleSubject,
  onSelectAllCommon,
  onChangeZone,
  activeSchoolCount,
  assessedCount,
}) => {
  const [subjectsExpanded, setSubjectsExpanded] = useState(false);
  const commonSubjects = getCommonSubjectsForGrade(scope.grade);
  const allChecked =
    scope.subjects.length === commonSubjects.length &&
    commonSubjects.every((c) => scope.subjects.includes(c));
  const summaryLabel = formatSubjectLabel(scope.grade, scope.subjects);

  return (
    <div className="bg-white/95 backdrop-blur-sm border-b border-slate-200 px-3 sm:px-5 lg:px-6 py-2 sticky top-14 lg:top-[52px] z-20 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      <div className="max-w-[1600px] mx-auto space-y-2">
        {/* Compact Single Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[#114b9e] bg-blue-50 border border-blue-200 px-2 py-1 rounded-md">
              <Filter className="w-3 h-3" /> Scope
            </span>

            <select
              value={scope.grade}
              onChange={(e) => onChangeGrade(e.target.value as GradeKey)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#114b9e]"
              aria-label="Select grade"
            >
              {GRADE_KEYS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>

            <button
              onClick={() => setSubjectsExpanded((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors ${
                subjectsExpanded
                  ? 'bg-[#114b9e] text-white border-[#114b9e]'
                  : 'bg-blue-50/70 text-[#114b9e] border-blue-200 hover:bg-blue-100'
              }`}
            >
              <span>Subjects: {summaryLabel}</span>
              {subjectsExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <select
              value={scope.zone}
              onChange={(e) => onChangeZone(e.target.value as Zone | 'All')}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#114b9e]"
              aria-label="Select zone"
            >
              <option value="All">All India Zones</option>
              {ZONES.map((z) => (
                <option key={z} value={z}>{z} Zone</option>
              ))}
            </select>
          </div>

          <div className="text-[11px] font-semibold text-slate-500">
            <b className="text-slate-800">{activeSchoolCount}</b> schools ·{' '}
            <b className="text-[#114b9e]">{assessedCount.toLocaleString('en-IN')}</b> entries
          </div>
        </div>

        {/* Expandable Subject Checkboxes (keeps top bar slim by default!) */}
        {subjectsExpanded && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Common (160/160):
            </span>
            {commonSubjects.map((subj) => {
              const checked = scope.subjects.includes(subj);
              return (
                <button
                  key={subj}
                  onClick={() => onToggleSubject(subj)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                    checked
                      ? 'bg-[#114b9e] text-white border-[#114b9e] shadow-xs'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50 hover:text-[#114b9e]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-3 h-3 shrink-0" />
                  ) : (
                    <Square className="w-3 h-3 shrink-0 opacity-60" />
                  )}
                  {subj}
                </button>
              );
            })}
            {!allChecked && (
              <button
                onClick={onSelectAllCommon}
                className="text-[10.5px] font-bold text-[#114b9e] hover:underline px-1.5 py-1"
              >
                Reset All
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
