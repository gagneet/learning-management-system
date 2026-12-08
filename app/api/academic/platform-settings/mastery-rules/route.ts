// @featuretrace:mastery-rules — The organisation's band for the pass mark and time factor (super admin only).
// Layer: router
// Data flow: Centre Settings (super admin) → GET/PUT /api/academic/platform-settings/mastery-rules → PlatformSetting "masteryRules" (global)
// Related: lib/tutoring/mastery-rules.ts, components/tutoring/MasteryRulesForm.tsx
// Table: PlatformSetting
// Tests: tests/api/mastery-rules.test.ts
import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { clientIp } from "@/lib/request-ip";
import { parseOrgInput, PLATFORM_KEY } from "@/lib/tutoring/mastery-rules";
import { orgMasteryRules } from "@/lib/tutoring/mastery-rules-db";

export async function GET(): Promise<NextResponse> {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return NextResponse.json(await orgMasteryRules());
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const parsed = parseOrgInput(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const before = await orgMasteryRules();
    const value = { passMark: { ...parsed.value.passMark }, timeFactor: { ...parsed.value.timeFactor } };
    await prisma.platformSetting.upsert({ where: { key: PLATFORM_KEY }, create: { key: PLATFORM_KEY, value }, update: { value } });
    await auditUpdate(
      session.user.id,
      session.user.name ?? "Unknown",
      session.user.role as Role,
      "PlatformSetting",
      PLATFORM_KEY,
      before,
      value,
      session.user.centerId,
      clientIp(request),
    );
    return NextResponse.json(value);
  } catch (error) {
    console.error("Error updating mastery rules:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
