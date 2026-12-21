import { GradeKey, QuadrantKey, School, Zone } from '../types/school';
import { getCommonSubjectsForGrade } from '../data/benchmarks';
import { avg, round1 } from './analytics';

export interface AcademicScope {
  grade: GradeKey;
  subjects: string[]; // Selected common subjects (1, 2, or N)
  zone: Zone | 'All';
}

export interface ScopedSchool extends School {
  // Dynamically recalculated ONLY from (scope.grade, scope.subjects)
  scopedAssessed: number;
  scopedBelow40Count: number;
  scopedAdequateCount: number;
  scopedGoodCount: number;
  scopedExcellentCount: number;
  scopedAbove40Count: number;
  scopedBelow40Pct: number;
  scopedAdequatePct: number;
  scopedGoodPct: number;
  scopedExcellentPct: number;
  scopedAbove40Pct: number;
  scopedMatchedSubjects: number;
}

export interface ScopedResult {
  allScoped: ScopedSchool[]; // All 160 (or offering) schools computed on exact (grade, subjects)
  filteredScoped: ScopedSchool[]; // Further filtered by scope.zone
  groupAvgAcademic: number;
  groupAvgCoCurricular: number;
  groupAvgComposite: number;
  groupAvgBelow40Pct: number;
  scopeLabel: string; // e.g. "Class 10 · Mathematics + Science"
  shortSubjectLabel: string;
}

export function formatSubjectLabel(grade: GradeKey, subjects: string[]): string {
  const common = getCommonSubjectsForGrade(grade);
  const allCommonSelected =
    subjects.length === common.length && common.every((c) => subjects.includes(c));
  if (allCommonSelected) return `${common.length} Common Subjects`;
  if (subjects.length <= 2) return subjects.join(' + ');
  return `${subjects.length} Subjects (${subjects.slice(0, 2).join(', ')}…)`;
}

export function computeScopedSchools(
  rawSchools: School[],
  scope: AcademicScope
): ScopedResult {
  const common = getCommonSubjectsForGrade(scope.grade);
  const activeSubjects = scope.subjects.length ? scope.subjects : common;

  // Step 1: Compute exact student-weighted metrics from ONLY (scope.grade, activeSubjects)
  const baseRows = rawSchools
    .map((school) => {
      const gradeMap = school.subjectStats[scope.grade] ?? {};
      let assessed = 0;
      let weightedScoreSum = 0;
      let below40Count = 0;
      let adequateCount = 0;
      let goodCount = 0;
      let excellentCount = 0;
      let above40Count = 0;
      let matchedSubjects = 0;

      for (const subj of activeSubjects) {
        const st = gradeMap[subj];
        if (!st) continue;
        matchedSubjects += 1;
        assessed += st.assessed;
        weightedScoreSum += st.avgScore * st.assessed;
        below40Count += st.below40Count;
        adequateCount += st.band41_60Count;
        goodCount += st.band61_80Count;
        excellentCount += st.band81_100Count;
        above40Count += st.above40Count;
      }

      if (matchedSubjects === 0 || assessed === 0) return null;

      const academicScore = round1(weightedScoreSum / assessed);
      const compositeScore = round1(academicScore * 0.62 + school.coCurricularScore * 0.38);
      const scopedBelow40Pct = round1((below40Count / assessed) * 100);
      const scopedAbove40Pct = round1(100 - scopedBelow40Pct);
      const scopedAdequatePct = round1((adequateCount / assessed) * 100);
      const scopedGoodPct = round1((goodCount / assessed) * 100);
      const scopedExcellentPct = round1(
        Math.max(0, scopedAbove40Pct - scopedAdequatePct - scopedGoodPct)
      );

      // Recompute marksBands so CompareView & exports stay 100% scientifically aligned!
      const niRounded = Math.round(scopedBelow40Pct);
      const exRounded = Math.round(scopedExcellentPct);
      const gdRounded = Math.round(scopedGoodPct);
      const avRounded = Math.max(0, 100 - niRounded - exRounded - gdRounded);

      return {
        ...school,
        academicScore,
        compositeScore,
        needImprovementPct: scopedBelow40Pct,
        marksBands: {
          needImprovement: niRounded,
          average: avRounded,
          good: gdRounded,
          excellent: exRounded,
        },
        scopedAssessed: assessed,
        scopedBelow40Count: below40Count,
        scopedAdequateCount: adequateCount,
        scopedGoodCount: goodCount,
        scopedExcellentCount: excellentCount,
        scopedAbove40Count: above40Count,
        scopedBelow40Pct,
        scopedAdequatePct,
        scopedGoodPct,
        scopedExcellentPct,
        scopedAbove40Pct,
        scopedMatchedSubjects: matchedSubjects,
      } as ScopedSchool;
    })
    .filter(Boolean) as ScopedSchool[];

  // Step 2: Live Group Averages for the exact (grade, subjects) slice
  const groupAvgAcademic = round1(avg(baseRows.map((s) => s.academicScore)));
  const groupAvgCoCurricular = round1(avg(baseRows.map((s) => s.coCurricularScore)));
  const groupAvgComposite = round1(avg(baseRows.map((s) => s.compositeScore)));
  const groupAvgBelow40Pct = round1(avg(baseRows.map((s) => s.scopedBelow40Pct)));

  // Step 3: Live Composite Rank & Quadrant on exact (grade, subjects)
  const ranked = [...baseRows].sort((a, b) => {
    if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
    if (b.academicScore !== a.academicScore) return b.academicScore - a.academicScore;
    return a.scopedBelow40Pct - b.scopedBelow40Pct;
  });
  const rankMap = new Map<string, number>();
  ranked.forEach((s, i) => rankMap.set(s.id, i + 1));

  const allScoped: ScopedSchool[] = baseRows.map((s) => {
    let quadrant: QuadrantKey;
    if (s.academicScore >= groupAvgAcademic && s.coCurricularScore >= groupAvgCoCurricular) {
      quadrant = 'Leaders';
    } else if (s.academicScore >= groupAvgAcademic && s.coCurricularScore < groupAvgCoCurricular) {
      quadrant = 'Academic Specialists';
    } else if (s.academicScore < groupAvgAcademic && s.coCurricularScore >= groupAvgCoCurricular) {
      quadrant = 'Co-Curricular Visionaries';
    } else {
      quadrant = 'Priority Intervention';
    }
    return {
      ...s,
      compositeRank: rankMap.get(s.id) ?? 1,
      quadrant,
    };
  });

  const filteredScoped =
    scope.zone === 'All' ? allScoped : allScoped.filter((s) => s.zone === scope.zone);

  const shortSubjectLabel = formatSubjectLabel(scope.grade, activeSubjects);
  const scopeLabel = `${scope.grade} · ${shortSubjectLabel}`;

  return {
    allScoped,
    filteredScoped,
    groupAvgAcademic,
    groupAvgCoCurricular,
    groupAvgComposite,
    groupAvgBelow40Pct,
    scopeLabel,
    shortSubjectLabel,
  };
}
