import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { videoService } from "@/lib/video-service";
import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/sessions/[id]/video/recording
 * Start recording a session
 * 
 * Authorization: TEACHER (tutor of session only)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const { id: sessionId } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch the session
    const sessionData = await prisma.session.findUnique({
      where: { id: sessionId },
    });

    if (!sessionData) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    // Check if user is the tutor
    if (sessionData.tutorId !== session.user.id && session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Only the tutor can start recording" },
        { status: 403 }
      );
    }

    // Check if video room exists
    if (!sessionData.videoRoomId) {
      return NextResponse.json(
        { error: "No video room exists for this session" },
        { status: 404 }
      );
    }

    // Check if recording already started
    if (sessionData.recordingStartedAt) {
      return NextResponse.json(
        { error: "Recording already started" },
        { status: 409 }
      );
    }

    // Start recording (Daily returns only { status }; the real recording id
    // arrives later, so store a unique placeholder until it is reconciled).
    await videoService.startRecording(sessionData.id);

    const startedAt = new Date();
    const recordingId = `pending-${sessionData.id}-${startedAt.getTime()}`;

    await prisma.$transaction([
      prisma.session.update({
        where: { id: sessionId },
        data: { recordingStartedAt: startedAt },
      }),
      prisma.videoRecording.create({
        data: {
          sessionId: sessionData.id,
          recordingId,
          startedAt,
          status: "PROCESSING",
          centreId: sessionData.centreId,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      recordingId,
      startedAt: startedAt.toISOString(),
    });
  } catch (error) {
    console.error("Error starting recording:", error);
    return NextResponse.json(
      { error: "Failed to start recording" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/sessions/[id]/video/recording
 * Stop recording a session
 * 
 * Authorization: TEACHER (tutor of session only)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const { id: sessionId } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch the session
    const sessionData = await prisma.session.findUnique({
      where: { id: sessionId },
    });

    if (!sessionData) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    // Check if user is the tutor
    if (sessionData.tutorId !== session.user.id && session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "Only the tutor can stop recording" },
        { status: 403 }
      );
    }

    // Check if recording is active
    if (!sessionData.recordingStartedAt) {
      return NextResponse.json(
        { error: "No active recording" },
        { status: 404 }
      );
    }

    // Stop recording
    await videoService.stopRecording(sessionData.id);

    const endedAt = new Date();
    const durationMs = endedAt.getTime() - sessionData.recordingStartedAt.getTime();

    // Close the open VideoRecording row for this session
    const videoRecording = await prisma.videoRecording.findFirst({
      where: { sessionId: sessionData.id, endedAt: null },
      orderBy: { startedAt: "desc" },
    });

    await prisma.$transaction([
      prisma.session.update({
        where: { id: sessionId },
        data: { recordingStartedAt: null },
      }),
      ...(videoRecording
        ? [
            prisma.videoRecording.update({
              where: { id: videoRecording.id },
              data: { endedAt, durationMs, status: "PROCESSING" },
            }),
          ]
        : []),
    ]);

    return NextResponse.json({
      success: true,
      recordingId: videoRecording?.recordingId ?? null,
      endedAt: endedAt.toISOString(),
      duration: durationMs,
    });
  } catch (error) {
    console.error("Error stopping recording:", error);
    return NextResponse.json(
      { error: "Failed to stop recording" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/sessions/[id]/video/recording
 * Get recordings for a session
 * 
 * Authorization: TEACHER (tutor of session) or CENTER_ADMIN
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const { id: sessionId } = await params;

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch the session
    const sessionData = await prisma.session.findUnique({
      where: { id: sessionId },
    });

    if (!sessionData) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    // Check authorization
    const isTutor = sessionData.tutorId === session.user.id;
    const isAdmin =
      session.user.role === "SUPER_ADMIN" ||
      (["CENTER_ADMIN", "CENTER_SUPERVISOR"].includes(session.user.role) &&
        sessionData.centreId === session.user.centerId);

    if (!isTutor && !isAdmin) {
      return NextResponse.json(
        { error: "You are not authorized to view recordings" },
        { status: 403 }
      );
    }

    // Get recordings from database
    const recordings = await prisma.videoRecording.findMany({
      where: { sessionId: sessionData.id },
      orderBy: { startedAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      recordings: recordings.map((rec) => ({
        id: rec.id,
        recordingId: rec.recordingId,
        startedAt: rec.startedAt,
        endedAt: rec.endedAt,
        durationMs: rec.durationMs,
        status: rec.status,
        downloadUrl: rec.downloadUrl,
        streamUrl: rec.streamUrl,
        transcriptionUrl: rec.transcriptionUrl,
      })),
    });
  } catch (error) {
    console.error("Error fetching recordings:", error);
    return NextResponse.json(
      { error: "Failed to fetch recordings" },
      { status: 500 }
    );
  }
}
