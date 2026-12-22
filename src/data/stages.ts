export type StageId =
  | 'foundational'
  | 'middle'
  | 'preparatory'
  | 'secondary'
  | 'senior';

export interface CompetencyDef {
  code: string;
  title: string;
  offset: number; // relative difficulty offset vs subject mean
}

export interface StageSubjectMeta {
  id: string;
  label: string;
  color: string;
  softBg: string;
  textColor: string;
  // Maps to school.subjectStats key when grade 6-12 exists
  statsKey?: string;
  competencies: CompetencyDef[];
}

export interface LearningStage {
  id: StageId;
  label: string;
  shortLabel: string;
  grades: string[]; // e.g. ['Class 9', 'Class 10']
  gradeRange: string; // e.g. '9–10'
  subjects: StageSubjectMeta[];
}

export const SUBJECT_COLORS: Record<string, { color: string; softBg: string; textColor: string }> = {
  Language: { color: '#f97316', softBg: '#fff7ed', textColor: '#c2410c' },
  Hindi: { color: '#e11d48', softBg: '#fff1f2', textColor: '#be123c' },
  Mathematics: { color: '#f59e0b', softBg: '#fffbeb', textColor: '#b45309' },
  EVS: { color: '#0ea5e9', softBg: '#f0f9ff', textColor: '#0369a1' },
  Science: { color: '#0284c7', softBg: '#f0f9ff', textColor: '#0369a1' },
  'Social Science': { color: '#10b981', softBg: '#ecfdf5', textColor: '#047857' },
  Physics: { color: '#2563eb', softBg: '#eff6ff', textColor: '#1d4ed8' },
  Chemistry: { color: '#8b5cf6', softBg: '#f5f3ff', textColor: '#6d28d9' },
};

function makeSubj(
  id: string,
  label: string,
  statsKey: string | undefined,
  competencies: CompetencyDef[]
): StageSubjectMeta {
  const palette = SUBJECT_COLORS[label] ?? {
    color: '#114b9e',
    softBg: '#eff6ff',
    textColor: '#114b9e',
  };
  return { id, label, statsKey, ...palette, competencies };
}

export const LEARNING_STAGES: LearningStage[] = [
  {
    id: 'foundational',
    label: 'Foundational Stage',
    shortLabel: 'Foundational',
    grades: ['Class 1', 'Class 2'],
    gradeRange: '1–2',
    subjects: [
      makeSubj('language', 'Language', 'English', [
        { code: 'C-1.1', title: 'Listens attentively and identifies key words and simple stories', offset: 6 },
        { code: 'C-1.2', title: 'Recognises letters, blends sounds, and reads familiar words aloud', offset: 2 },
        { code: 'C-1.3', title: 'Reads short illustrated sentences with comprehension', offset: -2 },
        { code: 'C-2.1', title: 'Writes simple words and short phrases with correct spacing', offset: -5 },
      ]),
      makeSubj('hindi', 'Hindi', 'Hindi', [
        { code: 'C-1.1', title: 'Identifies spoken Hindi sounds and familiar vocabulary in context', offset: 5 },
        { code: 'C-1.2', title: 'Reads simple Matra-based words and short poems accurately', offset: 0 },
        { code: 'C-2.1', title: 'Writes basic sentences about familiar surroundings', offset: -4 },
      ]),
      makeSubj('math', 'Mathematics', 'Mathematics', [
        { code: 'C-1.1', title: 'Counts objects accurately up to 100 and compares quantities', offset: 5 },
        { code: 'C-1.2', title: 'Performs simple single- and two-digit addition and subtraction', offset: 1 },
        { code: 'C-2.1', title: 'Recognises basic 2D/3D shapes and repeating visual patterns', offset: 3 },
        { code: 'C-2.2', title: 'Applies numbers to everyday length, time, and money tasks', offset: -6 },
      ]),
    ],
  },
  {
    id: 'middle',
    label: 'Middle Stage',
    shortLabel: 'Middle',
    grades: ['Class 3', 'Class 4', 'Class 5'],
    gradeRange: '3–5',
    subjects: [
      makeSubj('language', 'Language', 'English', [
        { code: 'C-1.1', title: 'Identifies main ideas from stories, notices, and short passages', offset: 5 },
        { code: 'C-1.2', title: 'Uses grammar, punctuation, and vocabulary accurately in writing', offset: 0 },
        { code: 'C-2.1', title: 'Infers character motives and sequences events logically', offset: -3 },
        { code: 'C-2.2', title: 'Writes clear short paragraphs and informal messages', offset: -5 },
      ]),
      makeSubj('hindi', 'Hindi', 'Hindi', [
        { code: 'C-1.1', title: 'Reads age-appropriate passages and locates factual details', offset: 4 },
        { code: 'C-1.2', title: 'Applies synonyms, antonyms, and basic sentence grammar', offset: 0 },
        { code: 'C-2.1', title: 'Summarises short Hindi texts in own words', offset: -4 },
      ]),
      makeSubj('math', 'Mathematics', 'Mathematics', [
        { code: 'C-1.1', title: 'Reads, compares, and expands numbers up to 5 digits', offset: 4 },
        { code: 'C-1.2', title: 'Solves multiplication, division, and basic fraction problems', offset: -3 },
        { code: 'C-2.1', title: 'Interprets simple bar graphs, tables, and pictographs', offset: 1 },
        { code: 'C-2.2', title: 'Measures perimeter, area, time, and unit conversions', offset: -6 },
        { code: 'C-3.1', title: 'Identifies number patterns and explains formation rules', offset: -4 },
      ]),
      makeSubj('evs', 'EVS', 'Science', [
        { code: 'C-1.1', title: 'Classifies living and non-living things by observable traits', offset: 5 },
        { code: 'C-1.2', title: 'Explains water, food, shelter, and community interdependence', offset: 2 },
        { code: 'C-2.1', title: 'Connects daily habits with health, hygiene, and environment', offset: -1 },
        { code: 'C-2.2', title: 'Reads simple neighbourhood maps and cardinal directions', offset: -5 },
      ]),
    ],
  },
  {
    id: 'preparatory',
    label: 'Preparatory Stage',
    shortLabel: 'Preparatory',
    grades: ['Class 6', 'Class 7', 'Class 8'],
    gradeRange: '6–8',
    subjects: [
      makeSubj('language', 'Language', 'English', [
        { code: 'C-1.1', title: 'Identifies main points and summarises from careful reading of articles and reports', offset: 5 },
        { code: 'C-1.2', title: 'Infers meaning of unfamiliar words using context clues', offset: 2 },
        { code: 'C-2.1', title: 'Evaluates tone, intent, and supporting facts in passages', offset: -3 },
        { code: 'C-2.2', title: 'Produces structured descriptive and narrative writing', offset: -4 },
      ]),
      makeSubj('hindi', 'Hindi', 'Hindi', [
        { code: 'C-1.1', title: 'Interprets main theme and supporting ideas in Hindi prose', offset: 4 },
        { code: 'C-1.2', title: 'Applies correct tense, sandhi, and formal vocabulary', offset: -1 },
        { code: 'C-2.1', title: 'Composes structured letters and factual paragraphs', offset: -4 },
      ]),
      makeSubj('math', 'Mathematics', 'Mathematics', [
        { code: 'C-1.2', title: 'Explores patterns in numbers, multiples, primes, and explains rules', offset: 2 },
        { code: 'C-1.4', title: 'Operates fluently on integers, fractions, and decimals', offset: -4 },
        { code: 'C-1.5', title: 'Solves ratio, proportion, and percentage word problems', offset: -7 },
        { code: 'C-2.2', title: 'Applies properties of lines, angles, triangles, and symmetry', offset: 3 },
        { code: 'C-3.2', title: 'Formulates and solves simple linear algebraic equations', offset: -3 },
        { code: 'C-4.1', title: 'Calculates perimeter, area, and volume of composite shapes', offset: -2 },
        { code: 'C-5.1', title: 'Interprets mean, median, bar charts, and double bar graphs', offset: 1 },
      ]),
      makeSubj('science', 'Science', 'Science', [
        { code: 'C-1.1', title: 'Classifies matter by physical and chemical observable properties', offset: 2 },
        { code: 'C-1.2', title: 'Explains motion, force, friction, and simple electric circuits', offset: -4 },
        { code: 'C-2.1', title: 'Relates plant and animal organ systems to life processes', offset: 3 },
        { code: 'C-2.2', title: 'Interprets experimental observations, tables, and controls', offset: -5 },
        { code: 'C-3.1', title: 'Connects light, reflection, and sound concepts to everyday uses', offset: -2 },
        { code: 'C-3.2', title: 'Analyses ecosystems, conservation, and natural resource balance', offset: 1 },
      ]),
      makeSubj('social', 'Social Science', 'Social Studies', [
        { code: 'C-1.1', title: 'Collects and interprets primary and secondary historical sources', offset: -3 },
        { code: 'C-1.2', title: 'Reads thematic maps, latitudes, longitudes, and landforms', offset: 5 },
        { code: 'C-2.1', title: 'Explains diversity, governance, and local civic institutions', offset: 1 },
        { code: 'C-2.2', title: 'Analyses economic livelihoods and resource distribution', offset: -2 },
        { code: 'C-3.1', title: 'Links historical events to cultural and social transformations', offset: -4 },
      ]),
    ],
  },
  {
    id: 'secondary',
    label: 'Secondary Stage',
    shortLabel: 'Secondary',
    grades: ['Class 9', 'Class 10'],
    gradeRange: '9–10',
    subjects: [
      makeSubj('language', 'Language', 'English', [
        { code: 'C-1.1', title: 'Critically reads editorials, essays, and literary extracts for argument', offset: 4 },
        { code: 'C-1.2', title: 'Analyses figurative language, author stance, and bias', offset: -2 },
        { code: 'C-2.1', title: 'Writes analytical essays, formal letters, and factual reports', offset: -4 },
        { code: 'C-2.2', title: 'Demonstrates accurate editing, syntax, and cohesive discourse', offset: 1 },
      ]),
      makeSubj('hindi', 'Hindi', 'Hindi', [
        { code: 'C-1.1', title: 'Evaluates literary passages and articulates central arguments', offset: 3 },
        { code: 'C-1.2', title: 'Applies complex grammatical structures and formal register', offset: -2 },
        { code: 'C-2.1', title: 'Drafts formal communications and analytical compositions', offset: -4 },
      ]),
      makeSubj('math', 'Mathematics', 'Mathematics', [
        { code: 'C-1.1', title: 'Applies real numbers, polynomials, and quadratic equations', offset: 1 },
        { code: 'C-1.4', title: 'Models linear equations and arithmetic progressions in context', offset: -3 },
        { code: 'C-2.2', title: 'Proves geometric theorems on triangles and circles logically', offset: -7 },
        { code: 'C-3.1', title: 'Uses coordinate geometry and trigonometric ratios accurately', offset: -2 },
        { code: 'C-4.1', title: 'Computes surface areas, volumes, and probability outcomes', offset: 0 },
        { code: 'C-5.1', title: 'Interprets grouped statistical distributions and central tendency', offset: 4 },
      ]),
      makeSubj('science', 'Science', 'Science', [
        { code: 'C-1.1', title: 'Balances chemical equations and classifies reaction mechanisms', offset: 0 },
        { code: 'C-1.2', title: 'Applies Newton’s laws, gravitation, work, and energy quantitatively', offset: -6 },
        { code: 'C-2.1', title: 'Explains electricity, Ohm’s law, magnetism, and ray optics', offset: -5 },
        { code: 'C-2.2', title: 'Analyses cell biology, heredity, control, and life processes', offset: 3 },
        { code: 'C-3.1', title: 'Evaluates periodic trends, bonding, and carbon compounds', offset: -2 },
        { code: 'C-3.2', title: 'Interprets lab data, graphs, and real-world sustainability problems', offset: 2 },
      ]),
      makeSubj('social', 'Social Science', 'Social Studies', [
        { code: 'C-1.1', title: 'Interprets primary documents and historical timelines critically', offset: -2 },
        { code: 'C-1.2', title: 'Analyses physical geography, monsoon patterns, and map data', offset: 4 },
        { code: 'C-2.1', title: 'Evaluates constitutional principles, federalism, and democracy', offset: 1 },
        { code: 'C-2.2', title: 'Assesses economic sectors, money, credit, and globalisation', offset: -1 },
        { code: 'C-3.1', title: 'Connects contemporary issues with socio-economic evidence', offset: -5 },
      ]),
    ],
  },
  {
    id: 'senior',
    label: 'Senior Secondary Stage',
    shortLabel: 'Senior Secondary',
    grades: ['Class 11', 'Class 12'],
    gradeRange: '11–12',
    subjects: [
      makeSubj('language', 'Language', 'English', [
        { code: 'C-1.1', title: 'Synthesises multiple texts and critiques complex viewpoints', offset: 4 },
        { code: 'C-1.2', title: 'Analyses rhetoric, subtext, and literary techniques rigorously', offset: -1 },
        { code: 'C-2.1', title: 'Composes structured research summaries and persuasive essays', offset: -3 },
      ]),
      makeSubj('math', 'Mathematics', 'Mathematics', [
        { code: 'C-1.1', title: 'Applies functions, limits, derivatives, and differential calculus', offset: -4 },
        { code: 'C-1.2', title: 'Solves integration and differential equation applications', offset: -7 },
        { code: 'C-2.1', title: 'Uses matrices, determinants, and vector 3D geometry', offset: 2 },
        { code: 'C-3.1', title: 'Models conditional probability and linear programming problems', offset: 0 },
      ]),
      makeSubj('physics', 'Physics', 'Physics', [
        { code: 'C-1.1', title: 'Applies kinematics, rotational dynamics, and conservation laws', offset: -5 },
        { code: 'C-1.2', title: 'Solves electrostatics, current electricity, and EMI problems', offset: -3 },
        { code: 'C-2.1', title: 'Analyses wave optics, interference, and modern physics concepts', offset: 1 },
        { code: 'C-2.2', title: 'Interprets experimental graphs, uncertainties, and derivations', offset: 2 },
      ]),
      makeSubj('chemistry', 'Chemistry', 'Chemistry', [
        { code: 'C-1.1', title: 'Applies thermodynamics, equilibrium, and chemical kinetics', offset: -4 },
        { code: 'C-1.2', title: 'Explains coordination compounds and d/f-block periodic trends', offset: 2 },
        { code: 'C-2.1', title: 'Predicts organic reaction pathways and functional group tests', offset: -6 },
        { code: 'C-2.2', title: 'Solves stoichiometry, electrochemistry, and solution numericals', offset: 0 },
      ]),
    ],
  },
];

export function getStageById(id: StageId): LearningStage {
  return LEARNING_STAGES.find((s) => s.id === id) ?? LEARNING_STAGES[2]; // default Preparatory
}
