import { z } from "zod";
import {
  ANNOUNCEMENT_CATEGORIES,
  FREE_FIRE_MAPS,
  PARTICIPATION_STATUSES,
  SCRIM_STATUSES,
  SCORING_MODES,
  TIE_BREAKERS,
} from "./constants";

const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (v) =>
      v === "" ||
      v.startsWith("https://") ||
      v.startsWith("http://") ||
      (v.startsWith("/") && !v.startsWith("//")),
    "Must be a valid http(s) URL or relative path"
  )
  .optional()
  .default("");

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required").max(80),
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters")
      .max(24, "Username must be at most 24 characters")
      .regex(
        /^[a-zA-Z0-9_]+$/,
        "Username may only contain letters, numbers, and underscores"
      ),
    email: z.string().trim().email("Enter a valid email address").max(120),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100)
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[0-9]/, "Password must contain at least one number"),
    confirmPassword: z.string(),
    phone: z
      .string()
      .trim()
      .min(7, "Enter a valid phone number")
      .max(20)
      .regex(/^[+\d\s\-()]+$/, "Enter a valid phone number"),
    freeFireIgn: z
      .string()
      .trim()
      .min(2, "Free Fire IGN is required")
      .max(32),
    freeFireUid: z
      .string()
      .trim()
      .regex(/^\d{6,14}$/, "Free Fire UID must be 6 to 14 digits"),
    profileImage: safeUrlSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Email or username is required"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(16, "Invalid reset token"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100)
      .regex(/[A-Z]/, "Must include an uppercase letter")
      .regex(/[a-z]/, "Must include a lowercase letter")
      .regex(/[0-9]/, "Must include a number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(20)
    .regex(/^[+\d\s\-()]+$/, "Invalid phone number"),
  freeFireIgn: z.string().trim().min(2).max(32),
  bio: z.string().trim().max(300).optional().default(""),
  profileImage: safeUrlSchema,
});

export const createTeamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Team name must be at least 3 characters")
    .max(40, "Team name must be at most 40 characters"),
  tag: z
    .string()
    .trim()
    .min(2, "Team tag must be 2–6 characters")
    .max(6, "Team tag must be 2–6 characters")
    .regex(/^[a-zA-Z0-9]+$/, "Team tag must be alphanumeric"),
  description: z.string().trim().max(400).optional().default(""),
  logo: safeUrlSchema,
});

export const updateTeamSchema = createTeamSchema.partial();

export const invitePlayerSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(2, "Enter a player's username or Free Fire UID"),
  role: z.enum(["main", "substitute"]).default("main"),
  message: z.string().trim().max(240).optional().default(""),
});

export const scoringConfigSchema = z.object({
  name: z.string().trim().min(2).max(80),
  mode: z.enum(SCORING_MODES),
  placementPoints: z
    .array(
      z.object({
        rank: z.number().int().min(1).max(50),
        points: z.number().min(-50).max(500),
      })
    )
    .min(1, "At least one placement rank is required"),
  killPointValue: z.number().min(0).max(50),
  booyahBonus: z.number().min(0).max(100).default(0),
  survivalBonus: z.number().min(0).max(100).default(0),
  mvpBonus: z.number().min(0).max(100).default(0),
  customBonuses: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(50),
        points: z.number().min(0).max(100),
        type: z.enum(["bonus", "deduction"]),
      })
    )
    .default([]),
  tieBreakers: z.array(z.enum(TIE_BREAKERS)).min(1),
  rankedPositionsCount: z.number().int().min(1).max(50).default(12),
  unrankedPoints: z.number().min(-50).max(50).default(0),
  description: z.string().trim().max(300).optional().default(""),
});

const baseScrimSchema = z.object({
  name: z.string().trim().min(3, "Scrim name is required").max(100),
  description: z.string().trim().min(10, "Description is required").max(2000),
  map: z.enum(FREE_FIRE_MAPS),
  date: z.string().min(1, "Scrim date is required"),
  registrationDeadline: z.string().min(1, "Registration deadline is required"),
  matchStartTime: z.string().min(1, "Match start time is required"),
  numberOfMatches: z.number().int().min(1).max(20),
  minTeamSlots: z.number().int().min(2).max(48).default(2),
  maxTeamSlots: z.number().int().min(2).max(48),
  entryFee: z.number().min(0).max(10000).default(0),
  prizePool: z.number().min(0).max(1000000).default(0),
  rules: z.string().trim().min(5, "Rules are required").max(5000),
  status: z.enum(SCRIM_STATUSES).default("draft"),
  startMode: z.enum(["auto", "manual"]).default("auto"),
  requireApproval: z.boolean().default(true),
  scoringMode: z.enum(SCORING_MODES).default("standard"),
  scoringConfig: scoringConfigSchema.optional(),
  featured: z.boolean().default(false),
  bannerImage: safeUrlSchema,
});

export const createScrimSchema = baseScrimSchema.refine(
  (d) => d.minTeamSlots <= d.maxTeamSlots,
  {
    path: ["minTeamSlots"],
    message: "Minimum team slots cannot exceed maximum team slots.",
  }
);

export const updateScrimSchema = baseScrimSchema.partial();

export const matchRoomSchema = z.object({
  roomId: z.string().trim().min(1, "Room ID is required").max(50),
  roomPassword: z.string().trim().min(1, "Room password is required").max(50),
  scheduledDate: z.string().optional(),
  scheduledTime: z.string().trim().max(20).optional(),
  map: z.enum(FREE_FIRE_MAPS).optional(),
  roomInstructions: z.string().trim().max(1000).optional().default(""),
  roomReleaseAt: z.string().optional().nullable(),
  roomReleased: z.boolean().default(false),
});

export const matchResultEntrySchema = z.object({
  teamId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid team ID"),
  participationStatus: z.enum(PARTICIPATION_STATUSES).default("played"),
  placement: z.number().int().min(1).max(100).nullable(),
  kills: z.number().int().min(0).max(100).default(0),
  applySurvivalBonus: z.boolean().optional().default(false),
  applyMvpBonus: z.boolean().optional().default(false),
  mvpIgn: z.string().trim().max(40).optional().default(""),
  bonusPoints: z.number().min(0).max(200).optional().default(0),
  deductionPoints: z.number().min(0).max(200).optional().default(0),
  customAdjustmentNote: z.string().trim().max(200).optional().default(""),
});

export const saveMatchResultsSchema = z.object({
  action: z.enum(["draft", "publish"]),
  results: z.array(matchResultEntrySchema).min(1),
  correctionReason: z.string().trim().max(500).optional().default(""),
});

export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(140),
  content: z.string().trim().min(5).max(3000),
  category: z.enum(ANNOUNCEMENT_CATEGORIES).default("general"),
  pinned: z.boolean().default(false),
  published: z.boolean().default(true),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(2000),
});

