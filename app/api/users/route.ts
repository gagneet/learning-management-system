import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { auditCreate } from "@/lib/audit";
import { parseRequestBody } from "@/lib/api-utils";

// GET /api/users - List users (with filtering by center for non-super-admins)
export async function GET(request: NextRequest) {
  const session = await auth();
  
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  // Students and parents must not enumerate the centre's users
  if (user.role === "STUDENT" || user.role === "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const role = searchParams.get("role");

  if (role && !Object.values(Role).includes(role as Role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  try {
    const where: any = {};

    // Non-super-admins can only see users in their center
    if (user.role !== "SUPER_ADMIN") {
      where.centerId = user.centerId;
    }

    if (role) {
      where.role = role;
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true,
        center: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch users" },
      { status: 500 }
    );
  }
}

// POST /api/users - Create a new user
export async function POST(request: NextRequest) {
  const session = await auth();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { user } = session;

  // Only admins can create users
  if (!["SUPER_ADMIN", "CENTER_ADMIN"].includes(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const parsed = await parseRequestBody<Record<string, any>>(request);
    if ("error" in parsed) return parsed.error;
    const { email, name, password, role, centerId } = parsed.body;

    // Validate required fields
    if (!email || !name || !password || !role) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate role is one of the allowed values
    if (!Object.values(Role).includes(role as Role)) {
      return NextResponse.json(
        { error: `Invalid role specified. Must be one of: ${Object.values(Role).join(", ")}` },
        { status: 400 }
      );
    }

    // Center admins must have a center assignment
    if (user.role === "CENTER_ADMIN" && !user.centerId) {
      return NextResponse.json(
        { error: "Center admin must have a valid center assignment" },
        { status: 403 }
      );
    }

    // Center admins can only create users in their center
    const targetCenterId =
      user.role === "SUPER_ADMIN" && centerId ? centerId : user.centerId;

    // Validate that the target center exists
    if (targetCenterId) {
      const centerExists = await prisma.center.findUnique({
        where: { id: targetCenterId },
      });
      if (!centerExists) {
        return NextResponse.json(
          { error: "Invalid center ID specified" },
          { status: 400 }
        );
      }
    } else {
      // All users must be assigned to a center
      return NextResponse.json(
        { error: "Center ID is required" },
        { status: 400 }
      );
    }

    // Validate role escalation: only SUPER_ADMIN can create other SUPER_ADMINs
    if (role === "SUPER_ADMIN" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Only SUPER_ADMIN can create SUPER_ADMIN users" },
        { status: 403 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = await prisma.user.create({
      data: {
        email,
        name,
        password: hashedPassword,
        role,
        centerId: targetCenterId,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        center: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    await auditCreate(
      user.id,
      user.name || user.email || "Unknown",
      user.role as Role,
      "User",
      newUser.id,
      { email: newUser.email, name: newUser.name, role: newUser.role, centerId: targetCenterId },
      targetCenterId,
      request.headers.get("x-forwarded-for") || undefined
    );

    return NextResponse.json(newUser, { status: 201 });
  } catch (error) {
    console.error("Error creating user:", error);
    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    );
  }
}
