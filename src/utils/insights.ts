import { BloomStageScores, School } from '../types/school';
import { ALIGN_CORE_BENCHMARKS } from '../data/benchmarks';
import { avg, round1, ZONES } from './analytics';

export type InsightTone = 'positive' | 'warning' | 'critical' | 'info' | 'strategy';

export interface InsightItem {
  id: string;
  tone: InsightTone;
  tag: string;
  title: string;
  detail: string;
  metric?: string;
  action: string;
}

export function buildOverviewInsights(
  schools: School[],
  scopeLabel = 'Selected Scope',
  groupAvgAcademic = 65,
  groupAvgCoCurricular = 65
): InsightItem[] {
  if (!schools.length) return [];

  // 1. Zone gap
  const zoneAvgs = ZONES.map((z) => {
    const list = schools.filter((s) => s.zone === z);
    return {
      zone: z,
      count: list.length,
      composite: round1(avg(list.map((s) => s.compositeScore))),
      highRisk: list.filter((s) => s.needImprovementPct > 18).length,
    };
  }).filter((z) => z.count > 0);
  const sortedZones = [...zoneAvgs].sort((a, b) => b.composite - a.composite);
  const topZone = sortedZones[0];
  const lowZone = sortedZones[sortedZones.length - 1];
  const zoneSpread = round1(topZone.composite - lowZone.composite);

  // 2. Bloom's HOTS advantage
  const highHots = schools.filter((s) => s.higherOrderPct >= 44);
  const lowHots = schools.filter((s) => s.higherOrderPct < 36);
  const hotsLift =
    highHots.length && lowHots.length
      ? round1(avg(highHots.map((s) => s.academicScore)) - avg(lowHots.map((s) => s.academicScore)))
      : 0;

  // 3. Attendance impact
  const highAtt = schools.filter((s) => s.attendancePct >= 88);
  const lowAtt = schools.filter((s) => s.attendancePct < 82);
  const attLift =
    highAtt.length && lowAtt.length
      ? round1(avg(highAtt.map((s) => s.academicScore)) - avg(lowAtt.map((s) => s.academicScore)))
      : 0;

  // 4. Risk concentration
  const highRiskSchools = schools.filter((s) => s.needImprovementPct > 18);
  const worstRiskZone = [...zoneAvgs].sort((a, b) => b.highRisk - a.highRisk)[0];

  // 5. Near-Leader Quick Wins
  const nearLeaders = schools.filter((s) => {
    if (s.quadrant === 'Leaders') return false;
    const acadGap = Math.max(0, groupAvgAcademic - s.academicScore);
    const coGap = Math.max(0, groupAvgCoCurricular - s.coCurricularScore);
    return acadGap <= 5 && coGap <= 5;
  });

  // 6. Gender parity check
  const meanGenderGap = round1(avg(schools.map((s) => s.genderGapPct)));
  const bigGapCount = schools.filter((s) => Math.abs(s.genderGapPct) >= 5).length;

  return [
    {
      id: 'ov-zone-gap',
      tone: zoneSpread > 8 ? 'warning' : 'info',
      tag: 'Regional Equity',
      title: `${topZone.zone} Zone leads ${lowZone.zone} Zone by ${zoneSpread}% (${scopeLabel})`,
      detail: `${topZone.zone} averages ${topZone.composite}% composite across ${topZone.count} campuses versus ${lowZone.composite}% composite in ${lowZone.zone} (${lowZone.count} campuses).`,
      metric: `+${zoneSpread}%`,
      action: `Pair ${topZone.zone} flagship mentors with ${lowZone.zone} regional leads for quarterly peer reviews.`,
    },
    {
      id: 'ov-hots',
      tone: 'positive',
      tag: 'Assessment Quality',
      title: `High Bloom’s HOTS campuses outperform by +${hotsLift}%`,
      detail: `Schools with ≥44% Apply–Create items (${highHots.length}) average ${round1(avg(highHots.map((s) => s.academicScore)))}% academically vs. ${round1(avg(lowHots.map((s) => s.academicScore)))}% for <36% HOTS schools.`,
      metric: `${hotsLift >= 0 ? '+' : ''}${hotsLift}%`,
      action: 'Mandate at least 40% Apply–Create items in mid-term blueprints across lower-HOTS campuses.',
    },
    {
      id: 'ov-risk',
      tone: 'critical',
      tag: 'Intervention Priority',
      title: `${highRiskSchools.length} schools have >18% students below 40%`,
      detail: `${worstRiskZone.zone} Zone carries the highest concentration with ${worstRiskZone.highRisk} of those priority-watch campuses.`,
      metric: `${highRiskSchools.length}`,
      action: 'Launch 90-day remedial numeracy & reading sprints targeting the highest-risk clusters first.',
    },
    {
      id: 'ov-quick-wins',
      tone: 'strategy',
      tag: 'Fastest ROI',
      title: `${nearLeaders.length} campuses are within 5% of becoming Leaders`,
      detail: `These Specialist and Visionary schools already clear one network benchmark and sit just ≤5% shy on the other axis.`,
      metric: `${nearLeaders.length}`,
      action: 'Target micro-grants (clubs or focused tutoring) at near-threshold schools for rapid quadrant upgrades.',
    },
    {
      id: 'ov-attendance',
      tone: 'info',
      tag: 'Attendance Link',
      title: `High-attendance campuses (≥88%) score +${attLift}% higher`,
      detail: `${highAtt.length} campuses maintain ≥88% attendance compared to ${lowAtt.length} campuses below 82%.`,
      metric: `+${attLift}%`,
      action: 'Trigger early parent-outreach workflows whenever a campus drops below 84% monthly attendance.',
    },
    {
      id: 'ov-gender',
      tone: Math.abs(meanGenderGap) > 2 ? 'warning' : 'positive',
      tag: 'Gender Parity',
      title: `Female students lead by ${meanGenderGap >= 0 ? '+' : ''}${meanGenderGap}% on average`,
      detail: `${bigGapCount} campuses show a gender gap of 5 percentage points or more in either direction.`,
      metric: `${meanGenderGap >= 0 ? '+' : ''}${meanGenderGap}%`,
      action: 'Audit classroom engagement & subject confidence at campuses where the gap exceeds ±5%.',
    },
  ];
}

export function buildMapInsights(
  allSchools: School[],
  scopedSchools: School[],
  regionLabel: string
): InsightItem[] {
  if (!scopedSchools.length) return [];

  // Best & weakest state in selection
  const byState: Record<string, School[]> = {};
  scopedSchools.forEach((s) => {
    if (!byState[s.stateName]) byState[s.stateName] = [];
    byState[s.stateName].push(s);
  });
  const stateRows = Object.entries(byState)
    .map(([state, list]) => ({
      state,
      count: list.length,
      composite: round1(avg(list.map((s) => s.compositeScore))),
      risk: round1(avg(list.map((s) => s.needImprovementPct))),
    }))
    .sort((a, b) => b.composite - a.composite);
  const topState = stateRows[0];
  const lowState = stateRows[stateRows.length - 1];

  const leadersPct = Math.round(
    (scopedSchools.filter((s) => s.quadrant === 'Leaders').length / scopedSchools.length) * 100
  );
  const allLeadersPct = Math.round(
    (allSchools.filter((s) => s.quadrant === 'Leaders').length / allSchools.length) * 100
  );

  const acadDelta = round1(
    avg(scopedSchools.map((s) => s.academicScore)) - avg(allSchools.map((s) => s.academicScore))
  );
  const coDelta = round1(
    avg(scopedSchools.map((s) => s.coCurricularScore)) - avg(allSchools.map((s) => s.coCurricularScore))
  );
  const riskCount = scopedSchools.filter((s) => s.needImprovementPct > 18).length;
  const growingPct = Math.round(
    (scopedSchools.filter((s) => s.yoyGrowth > 0).length / scopedSchools.length) * 100
  );

  const items: InsightItem[] = [
    {
      id: 'map-state-spread',
      tone: stateRows.length > 1 && topState.composite - lowState.composite > 8 ? 'warning' : 'positive',
      tag: 'State Spotlight',
      title:
        stateRows.length > 1
          ? `${topState.state} leads ${lowState.state} by ${round1(topState.composite - lowState.composite)}%`
          : `${topState.state} averages ${topState.composite}% composite`,
      detail:
        stateRows.length > 1
          ? `Inside ${regionLabel}, ${topState.state} (${topState.count} campuses, ${topState.composite}%) outperforms ${lowState.state} (${lowState.count} campuses, ${lowState.composite}%).`
          : `${topState.state} has ${topState.count} campuses with ${topState.risk}% average students below 40%.`,
      metric: `${topState.composite}%`,
      action:
        stateRows.length > 1
          ? `Run state-level best-practice sharing from ${topState.state} leaders to ${lowState.state} clusters.`
          : 'Pin top and bottom campuses in this state to compare internal teaching patterns.',
    },
    {
      id: 'map-leaders',
      tone: leadersPct >= allLeadersPct ? 'positive' : 'warning',
      tag: 'Leader Density',
      title: `${leadersPct}% Leaders vs. ${allLeadersPct}% network average`,
      detail: `${scopedSchools.filter((s) => s.quadrant === 'Leaders').length} of ${scopedSchools.length} campuses in ${regionLabel} clear both network averages.`,
      metric: `${leadersPct - allLeadersPct >= 0 ? '+' : ''}${leadersPct - allLeadersPct}%`,
      action: leadersPct >= allLeadersPct
        ? 'Use this region as a training hub for newly onboarded schools.'
        : 'Assign dedicated academic & co-curricular coaches to lift regional balance.',
    },
    {
      id: 'map-gap',
      tone: Math.min(acadDelta, coDelta) < -2 ? 'critical' : 'info',
      tag: 'Regional Lever',
      title: acadDelta < coDelta ? `Academics trail Co-Curriculars vs. Group` : `Co-Curriculars offer the larger upside`,
      detail: `${regionLabel} sits ${acadDelta >= 0 ? '+' : ''}${acadDelta}% on Academics and ${coDelta >= 0 ? '+' : ''}${coDelta}% on Co-Curriculars relative to the 160-school mean.`,
      metric: `${Math.min(acadDelta, coDelta) >= 0 ? '+' : ''}${Math.min(acadDelta, coDelta)}%`,
      action: acadDelta < coDelta
        ? 'Focus term budget on subject labs, teacher mentoring & exam remediation.'
        : 'Expand sports, robotics, arts & debate programs to round out holistic profiles.',
    },
    {
      id: 'map-momentum',
      tone: growingPct >= 60 ? 'positive' : 'warning',
      tag: 'Growth Momentum',
      title: `${growingPct}% of campuses grew YoY (${riskCount} high-risk)`,
      detail: `${scopedSchools.filter((s) => s.yoyGrowth > 0).length} campuses improved year-over-year, while ${riskCount} still exceed 18% students below 40%.`,
      metric: `${growingPct}%`,
      action: 'Pin the fastest grower alongside a high-risk neighbor to inspect replicable habits.',
    },
  ];

  return items;
}

export function buildMatrixInsights(
  schools: School[],
  scopeLabel = 'Selected Scope',
  groupAvgAcademic = 65,
  groupAvgCoCurricular = 65
): InsightItem[] {
  if (!schools.length) return [];

  const specialists = schools.filter((s) => s.quadrant === 'Academic Specialists');
  const visionaries = schools.filter((s) => s.quadrant === 'Co-Curricular Visionaries');
  const leaders = schools.filter((s) => s.quadrant === 'Leaders');
  const priority = schools.filter((s) => s.quadrant === 'Priority Intervention');

  // Weakest co-curricular pillar across portfolio
  const pillarDefs = [
    { key: 'sports', label: 'Sports & Athletics' },
    { key: 'performingArts', label: 'Performing & Visual Arts' },
    { key: 'stemRobotics', label: 'STEM & Robotics' },
    { key: 'debateLiterary', label: 'Debate & Literary' },
    { key: 'leadershipCommunity', label: 'Leadership & Community' },
    { key: 'wellnessNCC', label: 'Cadets & Wellness' },
  ] as const;
  const pillarAvgs = pillarDefs
    .map((p) => ({
      label: p.label,
      val: round1(avg(schools.map((s) => s.coCurricular[p.key]))),
    }))
    .sort((a, b) => a.val - b.val);
  const weakestPillar = pillarAvgs[0];
  const strongestPillar = pillarAvgs[pillarAvgs.length - 1];

  // Near-leader movers
  const nearUpgrade = schools.filter((s) => {
    if (s.quadrant === 'Leaders') return false;
    return groupAvgAcademic - s.academicScore <= 4 && groupAvgCoCurricular - s.coCurricularScore <= 4;
  });

  // Quadrant climbers (improved from prev cycle)
  const improvedBoth = schools.filter(
    (s) => s.academicScore > s.prevAcademicScore && s.coCurricularScore > s.prevCoCurricularScore
  ).length;

  return [
    {
      id: 'mx-balance',
      tone: 'info',
      tag: 'Portfolio Balance',
      title: `${leaders.length} Leaders vs. ${specialists.length + visionaries.length} one-sided (${scopeLabel})`,
      detail: `${specialists.length} Academic Specialists need holistic depth; ${visionaries.length} Visionaries need academic rigor; ${priority.length} require dual turnaround.`,
      metric: `${Math.round((leaders.length / schools.length) * 100)}%`,
      action: 'Avoid one-size-fits-all plans—run separate playbooks for Specialists, Visionaries, and Priority Watch.',
    },
    {
      id: 'mx-pillars',
      tone: 'warning',
      tag: 'Activity Gap',
      title: `${weakestPillar.label} is the weakest pillar (${weakestPillar.val}%)`,
      detail: `Trails ${strongestPillar.label} (${strongestPillar.val}%) by ${round1(strongestPillar.val - weakestPillar.val)} percentage points network-wide.`,
      metric: `${weakestPillar.val}%`,
      action: `Standardize inter-zone events & shared equipment kits for ${weakestPillar.label} next semester.`,
    },
    {
      id: 'mx-upgrade',
      tone: 'strategy',
      tag: 'Near-Leader Cohort',
      title: `${nearUpgrade.length} campuses sit within 4% of Leader quadrant`,
      detail: `These campuses represent the fastest lever to expand your flagship Leader tier without major capital spend.`,
      metric: `${nearUpgrade.length}`,
      action: 'Track this cohort monthly on the Balance Matrix with YoY migration arrows enabled.',
    },
    {
      id: 'mx-climbers',
      tone: 'positive',
      tag: 'Dual Improvers',
      title: `${improvedBoth} schools improved on BOTH axes this cycle`,
      detail: `That is ${Math.round((improvedBoth / schools.length) * 100)}% of campuses gaining simultaneously in Academics and Co-Curriculars.`,
      metric: `${improvedBoth}`,
      action: 'Recognize dual-improvement heads at the annual review to reinforce balanced excellence.',
    },
  ];
}

export function buildThresholdInsights(schools: School[]): InsightItem[] {
  if (!schools.length) return [];

  const below40Acad = schools.filter((s) => s.academicScore < 40);
  const borderline = schools.filter((s) => s.academicScore >= 40 && s.academicScore < 45);
  const excellent = schools.filter((s) => s.academicScore > 80);

  // Momentum paradox: high performers declining vs low performers surging
  const slippingTop = schools.filter((s) => s.academicScore >= 70 && s.yoyGrowth < 0);
  const surgingTurnaround = schools.filter((s) => s.academicScore < 55 && s.yoyGrowth >= 4);

  const topGrower = [...schools].sort((a, b) => b.yoyGrowth - a.yoyGrowth)[0];
  const worstDropper = [...schools].sort((a, b) => a.yoyGrowth - b.yoyGrowth)[0];

  return [
    {
      id: 'th-critical',
      tone: below40Acad.length > 0 ? 'critical' : 'positive',
      tag: 'Below 40% Alert',
      title: `${below40Acad.length} campuses sit below the 40% academic origin`,
      detail:
        borderline.length > 0
          ? `An additional ${borderline.length} borderline campuses sit between 40% and 45%—just one weak term away from slipping below threshold.`
          : 'No additional campuses sit in the 40%–45% borderline zone.',
      metric: `${below40Acad.length}`,
      action: 'Deploy intensive intervention plans covering both sub-40% and borderline 40%–45% schools.',
    },
    {
      id: 'th-slipping',
      tone: slippingTop.length > 0 ? 'warning' : 'positive',
      tag: 'Complacency Risk',
      title: `${slippingTop.length} high-scoring schools (≥70%) are declining YoY`,
      detail: `High absolute scores can hide downward momentum. Early monitoring prevents flagship campuses from drifting into Adequate tier.`,
      metric: `${slippingTop.length}`,
      action: 'Review staffing turnover, syllabus pacing, and parent feedback at slipping top-tier campuses.',
    },
    {
      id: 'th-turnaround',
      tone: 'positive',
      tag: 'Turnaround Stars',
      title: `${surgingTurnaround.length} lower-base campuses grew ≥+4% YoY`,
      detail: `Fastest overall climber: ${topGrower.city} (${topGrower.zone}) at +${topGrower.yoyGrowth}%. Steepest decline: ${worstDropper.city} (${worstDropper.zone}) at ${worstDropper.yoyGrowth}%.`,
      metric: `+${topGrower.yoyGrowth}%`,
      action: `Capture the turnaround playbook from ${topGrower.city} and replicate it in ${worstDropper.city}.`,
    },
    {
      id: 'th-spread',
      tone: 'info',
      tag: 'Portfolio Excellence',
      title: `${excellent.length} schools (${Math.round((excellent.length / schools.length) * 100)}%) achieve Excellent (81–100%)`,
      detail:
        below40Acad.length === 0
          ? 'Strong top band with zero sub-40% campuses signals mature network-wide quality control.'
          : `Strong top band, though ${below40Acad.length} campuses remain below 40%—closing the bottom tail raises overall consistency.`,
      metric: `${Math.round((excellent.length / schools.length) * 100)}%`,
      action: 'Set a board target to lift borderline campuses above 50% while growing the Excellent share.',
    },
  ];
}

export function buildCompetencyInsights(
  schools: School[],
  stage: 'grade3' | 'grade6' | 'grade9'
): InsightItem[] {
  if (!schools.length) return [];

  const refs = ALIGN_CORE_BENCHMARKS[stage];
  const levelAvgs = refs.map((r) => {
    const k = r.key as keyof BloomStageScores;
    const score = round1(avg(schools.map((s) => s.coreCompetency[stage][k])));
    return { label: r.label, tier: r.tier, score, ref: r.nationalRef, delta: round1(score - r.nationalRef) };
  });

  const rem = levelAvgs.find((x) => x.label === 'Remember')?.score ?? 0;
  const und = levelAvgs.find((x) => x.label === 'Understand')?.score ?? 0;
  const app = levelAvgs.find((x) => x.label === 'Apply')?.score ?? 0;
  const cre = levelAvgs.find((x) => x.label === 'Create')?.score ?? 0;

  // Steepest drop between adjacent Bloom's levels
  let biggestDrop = { from: 'Understand', to: 'Apply', drop: round1(und - app) };
  for (let i = 0; i < levelAvgs.length - 1; i++) {
    const d = round1(levelAvgs[i].score - levelAvgs[i + 1].score);
    if (d > biggestDrop.drop) {
      biggestDrop = { from: levelAvgs[i].label, to: levelAvgs[i + 1].label, drop: d };
    }
  }

  // Best & weakest zone on HOTS
  const zoneHots = ZONES.map((z) => {
    const list = schools.filter((s) => s.zone === z);
    return {
      zone: z,
      hots: round1(
        avg(
          list.map((s) => {
            const g = s.coreCompetency[stage];
            return (g.apply + g.analyze + g.evaluate + g.create) / 4;
          })
        )
      ),
    };
  }).sort((a, b) => b.hots - a.hots);

  const urbanHots = round1(
    avg(
      schools
        .filter((s) => s.setting === 'Urban')
        .map((s) => {
          const g = s.coreCompetency[stage];
          return (g.apply + g.analyze + g.evaluate + g.create) / 4;
        })
    )
  );
  const ruralHots = round1(
    avg(
      schools
        .filter((s) => s.setting === 'Rural')
        .map((s) => {
          const g = s.coreCompetency[stage];
          return (g.apply + g.analyze + g.evaluate + g.create) / 4;
        })
    )
  );

  const stageName = stage === 'grade3' ? 'Grade 3' : stage === 'grade6' ? 'Grade 6' : 'Grade 9';
  const worstRefDelta = [...levelAvgs].sort((a, b) => a.delta - b.delta)[0];

  return [
    {
      id: 'bl-cliff',
      tone: 'warning',
      tag: 'Biggest Skill Cliff',
      title: `Largest ${stageName} drop is ${biggestDrop.from} → ${biggestDrop.to} (−${biggestDrop.drop}%)`,
      detail: `Overall ladder falls ${round1(rem - cre)} points from Remember (${rem}%) down to Create (${cre}%).`,
      metric: `−${biggestDrop.drop}%`,
      action: `Focus teacher workshops on scaffolding students from ${biggestDrop.from} directly into ${biggestDrop.to} tasks.`,
    },
    {
      id: 'bl-zone',
      tone: 'info',
      tag: 'HOTS Leader Zone',
      title: `${zoneHots[0].zone} leads HOTS (${zoneHots[0].hots}%) vs. ${zoneHots[zoneHots.length - 1].zone} (${zoneHots[zoneHots.length - 1].hots}%)`,
      detail: `Higher-order gap (Apply → Create) between strongest and trailing zone stands at ${round1(zoneHots[0].hots - zoneHots[zoneHots.length - 1].hots)} points.`,
      metric: `+${round1(zoneHots[0].hots - zoneHots[zoneHots.length - 1].hots)}%`,
      action: `Share ${zoneHots[0].zone} Zone's project-based & analytical rubrics across ${zoneHots[zoneHots.length - 1].zone} campuses.`,
    },
    {
      id: 'bl-urban-rural',
      tone: urbanHots - ruralHots > 8 ? 'critical' : 'info',
      tag: 'Location Equity',
      title: `Urban–Rural HOTS gap is ${round1(urbanHots - ruralHots)}% in ${stageName}`,
      detail: `Urban campuses average ${urbanHots}% on Apply–Create tasks compared to ${ruralHots}% in Rural campuses.`,
      metric: `${round1(urbanHots - ruralHots)}%`,
      action: 'Provide digital case-study banks & guided inquiry kits to rural campuses.',
    },
    {
      id: 'bl-benchmark',
      tone: worstRefDelta.delta >= 0 ? 'positive' : 'critical',
      tag: 'Reference Check',
      title: `Tightest margin vs. reference is on ${worstRefDelta.label} (${worstRefDelta.delta >= 0 ? '+' : ''}${worstRefDelta.delta}%)`,
      detail: `${worstRefDelta.label} sits at ${worstRefDelta.score}% against the ${worstRefDelta.ref}% internal reference baseline.`,
      metric: `${worstRefDelta.delta >= 0 ? '+' : ''}${worstRefDelta.delta}%`,
      action: `Increase practice frequency of ${worstRefDelta.label}-tagged questions in upcoming unit assessments.`,
    },
  ];
}

export function buildCompareInsights(selected: School[]): InsightItem[] {
  if (selected.length < 2) {
    return [
      {
        id: 'cmp-prompt',
        tone: 'info',
        tag: 'Ready to Compare',
        title: 'Pin 2 to 4 schools to generate head-to-head insights',
        detail: 'Use any preset button above or pin campuses from the India Map, Balance Matrix, or Threshold view.',
        action: 'Click "Zone Toppers (4)" for an instant cross-India executive comparison.',
      },
    ];
  }

  const sortedComp = [...selected].sort((a, b) => b.compositeScore - a.compositeScore);
  const leader = sortedComp[0];
  const trailer = sortedComp[sortedComp.length - 1];
  const margin = round1(leader.compositeScore - trailer.compositeScore);

  const pillars = [
    { name: 'Academic Avg', fn: (s: School) => s.academicScore },
    { name: 'Co-Curricular Avg', fn: (s: School) => s.coCurricularScore },
    { name: 'Growth Index', fn: (s: School) => s.coreCompetency.growthIndex },
    { name: 'Bloom’s HOTS', fn: (s: School) => s.higherOrderPct },
    { name: 'Attendance', fn: (s: School) => s.attendancePct },
  ];
  const gaps = pillars
    .map((p) => {
      const vals = selected.map((s) => ({ city: s.city, v: p.fn(s) })).sort((a, b) => b.v - a.v);
      return {
        name: p.name,
        winner: vals[0],
        loser: vals[vals.length - 1],
        gap: round1(vals[0].v - vals[vals.length - 1].v),
      };
    })
    .sort((a, b) => b.gap - a.gap);
  const biggestGap = gaps[0];

  const lowestRisk = [...selected].sort((a, b) => a.needImprovementPct - b.needImprovementPct)[0];
  const highestRisk = [...selected].sort((a, b) => b.needImprovementPct - a.needImprovementPct)[0];

  return [
    {
      id: 'cmp-leader',
      tone: 'positive',
      tag: 'Overall Leader',
      title: `${leader.city} leads this cohort by +${margin}% composite`,
      detail: `${leader.city} (${leader.compositeScore}%, Rank #${leader.compositeRank}) outperforms ${trailer.city} (${trailer.compositeScore}%, Rank #${trailer.compositeRank}).`,
      metric: `+${margin}%`,
      action: `Use ${leader.city}'s operational model as the anchor benchmark for this peer group.`,
    },
    {
      id: 'cmp-gap',
      tone: 'strategy',
      tag: 'Biggest Differentiator',
      title: `Largest gap is on ${biggestGap.name} (${biggestGap.gap}% spread)`,
      detail: `${biggestGap.winner.city} scores ${biggestGap.winner.v}% while ${biggestGap.loser.city} sits at ${biggestGap.loser.v}% on ${biggestGap.name}.`,
      metric: `${biggestGap.gap}%`,
      action: `Pair ${biggestGap.winner.city} directly with ${biggestGap.loser.city} for a focused ${biggestGap.name} mentoring exchange.`,
    },
    {
      id: 'cmp-risk',
      tone: highestRisk.needImprovementPct > 18 ? 'critical' : 'warning',
      tag: 'Equity Check',
      title: `<40% student risk spans ${lowestRisk.needImprovementPct}% to ${highestRisk.needImprovementPct}%`,
      detail: `${highestRisk.city} has ${round1(highestRisk.needImprovementPct - lowestRisk.needImprovementPct)}% more students below 40% than ${lowestRisk.city}.`,
      metric: `${highestRisk.needImprovementPct}%`,
      action: `Audit remedial schedules and class-section support at ${highestRisk.city} immediately.`,
    },
  ];
}
