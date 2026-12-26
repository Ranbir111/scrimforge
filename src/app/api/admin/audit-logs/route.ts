import { NextRequest } from "next/server";
import { requireRole } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { AuditLog } from "@/models/AuditLog";

export async function GET(request: NextRequest) {
  try {
    await requireRole(["admin"]);
    await connectDB();

    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get("entityType") || "all";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 30)));

    const filter: Record<string, unknown> = {};
    if (entityType !== "all") filter.entityType = entityType;

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    return ok({
      logs: logs.map((l) => ({
        id: l._id.toString(),
        action: l.action,
        entityType: l.entityType,
        entityId: l.entityId,
        actorName: l.actorName,
        actorRole: l.actorRole,
        reason: l.reason,
        version: l.version,
        previousData: l.previousData,
        newData: l.newData,
        ipAddress: l.ipAddress,
        createdAt: l.createdAt,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

