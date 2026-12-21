import { Zone } from '../types/school';

export const ZONE_COLORS: Record<Zone, string> = {
  North: '#1d4ed8',
  East: '#f97316',
  South: '#10b981',
  West: '#8b5cf6',
};

export const ZONE_SOFT_BG: Record<Zone, string> = {
  North: '#dbeafe',
  East: '#ffedd5',
  South: '#d1fae5',
  West: '#ede9fe',
};

export const QUADRANT_META = {
  Leaders: {
    label: 'Leaders',
    short: 'Leaders',
    description: 'Above Group Avg in both Academic & Co-Curricular',
    color: '#10b981',
    bg: '#ecfdf5',
    border: '#a7f3d0',
    text: '#047857',
    action: 'Flagship benchmarks — document playbooks & mentor peer schools.',
  },
  'Academic Specialists': {
    label: 'Academic Specialists',
    short: 'Acad. Specialists',
    description: 'Above Group Avg in Academics, below Avg in Co-Curricular',
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
    text: '#1d4ed8',
    action: 'Expand clubs, sports, arts & experiential learning exposure.',
  },
  'Co-Curricular Visionaries': {
    label: 'Co-Curricular Visionaries',
    short: 'Visionaries',
    description: 'Above Group Avg in Co-Curricular, below Avg in Academics',
    color: '#f59e0b',
    bg: '#fffbeb',
    border: '#fde68a',
    text: '#b45309',
    action: 'Deploy targeted remediation, applied reasoning & math labs.',
  },
  'Priority Intervention': {
    label: 'Priority Intervention',
    short: 'Priority Watch',
    description: 'Below Group Avg in both Academic & Co-Curricular',
    color: '#ef4444',
    bg: '#fef2f2',
    border: '#fecaca',
    text: '#b91c1c',
    action: 'Management turnaround plan: leadership coaching & resource infusion.',
  },
} as const;

// Mapping of India states/UTs (@svg-maps/india codes) into 4 primary Zones
export const STATE_TO_ZONE: Record<string, Zone> = {
  // North Zone
  jk: 'North',
  la: 'North',
  hp: 'North',
  pb: 'North',
  ch: 'North',
  ut: 'North',
  hr: 'North',
  dl: 'North',
  up: 'North',
  // West Zone
  rj: 'West',
  gj: 'West',
  mh: 'West',
  ga: 'West',
  mp: 'West',
  dn: 'West',
  dd: 'West',
  // East Zone
  br: 'East',
  jh: 'East',
  wb: 'East',
  or: 'East',
  ct: 'East',
  sk: 'East',
  as: 'East',
  ar: 'East',
  ml: 'East',
  nl: 'East',
  mn: 'East',
  mz: 'East',
  tr: 'East',
  // South Zone
  tg: 'South',
  ts: 'South',
  ap: 'South',
  ka: 'South',
  kl: 'South',
  tn: 'South',
  py: 'South',
  ld: 'South',
  an: 'South',
};

// aLIGN Core Competency Reference Averages aligned with Bloom's Taxonomy (Remember → Create)
export const ALIGN_CORE_BENCHMARKS = {
  grade3: [
    { key: 'remember', label: 'Remember', tier: 'LOTS', desc: 'Recall facts & basics', nationalRef: 68, modelCohort: 80, publicAvg: 63, peerPrivate: 73 },
    { key: 'understand', label: 'Understand', tier: 'LOTS', desc: 'Explain simple concepts', nationalRef: 62, modelCohort: 75, publicAvg: 57, peerPrivate: 68 },
    { key: 'apply', label: 'Apply', tier: 'HOTS', desc: 'Use in everyday tasks', nationalRef: 54, modelCohort: 69, publicAvg: 49, peerPrivate: 61 },
    { key: 'analyze', label: 'Analyze', tier: 'HOTS', desc: 'Spot simple patterns', nationalRef: 46, modelCohort: 62, publicAvg: 41, peerPrivate: 53 },
    { key: 'evaluate', label: 'Evaluate', tier: 'HOTS', desc: 'Choose best reasoning', nationalRef: 40, modelCohort: 56, publicAvg: 35, peerPrivate: 47 },
    { key: 'create', label: 'Create', tier: 'HOTS', desc: 'Form original responses', nationalRef: 34, modelCohort: 50, publicAvg: 29, peerPrivate: 42 },
  ],
  grade6: [
    { key: 'remember', label: 'Remember', tier: 'LOTS', desc: 'Recall terms & rules', nationalRef: 62, modelCohort: 75, publicAvg: 56, peerPrivate: 67 },
    { key: 'understand', label: 'Understand', tier: 'LOTS', desc: 'Interpret & summarize', nationalRef: 55, modelCohort: 69, publicAvg: 49, peerPrivate: 61 },
    { key: 'apply', label: 'Apply', tier: 'HOTS', desc: 'Solve structured problems', nationalRef: 44, modelCohort: 60, publicAvg: 38, peerPrivate: 51 },
    { key: 'analyze', label: 'Analyze', tier: 'HOTS', desc: 'Compare & deduce causes', nationalRef: 36, modelCohort: 53, publicAvg: 31, peerPrivate: 44 },
    { key: 'evaluate', label: 'Evaluate', tier: 'HOTS', desc: 'Critique evidence & claims', nationalRef: 31, modelCohort: 48, publicAvg: 26, peerPrivate: 39 },
    { key: 'create', label: 'Create', tier: 'HOTS', desc: 'Build models & solutions', nationalRef: 26, modelCohort: 43, publicAvg: 21, peerPrivate: 34 },
  ],
  grade9: [
    { key: 'remember', label: 'Remember', tier: 'LOTS', desc: 'Recall laws & formulas', nationalRef: 58, modelCohort: 72, publicAvg: 52, peerPrivate: 64 },
    { key: 'understand', label: 'Understand', tier: 'LOTS', desc: 'Clarify principles & ideas', nationalRef: 50, modelCohort: 65, publicAvg: 44, peerPrivate: 57 },
    { key: 'apply', label: 'Apply', tier: 'HOTS', desc: 'Apply to novel scenarios', nationalRef: 39, modelCohort: 57, publicAvg: 33, peerPrivate: 47 },
    { key: 'analyze', label: 'Analyze', tier: 'HOTS', desc: 'Deconstruct multi-step data', nationalRef: 32, modelCohort: 51, publicAvg: 27, peerPrivate: 41 },
    { key: 'evaluate', label: 'Evaluate', tier: 'HOTS', desc: 'Justify & validate logic', nationalRef: 28, modelCohort: 46, publicAvg: 23, peerPrivate: 36 },
    { key: 'create', label: 'Create', tier: 'HOTS', desc: 'Synthesize & design', nationalRef: 23, modelCohort: 41, publicAvg: 18, peerPrivate: 31 },
  ],
} as const;

export const SKILL_DEPTH_COLORS: Record<string, string> = {
  create: '#8b5cf6',
  evaluate: '#7c3aed',
  analyze: '#16a34a',
  apply: '#ec4899',
  understand: '#06b6d4',
  remember: '#f59e0b',
};

export const COMPARE_COLORS = ['#1d4ed8', '#f97316', '#10b981', '#ec4899'];

export const GRADE_KEYS = [
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
] as const;

export interface ClassSubjectMeta {
  name: string;
  isCommon: boolean; // Offered across all 160 schools
  coveragePct: number; // % of schools offering this subject (100 for common)
}

// Complete subject catalog per class tier with explicit Common vs Optional indicator
export const ALL_CLASS_SUBJECTS: Record<'middleSecondary' | 'senior', ClassSubjectMeta[]> = {
  middleSecondary: [
    { name: 'English', isCommon: true, coveragePct: 100 },
    { name: 'Mathematics', isCommon: true, coveragePct: 100 },
    { name: 'Science', isCommon: true, coveragePct: 100 },
    { name: 'Social Studies', isCommon: true, coveragePct: 100 },
    { name: 'Hindi', isCommon: true, coveragePct: 100 },
    { name: 'Computer Science', isCommon: false, coveragePct: 74 },
    { name: 'Sanskrit', isCommon: false, coveragePct: 58 },
    { name: 'French', isCommon: false, coveragePct: 32 },
  ],
  senior: [
    { name: 'English', isCommon: true, coveragePct: 100 },
    { name: 'Mathematics', isCommon: true, coveragePct: 100 },
    { name: 'Physics', isCommon: true, coveragePct: 100 },
    { name: 'Chemistry', isCommon: true, coveragePct: 100 },
    { name: 'Biology', isCommon: false, coveragePct: 68 },
    { name: 'Computer Science', isCommon: false, coveragePct: 72 },
    { name: 'Economics', isCommon: false, coveragePct: 64 },
    { name: 'Accountancy', isCommon: false, coveragePct: 56 },
    { name: 'Business Studies', isCommon: false, coveragePct: 56 },
    { name: 'Political Science', isCommon: false, coveragePct: 44 },
    { name: 'History', isCommon: false, coveragePct: 41 },
    { name: 'Geography', isCommon: false, coveragePct: 38 },
  ],
};

export function getAllSubjectsForGrade(grade: string): ClassSubjectMeta[] {
  if (grade === 'Class 11' || grade === 'Class 12') {
    return ALL_CLASS_SUBJECTS.senior;
  }
  return ALL_CLASS_SUBJECTS.middleSecondary;
}

export function getCommonSubjectsForGrade(grade: string): string[] {
  return getAllSubjectsForGrade(grade)
    .filter((s) => s.isCommon)
    .map((s) => s.name);
}
