export type Zone = 'North' | 'East' | 'South' | 'West';

export type Board = 'CBSE' | 'ICSE' | 'State';

export type SettingType = 'Urban' | 'Semi-Urban' | 'Rural';

export type QuadrantKey =
  | 'Leaders'
  | 'Academic Specialists'
  | 'Co-Curricular Visionaries'
  | 'Priority Intervention';

export interface CoCurricularBreakdown {
  sports: number;
  performingArts: number;
  stemRobotics: number;
  debateLiterary: number;
  leadershipCommunity: number;
  wellnessNCC: number;
}

export interface BloomStageScores {
  remember: number;
  understand: number;
  apply: number;
  analyze: number;
  evaluate: number;
  create: number;
}

export interface CoreCompetencyMetrics {
  grade3: BloomStageScores;
  grade6: BloomStageScores;
  grade9: BloomStageScores;
  growthIndex: number; // Holistic Growth Index %
  appliedRatio: number; // HOTS vs LOTS ratio %
}

export interface SkillDepthCounts {
  remember: number;
  understand: number;
  apply: number;
  analyze: number;
  evaluate: number;
  create: number;
}

export interface MarksBand {
  needImprovement: number; // 0-40%
  average: number; // 41-60%
  good: number; // 61-80%
  excellent: number; // 81-100%
}

export interface School {
  id: string;
  code: string;
  name: string;
  city: string;
  stateName: string;
  stateId: string; // matches @svg-maps/india id
  zone: Zone;
  board: Board;
  setting: SettingType;
  campusHead: string;
  studentsCount: number;
  teachersCount: number;
  attendancePct: number;
  // aLIGN Balance Matrix (2x2 average cycle coordinates)
  academicScore: number; // avg 0-100%
  coCurricularScore: number; // avg 0-100%
  prevAcademicScore: number; // previous cycle avg % (for migration arrows)
  prevCoCurricularScore: number;
  compositeScore: number;
  compositeRank: number;
  quadrant: QuadrantKey;
  needImprovementPct: number; // % students <40%
  genderGapPct: number; // femaleAvg - maleAvg
  maleAvg: number;
  femaleAvg: number;
  yoyGrowth: number;
  coCurricular: CoCurricularBreakdown;
  coreCompetency: CoreCompetencyMetrics;
  skillDepth: SkillDepthCounts;
  higherOrderPct: number; // Bloom's HOTS % (apply+analyze+evaluate+create)/total
  totalQuestions: number;
  marksBands: MarksBand;
}

export type ActiveView =
  | 'overview'
  | 'map'
  | 'matrix'
  | 'threshold'
  | 'competency'
  | 'compare';
