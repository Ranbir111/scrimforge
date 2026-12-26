export const USER_ROLES = ["player", "captain", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const TEAM_MEMBER_ROLES = ["captain", "main", "substitute"] as const;
export type TeamMemberRole = (typeof TEAM_MEMBER_ROLES)[number];

export const FREE_FIRE_MAPS = [
  "Bermuda",
  "Purgatory",
  "Kalahari",
  "Alpine",
  "NeXTerra",
] as const;
export type FreeFireMap = (typeof FREE_FIRE_MAPS)[number];

export const SCRIM_STATUSES = [
  "draft",
  "registration_open",
  "registration_closed",
  "upcoming",
  "ongoing",
  "completed",
  "cancelled",
] as const;
export type ScrimStatus = (typeof SCRIM_STATUSES)[number];

export const SCRIM_STATUS_LABELS: Record<ScrimStatus, string> = {
  draft: "Draft",
  registration_open: "Registration Open",
  registration_closed: "Registration Closed",
  upcoming: "Upcoming",
  ongoing: "Ongoing",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const REGISTRATION_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "cancelled",
] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export const MATCH_STATUSES = [
  "scheduled",
  "live",
  "draft_results",
  "published",
  "cancelled",
] as const;
export type MatchStatus = (typeof MATCH_STATUSES)[number];

export const PARTICIPATION_STATUSES = [
  "played",
  "absent",
  "disqualified",
] as const;
export type ParticipationStatus = (typeof PARTICIPATION_STATUSES)[number];

export const SCORING_MODES = ["standard", "custom"] as const;
export type ScoringMode = (typeof SCORING_MODES)[number];

export const TIE_BREAKERS = [
  "totalPoints",
  "booyahs",
  "kills",
  "placementPoints",
  "bestPlacement",
] as const;
export type TieBreaker = (typeof TIE_BREAKERS)[number];

export const TIE_BREAKER_LABELS: Record<TieBreaker, string> = {
  totalPoints: "Total Points",
  booyahs: "Booyahs (1st Place Wins)",
  kills: "Total Kills",
  placementPoints: "Placement Points",
  bestPlacement: "Best Single Placement",
};

export const ANNOUNCEMENT_CATEGORIES = [
  "tournament",
  "maintenance",
  "rules",
  "results",
  "general",
] as const;
export type AnnouncementCategory = (typeof ANNOUNCEMENT_CATEGORIES)[number];

export const DEFAULT_PLACEMENT_POINTS = [
  { rank: 1, points: 12 },
  { rank: 2, points: 9 },
  { rank: 3, points: 8 },
  { rank: 4, points: 7 },
  { rank: 5, points: 6 },
  { rank: 6, points: 5 },
  { rank: 7, points: 4 },
  { rank: 8, points: 3 },
  { rank: 9, points: 2 },
  { rank: 10, points: 1 },
  { rank: 11, points: 0 },
  { rank: 12, points: 0 },
];

export const DEFAULT_SCORING_CONFIG = {
  name: "Standard Free Fire BR Scoring",
  mode: "standard" as ScoringMode,
  placementPoints: DEFAULT_PLACEMENT_POINTS,
  killPointValue: 1,
  booyahBonus: 0,
  survivalBonus: 0,
  mvpBonus: 0,
  customBonuses: [] as Array<{
    label: string;
    points: number;
    type: "bonus" | "deduction";
  }>,
  tieBreakers: [
    "totalPoints",
    "booyahs",
    "kills",
    "placementPoints",
    "bestPlacement",
  ] as TieBreaker[],
  rankedPositionsCount: 12,
  unrankedPoints: 0,
};

export const MAX_MAIN_PLAYERS = 4;
export const MAX_SUBSTITUTES = 2;
export const INVITATION_EXPIRY_DAYS = 7;
export const SESSION_COOKIE_NAME = "scrimforge_session";

