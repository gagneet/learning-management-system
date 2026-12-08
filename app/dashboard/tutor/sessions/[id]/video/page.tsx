// @featuretrace:tutor-video-tiles — Video session (template E): Daily room for the tutor and enrolled students; the tutor also
//                                   gets compact console tiles beside the video grid.
// Layer: frontend
// Data flow: auth() → Session (+ enrolments, plans, open help) → recordingBlockers → Daily room/token → compactTiles → MultiStudentSessionPage
// Related: components/session/MultiStudentSessionPage.tsx
//          lib/tutoring/video-tiles.ts
//          lib/video-service.ts
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { videoService } from "@/lib/video-service";
import { prisma } from "@/lib/prisma";
import { recordingBlockers } from "@/lib/tutoring/consent";
import MultiStudentSessionPage from "@/components/session/MultiStudentSessionPage";
import PageCrumb from "@/components/navigation/PageCrumb";
import { Banner } from "@/components/ui/Banner";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { OPEN_HELP_STATUSES } from "@/lib/help-requests";
import { compactTiles } from "@/lib/tutoring/video-tiles";

function Notice({ title, children }: { title: string; children: string }) {
  return (
    <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="max-w-md rounded-card border border-line bg-white px-8 py-8 text-center dark:border-gray-700 dark:bg-gray-800">
        <h1 className="text-xl font-semibold text-ink dark:text-white">{title}</h1>
        <p className="mt-2 text-sm text-ink-2 dark:text-gray-300">{children}</p>
      </div>
    </main>
  );
}

// One open VideoParticipant row per user; Daily.co webhooks/clients close it on leave.
async function trackParticipantJoin(sessionId: string, userId: string) {
  const active = await prisma.videoParticipant.findFirst({
    where: { sessionId, userId, leftAt: null },
    select: { id: true },
  });
  if (!active) {
    await prisma.videoParticipant.create({
      data: { sessionId, userId, participantId: `${userId}-${Date.now()}`, joinedAt: new Date() },
    });
  }
}

interface VideoSessionPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function VideoSessionPage({ params }: VideoSessionPageProps) {
  const session = await auth();
  const { id } = await params;

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  // Fetch session with all related data
  const sessionData = await prisma.session.findUnique({
    where: { id },
    include: {
      studentEnrollments: {
        include: {
          student: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          planItems: {
            select: { order: true, kind: true, title: true, status: true, startMinute: true, plannedMinutes: true, startedAt: true },
            orderBy: { order: "asc" },
          },
          helpRequests: {
            where: { status: { in: [...OPEN_HELP_STATUSES] } },
            select: { priority: true, createdAt: true },
            orderBy: { createdAt: "asc" },
            take: 1,
          },
        },
        orderBy: { student: { name: "asc" } },
      },
      tutor: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!sessionData) {
    notFound();
  }

  // Check authorization
  const isTutor = sessionData.tutorId === user.id;
  const isEnrolledStudent = sessionData.studentEnrollments.some(
    (enrollment) => enrollment.studentId === user.id
  );
  const isSuperAdmin = user.role === "SUPER_ADMIN";

  if (!isTutor && !isEnrolledStudent && !isSuperAdmin) {
    redirect("/dashboard");
  }

  // TC-9: recording only with every enrolled student's guardian consent.
  const missingConsent = isTutor ? await recordingBlockers(prisma, sessionData.studentEnrollments) : [];
  const canRecord = isTutor && missingConsent.length === 0;

  // Tutors auto-create the Daily.co room on first visit (in-process, no HTTP hop).
  if (!sessionData.videoRoomUrl && isTutor) {
    try {
      const room = await videoService.createRoom({
        sessionId: sessionData.id,
        maxParticipants: 10,
        enableRecording: canRecord,
        enableTranscription: true,
        expiresAt: sessionData.endTime || undefined,
      });
      await prisma.session.update({
        where: { id: sessionData.id },
        data: { videoRoomId: room.name, videoRoomUrl: room.url, videoProvider: "DAILY" },
      });
      sessionData.videoRoomId = room.name;
      sessionData.videoRoomUrl = room.url;
    } catch (error) {
      console.error("Failed to create video room:", error);
    }
  }

  // If video room doesn't exist and user is not tutor, show waiting message
  if (!sessionData.videoRoomUrl) {
    return <Notice title="Video session not yet started">Please wait for the tutor to start the video session.</Notice>;
  }

  let videoToken: string;
  try {
    videoToken = await videoService.generateToken({
      sessionId: sessionData.id,
      userId: user.id,
      userName: user.name || "Unknown User",
      isTutor,
      enableRecording: canRecord,
      expiresIn: 7200,
    });
    await trackParticipantJoin(sessionData.id, user.id);
  } catch (error) {
    console.error("Failed to generate video token:", error);
    return <Notice title="Unable to join video session">Failed to generate the video access token. Please try again.</Notice>;
  }

  const students = sessionData.studentEnrollments.map((enrollment) => ({
    id: enrollment.student.id,
    name: enrollment.student.name || "Unknown",
    enrollmentId: enrollment.id,
  }));

  const timeZone = await centreTimezone(sessionData.centreId);
  const now = new Date();
  const minutes = sessionData.duration || (sessionData.endTime ? Math.round((sessionData.endTime.getTime() - sessionData.startTime.getTime()) / 60_000) : null);
  const when = `${sessionData.startTime.toLocaleString("en-AU", { timeZone, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}${minutes ? ` · ${minutes} min` : ""}`;

  // Tutor only: a snapshot of the console's need states (hybrid: an open video join = online).
  const tiles = isTutor
    ? compactTiles(
        sessionData.studentEnrollments.map((e) => ({
          id: e.id,
          student: e.student,
          lastActiveAt: e.lastActiveAt,
          planItems: e.planItems,
          help: e.helpRequests[0] ?? null,
        })),
        {
          sessionStart: sessionData.startTime,
          mode: sessionData.sessionMode,
          inVideoCall: new Set(
            sessionData.sessionMode === "HYBRID"
              ? (await prisma.videoParticipant.findMany({ where: { sessionId: sessionData.id, leftAt: null }, select: { userId: true } })).map((v) => v.userId)
              : [],
          ),
        },
        now,
      )
    : undefined;

  return (
    <>
      {/* Students share this page: their way back is their own session page, not the tutor's. */}
      <PageCrumb href={isTutor || isSuperAdmin ? `/dashboard/tutor/sessions/${sessionData.id}` : `/dashboard/student/session/${sessionData.id}`} label={sessionData.title} />
      {missingConsent.length > 0 && (
        <Banner tone="warning" className="mx-4 mt-3 sm:mx-7">
          Recording is off for this session: no recording consent from the parent of {missingConsent.map((s) => s.name).join(", ")}.
        </Banner>
      )}
      <MultiStudentSessionPage
        session={{
          id: sessionData.id,
          title: sessionData.title,
          status: sessionData.status,
          when,
          videoRoomUrl: sessionData.videoRoomUrl || undefined,
          students,
        }}
        videoToken={videoToken}
        isTutor={isTutor}
        tutorName={sessionData.tutor.name || "Unknown Tutor"}
        tiles={tiles}
        tilesAsOf={now.toLocaleTimeString("en-AU", { timeZone, hour: "numeric", minute: "2-digit" })}
      />
    </>
  );
}
