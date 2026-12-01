import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, checkRole, RoleGroups } from "@/lib/api-middleware";
import { paginatedResponse, errorResponse } from "@/lib/api-utils";
import { getCentreIdForQuery } from "@/lib/tenancy";
import { getPaginationParams } from "@/lib/query-helpers";

export async function GET(request: Request) {
  try {
    const authResult = await requireAuth();
    if ("error" in authResult) {
      return authResult.error;
    }

    const { session } = authResult;
    const roleError = checkRole(session.user.role, RoleGroups.ADMIN);
    if (roleError) {
      return roleError;
    }

    const { searchParams } = new URL(request.url);
    if (!searchParams.has("perPage")) searchParams.set("perPage", "20");
    const { page, perPage, skip } = getPaginationParams(searchParams);
    const success = searchParams.get("success");
    const email = searchParams.get("email");
    const userId = searchParams.get("userId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const requestedCentreId = searchParams.get("centreId") || undefined;

    const centreId = getCentreIdForQuery(session, requestedCentreId);

    const where: {
      centreId: string;
      success?: boolean;
      email?: { contains: string; mode: "insensitive" };
      userId?: string;
      createdAt?: { gte?: Date; lte?: Date };
    } = {
      centreId,
    };

    if (success === "true") {
      where.success = true;
    }
    if (success === "false") {
      where.success = false;
    }
    if (email) {
      where.email = { contains: email, mode: "insensitive" };
    }
    if (userId) {
      where.userId = userId;
    }
    if (
      (startDate && Number.isNaN(Date.parse(startDate))) ||
      (endDate && Number.isNaN(Date.parse(endDate)))
    ) {
      return errorResponse("Invalid startDate/endDate", 400);
    }
    if (startDate || endDate) {
      where.createdAt = {
        ...(startDate ? { gte: new Date(startDate) } : {}),
        ...(endDate ? { lte: new Date(endDate) } : {}),
      };
    }

    const [items, total] = await Promise.all([
      prisma.adminLoginLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: perPage,
      }),
      prisma.adminLoginLog.count({ where }),
    ]);

    return paginatedResponse(items, total, page, perPage);
  } catch (error) {
    console.error("Error fetching admin login logs:", error);
    return errorResponse("Failed to fetch login logs");
  }
}
