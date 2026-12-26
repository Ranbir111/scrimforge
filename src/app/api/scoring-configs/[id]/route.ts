import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getClientIp, isValidObjectId } from "@/lib/security";
import { scoringConfigSchema } from "@/lib/validation";
import { ScoringConfiguration } from "@/models/ScoringConfiguration";
import { recordAudit } from "@/services/audit";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireRole(["admin"]);
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid config ID.", 400);

    const body = await parseSafeJson(request);
    const data = scoringConfigSchema.parse(body);

    await connectDB();
    const config = await ScoringConfiguration.findById(id);
    if (!config) return fail("Scoring configuration not found.", 404);

    // Updating a global/preset config never alters already-saved scrim snapshots
    Object.assign(config, data, { updatedBy: admin._id });
    await config.save();

    await recordAudit({
      action: "scoring_config_updated",
      entityType: "scoring_config",
      entityId: config._id.toString(),
      actor: admin,
      newData: {
        name: config.name,
        mode: config.mode,
        killPointValue: config.killPointValue,
      },
      ipAddress: getClientIp(request),
    });

    return ok({
      config: {
        id: config._id.toString(),
        name: config.name,
        mode: config.mode,
        isGlobalDefault: config.isGlobalDefault,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireRole(["admin"]);
    const { id } = await context.params;
    if (!isValidObjectId(id)) return fail("Invalid config ID.", 400);

    await connectDB();
    const config = await ScoringConfiguration.findById(id);
    if (!config) return fail("Configuration not found.", 404);
    if (config.isGlobalDefault) {
      return fail("Cannot delete the global default standard configuration.", 400);
    }

    await ScoringConfiguration.deleteOne({ _id: config._id });
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

