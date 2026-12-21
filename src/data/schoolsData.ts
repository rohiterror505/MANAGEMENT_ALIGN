import {
  Board,
  GradeKey,
  QuadrantKey,
  School,
  SettingType,
  SubjectBandStats,
  Zone,
} from '../types/school';
import { getAllSubjectsForGrade, GRADE_KEYS } from './benchmarks';

// Deterministic PRNG (Mulberry32) so rankings, maps, and charts are 100% consistent
function createRng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function r1(v: number): number {
  return Math.round(v * 10) / 10;
}

interface StateTemplate {
  stateId: string;
  stateName: string;
  zone: Zone;
  cities: string[];
  academicBias: number;
  coCurrBias: number;
  count: number;
}

// Total = 160 schools across 4 zones (North: 42, East: 36, South: 42, West: 40)
const STATE_TEMPLATES: StateTemplate[] = [
  // NORTH (42)
  { stateId: 'dl', stateName: 'Delhi', zone: 'North', cities: ['New Delhi', 'Dwarka', 'Rohini', 'Vasant Kunj'], academicBias: 7, coCurrBias: 8, count: 10 },
  { stateId: 'hr', stateName: 'Haryana', zone: 'North', cities: ['Gurugram', 'Faridabad', 'Karnal', 'Panchkula'], academicBias: 5, coCurrBias: 5, count: 7 },
  { stateId: 'up', stateName: 'Uttar Pradesh', zone: 'North', cities: ['Noida', 'Lucknow', 'Kanpur', 'Varanasi', 'Agra', 'Prayagraj'], academicBias: -2, coCurrBias: -3, count: 11 },
  { stateId: 'pb', stateName: 'Punjab', zone: 'North', cities: ['Ludhiana', 'Amritsar', 'Jalandhar', 'Mohali'], academicBias: 2, coCurrBias: 6, count: 6 },
  { stateId: 'ut', stateName: 'Uttarakhand', zone: 'North', cities: ['Dehradun', 'Haridwar', 'Haldwani'], academicBias: 4, coCurrBias: 4, count: 4 },
  { stateId: 'hp', stateName: 'Himachal Pradesh', zone: 'North', cities: ['Shimla', 'Dharamshala'], academicBias: 5, coCurrBias: 2, count: 2 },
  { stateId: 'jk', stateName: 'Jammu & Kashmir', zone: 'North', cities: ['Jammu', 'Srinagar'], academicBias: -3, coCurrBias: -1, count: 2 },

  // WEST (40)
  { stateId: 'mh', stateName: 'Maharashtra', zone: 'West', cities: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Aurangabad'], academicBias: 6, coCurrBias: 7, count: 13 },
  { stateId: 'gj', stateName: 'Gujarat', zone: 'West', cities: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar'], academicBias: 4, coCurrBias: 3, count: 10 },
  { stateId: 'rj', stateName: 'Rajasthan', zone: 'West', cities: ['Jaipur', 'Udaipur', 'Jodhpur', 'Kota', 'Ajmer'], academicBias: 1, coCurrBias: -1, count: 9 },
  { stateId: 'mp', stateName: 'Madhya Pradesh', zone: 'West', cities: ['Indore', 'Bhopal', 'Gwalior', 'Jabalpur'], academicBias: -2, coCurrBias: -1, count: 6 },
  { stateId: 'ga', stateName: 'Goa', zone: 'West', cities: ['Panaji', 'Margao'], academicBias: 5, coCurrBias: 8, count: 2 },

  // EAST (36)
  { stateId: 'wb', stateName: 'West Bengal', zone: 'East', cities: ['Kolkata', 'Siliguri', 'Durgapur', 'Howrah'], academicBias: 4, coCurrBias: 5, count: 9 },
  { stateId: 'br', stateName: 'Bihar', zone: 'East', cities: ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur'], academicBias: -6, coCurrBias: -5, count: 7 },
  { stateId: 'or', stateName: 'Odisha', zone: 'East', cities: ['Bhubaneswar', 'Cuttack', 'Rourkela'], academicBias: 1, coCurrBias: 1, count: 6 },
  { stateId: 'jh', stateName: 'Jharkhand', zone: 'East', cities: ['Ranchi', 'Jamshedpur', 'Dhanbad'], academicBias: -2, coCurrBias: 1, count: 5 },
  { stateId: 'ct', stateName: 'Chhattisgarh', zone: 'East', cities: ['Raipur', 'Bilaspur'], academicBias: -3, coCurrBias: -3, count: 4 },
  { stateId: 'as', stateName: 'Assam', zone: 'East', cities: ['Guwahati', 'Dibrugarh'], academicBias: 0, coCurrBias: 4, count: 3 },
  { stateId: 'sk', stateName: 'Sikkim', zone: 'East', cities: ['Gangtok'], academicBias: 3, coCurrBias: 6, count: 1 },
  { stateId: 'ml', stateName: 'Meghalaya', zone: 'East', cities: ['Shillong'], academicBias: 2, coCurrBias: 7, count: 1 },

  // SOUTH (42)
  { stateId: 'ka', stateName: 'Karnataka', zone: 'South', cities: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'], academicBias: 7, coCurrBias: 6, count: 11 },
  { stateId: 'tn', stateName: 'Tamil Nadu', zone: 'South', cities: ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli'], academicBias: 6, coCurrBias: 4, count: 10 },
  { stateId: 'tg', stateName: 'Telangana', zone: 'South', cities: ['Hyderabad', 'Warangal', 'Secunderabad'], academicBias: 5, coCurrBias: 3, count: 8 },
  { stateId: 'kl', stateName: 'Kerala', zone: 'South', cities: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur'], academicBias: 9, coCurrBias: 7, count: 7 },
  { stateId: 'ap', stateName: 'Andhra Pradesh', zone: 'South', cities: ['Visakhapatnam', 'Vijayawada', 'Tirupati'], academicBias: 3, coCurrBias: 0, count: 6 },
];

const SCHOOL_BRANDS = [
  'aLIGN Global Academy',
  'aLIGN Heritage Public School',
  'aLIGN Vidya Niketan',
  'aLIGN Scholars International',
  'aLIGN Saraswati Vidyalaya',
  'aLIGN Horizon Model School',
  'aLIGN Navodaya Heights',
  'aLIGN Crestview Academy',
  'aLIGN Meridian Public School',
  'aLIGN Pinnacle Senior Secondary',
  'aLIGN Lotus Valley Campus',
  'aLIGN Takshashila Public School',
];

const HEAD_FIRST = [
  'Manvi', 'Rajesh', 'Sunita', 'Ananya', 'Vikram', 'Meenakshi', 'Arvind', 'Kavita',
  'Sanjay', 'Priya', 'Deepak', 'Shalini', 'Raghav', 'Nandini', 'Suresh', 'Rekha',
  'Harish', 'Geeta', 'Karthik', 'Aparna', 'Manoj', 'Bhavna', 'Naveen', 'Rashmi',
];

const HEAD_LAST = [
  'Sharma', 'Iyer', 'Patel', 'Nair', 'Deshmukh', 'Verma', 'Reddy', 'Chatterjee',
  'Kulkarni', 'Menon', 'Rao', 'Singh', 'Joshi', 'Sen', 'Gupta', 'Pillai',
  'Bhat', 'Banerjee', 'Mehta', 'Kapoor', 'Malhotra', 'Choudhary', 'Mishra', 'Bose',
];

function buildSchools(): School[] {
  const rng = createRng(20261220);
  const rawSchools: Omit<
    School,
    'prevAcademicScore' | 'prevCoCurricularScore' | 'compositeRank' | 'quadrant'
  >[] = [];

  let idx = 1;
  for (const tpl of STATE_TEMPLATES) {
    for (let i = 0; i < tpl.count; i++) {
      const city = tpl.cities[i % tpl.cities.length];
      const brand = SCHOOL_BRANDS[(idx + i) % SCHOOL_BRANDS.length];
      const name = `${brand}, ${city}${tpl.count > tpl.cities.length && i >= tpl.cities.length ? ' II' : ''}`;
      const code = `ALN-${tpl.stateId.toUpperCase()}-${String(idx).padStart(3, '0')}`;

      const boardRoll = rng();
      const board: Board = boardRoll < 0.62 ? 'CBSE' : boardRoll < 0.84 ? 'ICSE' : 'State';

      const settingRoll = rng();
      const setting: SettingType = settingRoll < 0.58 ? 'Urban' : settingRoll < 0.84 ? 'Semi-Urban' : 'Rural';
      const settingBonus = setting === 'Urban' ? 4 : setting === 'Semi-Urban' ? 0 : -4;
      const boardBonus = board === 'ICSE' ? 3 : board === 'CBSE' ? 1.5 : -2.5;

      const latentProfile = rng();
      let acadOffset = 0;
      let coCurrOffset = 0;
      if (latentProfile < 0.27) {
        acadOffset = 11 + rng() * 10;
        coCurrOffset = 11 + rng() * 10;
      } else if (latentProfile < 0.52) {
        acadOffset = 9 + rng() * 10;
        coCurrOffset = -11 - rng() * 9;
      } else if (latentProfile < 0.76) {
        acadOffset = -10 - rng() * 9;
        coCurrOffset = 9 + rng() * 11;
      } else {
        acadOffset = -17 - rng() * 14;
        coCurrOffset = -15 - rng() * 13;
      }

      const academicScore = r1(
        clamp(64 + tpl.academicBias + settingBonus + boardBonus + acadOffset + (rng() - 0.5) * 6, 28, 94)
      );
      const coCurricularScore = r1(
        clamp(62 + tpl.coCurrBias + settingBonus * 0.7 + coCurrOffset + (rng() - 0.5) * 8, 27, 95)
      );
      const compositeScore = r1(academicScore * 0.62 + coCurricularScore * 0.38);

      const studentsCount = Math.round(
        (setting === 'Urban' ? 950 : setting === 'Semi-Urban' ? 680 : 420) + rng() * 1250
      );
      const ptr = 21 + Math.floor(rng() * 14);
      const teachersCount = Math.max(18, Math.round(studentsCount / ptr));
      const attendancePct = r1(clamp(82 + (academicScore - 60) * 0.25 + (rng() - 0.5) * 6, 74, 97.5));

      const needImprovementPct = r1(
        clamp(28 - (academicScore - 50) * 0.48 + (rng() - 0.5) * 4, 3.5, 34)
      );
      const maleAvg = r1(clamp(academicScore - 1.8 + (rng() - 0.5) * 3.5, 36, 93));
      const femaleAvg = r1(clamp(academicScore + 1.8 + (rng() - 0.5) * 3.5, 38, 95));
      const genderGapPct = r1(femaleAvg - maleAvg);
      const yoyGrowth = r1(clamp((rng() - 0.32) * 14, -4.8, 11.4));

      const excellent = Math.round(clamp((academicScore - 42) * 0.75 + (rng() - 0.5) * 8, 6, 52));
      const ni = Math.round(clamp(needImprovementPct, 3, 35));
      const good = Math.round(clamp(32 + (academicScore - 62) * 0.2 + (rng() - 0.5) * 8, 16, 46));
      const average = Math.max(6, 100 - ni - good - excellent);

      const coCurricular = {
        sports: Math.round(clamp(coCurricularScore + (rng() - 0.5) * 14, 28, 98)),
        performingArts: Math.round(clamp(coCurricularScore + (rng() - 0.5) * 16, 26, 97)),
        stemRobotics: Math.round(clamp(coCurricularScore * 0.65 + academicScore * 0.35 + (rng() - 0.5) * 14, 22, 98)),
        debateLiterary: Math.round(clamp(coCurricularScore * 0.55 + academicScore * 0.45 + (rng() - 0.5) * 12, 25, 97)),
        leadershipCommunity: Math.round(clamp(coCurricularScore + (rng() - 0.5) * 13, 30, 96)),
        wellnessNCC: Math.round(clamp(coCurricularScore + (rng() - 0.5) * 14, 28, 96)),
      };

      const cShift = (academicScore - 60) * 0.72;
      const coreCompetency = {
        grade3: {
          remember: Math.round(clamp(70 + cShift + (rng() - 0.5) * 9, 36, 97)),
          understand: Math.round(clamp(64 + cShift + (rng() - 0.5) * 9, 32, 95)),
          apply: Math.round(clamp(56 + cShift + (rng() - 0.5) * 10, 26, 93)),
          analyze: Math.round(clamp(48 + cShift + (rng() - 0.5) * 10, 22, 90)),
          evaluate: Math.round(clamp(42 + cShift + (rng() - 0.5) * 10, 18, 86)),
          create: Math.round(clamp(36 + cShift + (rng() - 0.5) * 10, 14, 83)),
        },
        grade6: {
          remember: Math.round(clamp(64 + cShift + (rng() - 0.5) * 9, 32, 96)),
          understand: Math.round(clamp(57 + cShift + (rng() - 0.5) * 9, 28, 94)),
          apply: Math.round(clamp(47 + cShift + (rng() - 0.5) * 10, 22, 90)),
          analyze: Math.round(clamp(39 + cShift + (rng() - 0.5) * 10, 18, 86)),
          evaluate: Math.round(clamp(34 + cShift + (rng() - 0.5) * 10, 15, 83)),
          create: Math.round(clamp(29 + cShift + (rng() - 0.5) * 10, 12, 79)),
        },
        grade9: {
          remember: Math.round(clamp(61 + cShift + (rng() - 0.5) * 9, 30, 95)),
          understand: Math.round(clamp(53 + cShift + (rng() - 0.5) * 9, 26, 92)),
          apply: Math.round(clamp(42 + cShift + (rng() - 0.5) * 10, 20, 88)),
          analyze: Math.round(clamp(35 + cShift + (rng() - 0.5) * 10, 16, 85)),
          evaluate: Math.round(clamp(30 + cShift + (rng() - 0.5) * 10, 14, 81)),
          create: Math.round(clamp(25 + cShift + (rng() - 0.5) * 10, 10, 76)),
        },
        growthIndex: Math.round(clamp(58 + (coCurricularScore - 58) * 0.55 + (academicScore - 60) * 0.35 + (rng() - 0.5) * 8, 32, 97)),
        appliedRatio: Math.round(clamp(48 + (coCurricularScore - 58) * 0.5 + (academicScore - 60) * 0.35 + (rng() - 0.5) * 9, 25, 92)),
      };

      const qScale = 0.7 + rng() * 0.9;
      const depthBias = clamp((academicScore - 45) / 100, 0.08, 0.45);
      const remember = Math.round((480 - depthBias * 240) * qScale);
      const understand = Math.round((430 - depthBias * 120) * qScale);
      const apply = Math.round((165 + depthBias * 220) * qScale);
      const analyze = Math.round((150 + depthBias * 240) * qScale);
      const evaluate = Math.round((75 + depthBias * 140) * qScale);
      const create = Math.round((18 + depthBias * 95) * qScale);
      const skillDepth = { remember, understand, apply, analyze, evaluate, create };
      const totalQuestions = remember + understand + apply + analyze + evaluate + create;
      const higherOrderPct = r1(((apply + analyze + evaluate + create) / totalQuestions) * 100);

      const campusHead = `${HEAD_FIRST[(idx * 7) % HEAD_FIRST.length]} ${HEAD_LAST[(idx * 11) % HEAD_LAST.length]}`;

      // Per-class, per-subject student counts (100% coverage for common subjects; partial for electives)
      const subjectStats = {} as Record<GradeKey, Record<string, SubjectBandStats>>;
      const subjectDifficultyBias: Record<string, number> = {
        Mathematics: -4.5,
        Physics: -5.2,
        Chemistry: -2.8,
        Science: -1.4,
        Accountancy: -1.8,
        Economics: 0.5,
        'Business Studies': 1.2,
        Biology: 1.4,
        'Computer Science': 2.5,
        'Social Studies': 1.5,
        'Political Science': 1.6,
        History: 1.1,
        Geography: 1.3,
        Sanskrit: 3.4,
        French: 2.1,
        Hindi: 2.2,
        English: 3.1,
      };
      for (const grade of GRADE_KEYS) {
        const gradeIndex = GRADE_KEYS.indexOf(grade);
        const gradeStudents = Math.max(
          32,
          Math.round((studentsCount / 11.5) * (gradeIndex >= 5 ? 0.82 : 1.04) * (0.9 + rng() * 0.2))
        );
        const gradeBias = gradeIndex === 4 ? 1.8 : gradeIndex === 5 ? -2.6 : gradeIndex === 6 ? 1.2 : 0;
        const subjectsMeta = getAllSubjectsForGrade(grade);
        subjectStats[grade] = {};
        for (const meta of subjectsMeta) {
          // Common subjects exist in ALL 160 schools; optional subjects exist in ~coveragePct% of schools
          if (!meta.isCommon && rng() * 100 > meta.coveragePct) continue;
          const subj = meta.name;
          const sBias = subjectDifficultyBias[subj] ?? 0;
          const avgScore = r1(clamp(academicScore + gradeBias + sBias + (rng() - 0.5) * 8, 26, 95));
          const below40Pct = clamp(32 - (avgScore - 42) * 0.62 + (rng() - 0.5) * 6, 1.5, 48);
          const assessedHere = meta.isCommon
            ? gradeStudents
            : Math.max(18, Math.round(gradeStudents * (0.35 + rng() * 0.45)));
          const below40Count = Math.min(
            assessedHere - 1,
            Math.max(1, Math.round((assessedHere * below40Pct) / 100))
          );
          const above40Count = assessedHere - below40Count;
          const exShare = clamp((avgScore - 44) * 0.011 + (rng() - 0.5) * 0.08, 0.08, 0.62);
          const goodShare = clamp(0.38 + (rng() - 0.5) * 0.12, 0.2, 0.52);
          const band81_100Count = Math.round(above40Count * exShare);
          const band61_80Count = Math.round(above40Count * Math.min(goodShare, 1 - exShare - 0.08));
          const band41_60Count = Math.max(0, above40Count - band81_100Count - band61_80Count);
          subjectStats[grade][subj] = {
            assessed: assessedHere,
            below40Count,
            above40Count,
            band41_60Count,
            band61_80Count,
            band81_100Count,
            avgScore,
          };
        }
      }

      rawSchools.push({
        id: `school-${idx}`,
        code,
        name,
        city,
        stateName: tpl.stateName,
        stateId: tpl.stateId,
        zone: tpl.zone,
        board,
        setting,
        campusHead,
        studentsCount,
        teachersCount,
        attendancePct,
        academicScore,
        coCurricularScore,
        compositeScore,
        needImprovementPct,
        genderGapPct,
        maleAvg,
        femaleAvg,
        yoyGrowth,
        coCurricular,
        coreCompetency,
        skillDepth,
        higherOrderPct,
        totalQuestions,
        marksBands: { needImprovement: ni, average, good, excellent },
        subjectStats,
      });
      idx++;
    }
  }

  const groupAvgAcademic =
    rawSchools.reduce((sum, s) => sum + s.academicScore, 0) / rawSchools.length;
  const groupAvgCoCurr =
    rawSchools.reduce((sum, s) => sum + s.coCurricularScore, 0) / rawSchools.length;
  const compSorted = [...rawSchools].sort((a, b) => b.compositeScore - a.compositeScore);

  const compRankMap = new Map<string, number>();
  compSorted.forEach((s, i) => {
    compRankMap.set(s.id, i + 1);
  });

  const migRng = createRng(998877);
  return rawSchools.map((s) => {
    const prevAcademicScore = r1(
      clamp(s.academicScore - s.yoyGrowth * 0.72 + (migRng() - 0.5) * 3.8, 32, 95)
    );
    const prevCoCurricularScore = r1(
      clamp(s.coCurricularScore - s.yoyGrowth * 0.55 + (migRng() - 0.5) * 4.2, 30, 95)
    );

    let quadrant: QuadrantKey;
    if (s.academicScore >= groupAvgAcademic && s.coCurricularScore >= groupAvgCoCurr) {
      quadrant = 'Leaders';
    } else if (s.academicScore >= groupAvgAcademic && s.coCurricularScore < groupAvgCoCurr) {
      quadrant = 'Academic Specialists';
    } else if (s.academicScore < groupAvgAcademic && s.coCurricularScore >= groupAvgCoCurr) {
      quadrant = 'Co-Curricular Visionaries';
    } else {
      quadrant = 'Priority Intervention';
    }

    return {
      ...s,
      prevAcademicScore,
      prevCoCurricularScore,
      compositeRank: compRankMap.get(s.id) ?? 1,
      quadrant,
    };
  });
}

export const SCHOOLS: School[] = buildSchools();

export const GROUP_AVG_ACADEMIC = r1(
  SCHOOLS.reduce((sum, s) => sum + s.academicScore, 0) / SCHOOLS.length
);

export const GROUP_AVG_CO_CURRICULAR = r1(
  SCHOOLS.reduce((sum, s) => sum + s.coCurricularScore, 0) / SCHOOLS.length
);

export const SCHOOL_BY_ID: Record<string, School> = Object.fromEntries(
  SCHOOLS.map((s) => [s.id, s])
);
