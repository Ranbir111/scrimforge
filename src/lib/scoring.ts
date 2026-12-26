import {
  DEFAULT_SCORING_CONFIG,
  type ParticipationStatus,
  type ScoringMode,
  type TieBreaker,
} from "./constants";

export interface PlacementPointEntry {
  rank: number;
  points: number;
}

export interface CustomBonusRule {
  label: string;
  points: number;
  type: "bonus" | "deduction";
}

export interface ScoringConfigSnapshot {
  name: string;
  mode: ScoringMode;
  placementPoints: PlacementPointEntry[];
  killPointValue: number;
  booyahBonus: number;
  survivalBonus: number;
  mvpBonus: number;
  customBonuses: CustomBonusRule[];
  tieBreakers: TieBreaker[];
  rankedPositionsCount: number;
  unrankedPoints: number;
}

export interface RawTeamResultInput {
  teamId: string;
  participationStatus: ParticipationStatus;
  placement: number | null;
  kills: number;
  applySurvivalBonus?: boolean;
  applyMvpBonus?: boolean;
  mvpIgn?: string;
  bonusPoints?: number;
  deductionPoints?: number;
  customAdjustmentNote?: string;
}

export interface ComputedTeamResult {
  teamId: string;
  participationStatus: ParticipationStatus;
  placement: number | null;
  kills: number;
  placementPoints: number;
  killPoints: number;
  booyahBonus: number;
  survivalBonus: number;
  mvpBonus: number;
  bonusPoints: number;
  deductionPoints: number;
  totalPoints: number;
  isBooyah: boolean;
  mvpIgn: string;
  customAdjustmentNote: string;
}

export interface StandingEntry {
  rank: number;
  teamId: string;
  teamName: string;
  teamTag: string;
  teamLogo: string;
  teamCode: string;
  matches: number;
  booyahs: number;
  kills: number;
  placementPoints: number;
  killPoints: number;
  bonusPoints: number;
  deductionPoints: number;
  totalPoints: number;
  bestPlacement: number | null;
  placement?: number | null;
  participationStatus?: ParticipationStatus;
}

export function normalizeScoringConfig(
  input?: Partial<ScoringConfigSnapshot> | null
): ScoringConfigSnapshot {
  const base = DEFAULT_SCORING_CONFIG;
  const placementPoints = Array.isArray(input?.placementPoints)
    ? input.placementPoints
        .map((p) => ({
          rank: Math.max(1, Math.floor(Number(p.rank))),
          points: Number(p.points) || 0,
        }))
        .sort((a, b) => a.rank - b.rank)
    : base.placementPoints;

  const tieBreakers: TieBreaker[] =
    Array.isArray(input?.tieBreakers) && input.tieBreakers.length > 0
      ? input.tieBreakers
      : base.tieBreakers;

  return {
    name: input?.name?.trim() || base.name,
    mode: input?.mode === "custom" ? "custom" : "standard",
    placementPoints,
    killPointValue:
      typeof input?.killPointValue === "number" && input.killPointValue >= 0
        ? input.killPointValue
        : base.killPointValue,
    booyahBonus: Math.max(0, Number(input?.booyahBonus) || 0),
    survivalBonus: Math.max(0, Number(input?.survivalBonus) || 0),
    mvpBonus: Math.max(0, Number(input?.mvpBonus) || 0),
    customBonuses: Array.isArray(input?.customBonuses)
      ? input.customBonuses
          .filter((b) => b && b.label?.trim())
          .map((b) => ({
            label: b.label.trim(),
            points: Math.max(0, Number(b.points) || 0),
            type: b.type === "deduction" ? "deduction" : "bonus",
          }))
      : [],
    tieBreakers,
    rankedPositionsCount: Math.max(
      1,
      Math.floor(Number(input?.rankedPositionsCount) || placementPoints.length || 12)
    ),
    unrankedPoints: Number(input?.unrankedPoints) || 0,
  };
}

export function getPlacementPoints(
  placement: number | null,
  config: ScoringConfigSnapshot
): number {
  if (placement === null || placement === undefined || placement < 1) {
    return 0;
  }
  const found = config.placementPoints.find((p) => p.rank === placement);
  if (found) return found.points;
  if (placement > config.rankedPositionsCount) {
    return config.unrankedPoints;
  }
  return 0;
}

export function calculateMatchResultPoints(
  input: RawTeamResultInput,
  config: ScoringConfigSnapshot
): ComputedTeamResult {
  const safeKills = Math.max(0, Math.floor(Number(input.kills) || 0));
  const extraBonus = Math.max(0, Number(input.bonusPoints) || 0);
  const extraDeduction = Math.max(0, Number(input.deductionPoints) || 0);

  if (
    input.participationStatus === "absent" ||
    input.participationStatus === "disqualified"
  ) {
    const totalPoints =
      input.participationStatus === "disqualified" ? -extraDeduction : 0;
    return {
      teamId: input.teamId,
      participationStatus: input.participationStatus,
      placement: null,
      kills: 0,
      placementPoints: 0,
      killPoints: 0,
      booyahBonus: 0,
      survivalBonus: 0,
      mvpBonus: 0,
      bonusPoints: 0,
      deductionPoints:
        input.participationStatus === "disqualified" ? extraDeduction : 0,
      totalPoints,
      isBooyah: false,
      mvpIgn: "",
      customAdjustmentNote: input.customAdjustmentNote?.trim() || "",
    };
  }

  const placement =
    input.placement !== null && input.placement !== undefined
      ? Math.floor(Number(input.placement))
      : null;

  const isBooyah = placement === 1;
  const placementPoints = getPlacementPoints(placement, config);
  const killPoints = roundPoints(safeKills * config.killPointValue);
  const booyahBonus = isBooyah ? config.booyahBonus : 0;
  const survivalBonus = input.applySurvivalBonus ? config.survivalBonus : 0;
  const mvpBonus = input.applyMvpBonus ? config.mvpBonus : 0;

  const totalBonus = roundPoints(
    booyahBonus + survivalBonus + mvpBonus + extraBonus
  );
  const totalDeduction = roundPoints(extraDeduction);
  const totalPoints = roundPoints(
    placementPoints + killPoints + totalBonus - totalDeduction
  );

  return {
    teamId: input.teamId,
    participationStatus: "played",
    placement,
    kills: safeKills,
    placementPoints: roundPoints(placementPoints),
    killPoints,
    booyahBonus: roundPoints(booyahBonus),
    survivalBonus: roundPoints(survivalBonus),
    mvpBonus: roundPoints(mvpBonus),
    bonusPoints: totalBonus,
    deductionPoints: totalDeduction,
    totalPoints,
    isBooyah,
    mvpIgn: input.mvpIgn?.trim() || "",
    customAdjustmentNote: input.customAdjustmentNote?.trim() || "",
  };
}

function roundPoints(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function compareStandings(
  a: Omit<StandingEntry, "rank">,
  b: Omit<StandingEntry, "rank">,
  tieBreakers: TieBreaker[] = DEFAULT_SCORING_CONFIG.tieBreakers
): number {
  for (const key of tieBreakers) {
    if (key === "bestPlacement") {
      const aBest = a.bestPlacement ?? Number.MAX_SAFE_INTEGER;
      const bBest = b.bestPlacement ?? Number.MAX_SAFE_INTEGER;
      if (aBest !== bBest) return aBest - bBest;
    } else {
      const diff = (b[key] ?? 0) - (a[key] ?? 0);
      if (diff !== 0) return diff;
    }
  }
  // Ensure totalPoints always acts as primary safety tie-breaker if omitted
  if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
  if (b.booyahs !== a.booyahs) return b.booyahs - a.booyahs;
  if (b.kills !== a.kills) return b.kills - a.kills;
  return a.teamName.localeCompare(b.teamName);
}

export function sortAndRankStandings(
  rows: Array<Omit<StandingEntry, "rank">>,
  tieBreakers: TieBreaker[] = DEFAULT_SCORING_CONFIG.tieBreakers
): StandingEntry[] {
  const sorted = [...rows].sort((a, b) => compareStandings(a, b, tieBreakers));
  return sorted.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));
}

export interface ValidationIssue {
  field?: string;
  teamId?: string;
  message: string;
}

export function validateMatchResults(
  entries: RawTeamResultInput[],
  approvedTeamIds: string[],
  options: { requireAllTeams?: boolean } = {}
): { valid: boolean; errors: ValidationIssue[] } {
  const errors: ValidationIssue[] = [];
  const approvedSet = new Set(approvedTeamIds);
  const seenTeams = new Set<string>();
  const seenPlacements = new Map<number, string>();

  for (const entry of entries) {
    if (!entry.teamId) {
      errors.push({ message: "Missing teamId in result row." });
      continue;
    }
    if (!approvedSet.has(entry.teamId)) {
      errors.push({
        teamId: entry.teamId,
        message: "Only approved teams can receive match results.",
      });
    }
    if (seenTeams.has(entry.teamId)) {
      errors.push({
        teamId: entry.teamId,
        message: "Duplicate team entry detected.",
      });
    }
    seenTeams.add(entry.teamId);

    if (entry.kills < 0 || !Number.isFinite(entry.kills)) {
      errors.push({
        teamId: entry.teamId,
        field: "kills",
        message: "Kills cannot be negative.",
      });
    }

    if (
      (entry.bonusPoints !== undefined && entry.bonusPoints < 0) ||
      (entry.deductionPoints !== undefined && entry.deductionPoints < 0)
    ) {
      errors.push({
        teamId: entry.teamId,
        message: "Bonus and deduction values must be non-negative numbers.",
      });
    }

    if (entry.participationStatus === "played") {
      if (
        entry.placement === null ||
        entry.placement === undefined ||
        !Number.isInteger(entry.placement) ||
        entry.placement < 1
      ) {
        errors.push({
          teamId: entry.teamId,
          field: "placement",
          message: "Played teams must have a valid positive placement rank.",
        });
      } else {
        if (seenPlacements.has(entry.placement)) {
          errors.push({
            teamId: entry.teamId,
            field: "placement",
            message: `Duplicate placement #${entry.placement} assigned to multiple teams.`,
          });
        } else {
          seenPlacements.set(entry.placement, entry.teamId);
        }
      }
    }
  }

  if (options.requireAllTeams) {
    for (const approvedId of approvedTeamIds) {
      if (!seenTeams.has(approvedId)) {
        errors.push({
          teamId: approvedId,
          message:
            "All approved teams must have a result or be marked Absent/Disqualified before publishing.",
        });
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export interface TeamSummaryMeta {
  teamId: string;
  teamName: string;
  teamTag: string;
  teamLogo: string;
  teamCode: string;
}

export function buildMatchStandings(
  results: ComputedTeamResult[],
  teamMetaMap: Map<string, TeamSummaryMeta>,
  tieBreakers: TieBreaker[]
): StandingEntry[] {
  const rows: Array<Omit<StandingEntry, "rank">> = results.map((r) => {
    const meta = teamMetaMap.get(r.teamId) ?? {
      teamId: r.teamId,
      teamName: "Unknown Team",
      teamTag: "???",
      teamLogo: "",
      teamCode: "",
    };
    return {
      teamId: meta.teamId,
      teamName: meta.teamName,
      teamTag: meta.teamTag,
      teamLogo: meta.teamLogo,
      teamCode: meta.teamCode,
      matches: r.participationStatus === "played" ? 1 : 0,
      booyahs: r.isBooyah ? 1 : 0,
      kills: r.kills,
      placementPoints: r.placementPoints,
      killPoints: r.killPoints,
      bonusPoints: r.bonusPoints,
      deductionPoints: r.deductionPoints,
      totalPoints: r.totalPoints,
      bestPlacement: r.participationStatus === "played" ? r.placement : null,
      placement: r.placement,
      participationStatus: r.participationStatus,
    };
  });
  return sortAndRankStandings(rows, tieBreakers);
}

export function aggregateOverallStandings(
  results: Array<{
    teamId: string;
    participationStatus: ParticipationStatus;
    placement: number | null;
    kills: number;
    placementPoints: number;
    killPoints: number;
    bonusPoints: number;
    deductionPoints: number;
    totalPoints: number;
    isBooyah: boolean;
  }>,
  teamMetaMap: Map<string, TeamSummaryMeta>,
  tieBreakers: TieBreaker[]
): StandingEntry[] {
  const buckets = new Map<string, Omit<StandingEntry, "rank">>();

  // Initialize every approved team that has at least one result
  for (const r of results) {
    const meta = teamMetaMap.get(r.teamId) ?? {
      teamId: r.teamId,
      teamName: "Unknown Team",
      teamTag: "???",
      teamLogo: "",
      teamCode: "",
    };
    const existing = buckets.get(r.teamId) ?? {
      teamId: meta.teamId,
      teamName: meta.teamName,
      teamTag: meta.teamTag,
      teamLogo: meta.teamLogo,
      teamCode: meta.teamCode,
      matches: 0,
      booyahs: 0,
      kills: 0,
      placementPoints: 0,
      killPoints: 0,
      bonusPoints: 0,
      deductionPoints: 0,
      totalPoints: 0,
      bestPlacement: null,
    };

    if (r.participationStatus === "played") {
      existing.matches += 1;
      if (r.placement !== null) {
        existing.bestPlacement =
          existing.bestPlacement === null
            ? r.placement
            : Math.min(existing.bestPlacement, r.placement);
      }
    }
    if (r.isBooyah) existing.booyahs += 1;
    existing.kills += r.kills;
    existing.placementPoints = roundPoints(
      existing.placementPoints + r.placementPoints
    );
    existing.killPoints = roundPoints(existing.killPoints + r.killPoints);
    existing.bonusPoints = roundPoints(existing.bonusPoints + r.bonusPoints);
    existing.deductionPoints = roundPoints(
      existing.deductionPoints + r.deductionPoints
    );
    existing.totalPoints = roundPoints(existing.totalPoints + r.totalPoints);

    buckets.set(r.teamId, existing);
  }

  return sortAndRankStandings(Array.from(buckets.values()), tieBreakers);
}

