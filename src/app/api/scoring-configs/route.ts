import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleApiError, ok, parseSafeJson } from "@/lib/api";
import { DEFAULT_SCORING_CONFIG } from "@/lib/constants";
import { connectDB } from "@/lib/db";
import { getClientIp } from "@/lib/security";
import { scoringConfigSchema } from "@/lib/validation";
import { ScoringConfiguration } from "@/models/ScoringConfiguration";
import { recordAudit } from "@/services/audit";

export async function GET() {
  try {
    await connectDB();
    let configs = await ScoringConfiguration.find()
      .sort({ isGlobalDefault: -1, createdAt: -1 })
      .lean();

    if (configs.length === 0) {
      const def = await ScoringConfiguration.create({
        ...DEFAULT_SCORING_CONFIG,
        isGlobalDefault: true,
        description: "Official default Free Fire Battle Royale scoring table (12-10-9...).",
      });
      configs = [def.toObject()];
    }

    return ok({
      configs: configs.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        mode: c.mode,
        isGlobalDefault: c.isGlobalDefault,
        placementPoints: c.placementPoints,
        killPointValue: c.killPointValue,
        booyahBonus: c.booyahBonus,
        survivalBonus: c.survivalBonus,
        mvpBonus: c.mvpBonus,
        customBonuses: c.customBonuses,
        tieBreakers: c.tieBreakers,
        rankedPositionsCount: c.rankedPositionsCount,
        unrankedPoints: c.unrankedPoints,
        description: c.description,
        updatedAt: c.updatedAt,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireRole(["admin"]);
    const body = await parseSafeJson(request);
    const data = scoringConfigSchema.parse(body);
    const isGlobalDefault = Boolean(
      (body as { isGlobalDefault?: boolean }).isGlobalDefault
    );

    await connectDB();

    if (isGlobalDefault && data.mode === "standard") {
      await ScoringConfiguration.updateMany(
        { mode: "standard", isGlobalDefault: true },
        { $set: { isGlobalDefault: false } }
      );
    }

    const created = await ScoringConfiguration.create({
      ...data,
      isGlobalDefault: isGlobalDefault && data.mode === "standard",
      createdBy: admin._id,
      updatedBy: admin._id,
    });

    await recordAudit({
      action: "scoring_config_created",
      entityType: "scoring_config",
      entityId: created._id.toString(),
      actor: admin,
      newData: {
        name: created.name,
        mode: created.mode,
        killPointValue: created.killPointValue,
      },
      ipAddress: getClientIp(request),
    });

    return ok(
      {
        config: {
          id: created._id.toString(),
          name: created.name,
          mode: created.mode,
          isGlobalDefault: created.isGlobalDefault,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}

