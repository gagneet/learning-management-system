import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { studentMayWriteFreeText } from "@/lib/profile-rules";
import { centreTimezone, isOneOf, parseDate } from "@/lib/academic/route-helpers";
import { AgeTier, ThemePreference } from "@prisma/client";

const MAX_NAME = 100;
const MAX_BIO = 1000;
const SAFE_AVATAR = /^(https?:\/\/[^\s]+|\/[^/\s][^\s]*)$/i;

export async function GET() {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        bio: true,
        avatar: true,
        dateOfBirth: true,
        languagePreference: true,
        themePreference: true,
        ageTier: true,
        role: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error("Error fetching user:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { name, bio, avatar, dateOfBirth, languagePreference, themePreference, ageTier } = body;

    // AUD-security-9 (C-L8): each field typed, bounded and (for enums) one of its values, so bad input is a 400, not a 500.
    const invalid =
      (name !== undefined && (typeof name !== "string" || !name.trim() || name.trim().length > MAX_NAME)) ||
      (bio !== undefined && bio !== null && (typeof bio !== "string" || bio.length > MAX_BIO)) ||
      (languagePreference !== undefined && (typeof languagePreference !== "string" || !/^[a-zA-Z-]{2,10}$/.test(languagePreference))) ||
      (themePreference !== undefined && !isOneOf(ThemePreference, themePreference)) ||
      (ageTier !== undefined && !isOneOf(AgeTier, ageTier)) ||
      (dateOfBirth !== undefined && dateOfBirth !== null && dateOfBirth !== "" && !parseDate(dateOfBirth));
    if (invalid) {
      return NextResponse.json({ error: `Check your details: a name up to ${MAX_NAME} characters, About me up to ${MAX_BIO}, a valid date` }, { status: 400 });
    }

    // A student's date of birth sets their age band (shell, free-text rules): staff change it, not the student.
    // Same for the stored age tier (review on #91): staff set it, never the student.
    if (session.user.role === "STUDENT" && ageTier !== undefined) {
      return NextResponse.json({ error: "Ask your centre to change your age group" }, { status: 403 });
    }
    if (session.user.role === "STUDENT" && dateOfBirth !== undefined) {
      return NextResponse.json({ error: "Ask your centre to change your date of birth" }, { status: 403 });
    }
    // Students under 15 write no free text (their name, an About me) (lib/profile-rules.ts); clearing the bio is always fine.
    if (session.user.role === "STUDENT" && ((typeof bio === "string" && bio.trim()) || name !== undefined)) {
      const me = await prisma.user.findUnique({ where: { id: session.user.id }, select: { dateOfBirth: true } });
      if (!studentMayWriteFreeText("STUDENT", me?.dateOfBirth ?? null, new Date(), await centreTimezone(session.user.centerId))) {
        return NextResponse.json({ error: "Students under 15 ask their centre to change their name or About me" }, { status: 403 });
      }
    }

    const updateData: {
      name?: string;
      bio?: string | null;
      avatar?: string | null;
      dateOfBirth?: Date | null;
      languagePreference?: string;
      themePreference?: "LIGHT" | "GRAY" | "DARK";
      ageTier?: "TIER1" | "TIER2" | "TIER3";
    } = {};

    if (name !== undefined) updateData.name = name.trim();
    if (bio !== undefined) updateData.bio = bio || null;
    if (avatar !== undefined) {
      // Free-text URL rendered as <img src>: only web URLs or a path on this site.
      if (avatar && (typeof avatar !== "string" || !SAFE_AVATAR.test(avatar))) {
        return NextResponse.json({ error: "Avatar must be an http(s) URL or a site path" }, { status: 400 });
      }
      updateData.avatar = avatar || null;
    }
    if (dateOfBirth !== undefined) {
      updateData.dateOfBirth = dateOfBirth ? parseDate(dateOfBirth) : null;
    }
    if (languagePreference !== undefined) updateData.languagePreference = languagePreference;
    if (themePreference !== undefined) updateData.themePreference = themePreference;
    if (ageTier !== undefined) updateData.ageTier = ageTier;

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        bio: true,
        avatar: true,
        dateOfBirth: true,
        languagePreference: true,
        themePreference: true,
        ageTier: true,
        role: true,
      },
    });

    return NextResponse.json({ user, message: "Settings updated successfully" });
  } catch (error) {
    console.error("Error updating user:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
