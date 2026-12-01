import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { videoService } from "@/lib/video-service";
import { prisma } from "@/lib/prisma";
import { recordingBlockers } from "@/lib/tutoring/consent";
import MultiStudentSessionPage from "@/components/session/MultiStudentSessionPage";
import PageCrumb from "@/components/navigation/PageCrumb";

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
              academicProfile: true,
            },
          },
          course: {
            select: {
              id: true,
              title: true,
            },
          },
        },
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
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-lg shadow-lg text-center">
          <p className="text-xl font-semibold text-gray-800 mb-4">
            Video session not yet started
          </p>
          <p className="text-gray-600">
            Please wait for the tutor to start the video session.
          </p>
        </div>
      </div>
    );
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
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-lg shadow-lg text-center">
          <p className="text-xl font-semibold text-gray-800 mb-4">
            Unable to join video session
          </p>
          <p className="text-gray-600">
            Failed to generate video access token. Please try again.
          </p>
        </div>
      </div>
    );
  }

  // Prepare student data
  const students = sessionData.studentEnrollments.map((enrollment) => ({
    id: enrollment.student.id,
    name: enrollment.student.name || "Unknown",
    email: enrollment.student.email,
    gradeLevel: enrollment.student.academicProfile?.chronologicalAge
      ? `Grade ${Math.floor(enrollment.student.academicProfile.chronologicalAge)}`
      : "Student",
    enrollmentId: enrollment.id,
    courseTitle: enrollment.course?.title || "Unknown Course",
    currentExercise: enrollment.exerciseContent
      ? JSON.parse(enrollment.exerciseContent as string)?.title
      : undefined,
    progress: enrollment.completed ? 100 : 0,
    status: (enrollment.completed ? "COMPLETED" : (enrollment.joinedAt ? "WORKING" : "NOT_STARTED")) as "COMPLETED" | "NOT_STARTED" | "WORKING" | "WAITING_HELP" | "IDLE",
    sessionTime: Math.floor((enrollment.activeMs || 0) / 1000),
    totalTime: Math.floor((enrollment.activeMs || 0) / 1000),
  }));

  return (
    <>
      <PageCrumb href={`/dashboard/tutor/sessions/${sessionData.id}`} label={sessionData.title} />
    {missingConsent.length > 0 && (
      <p role="status" className="bg-amber-100 px-4 py-2 text-center text-sm font-medium text-amber-950">
        Recording is off for this session: no recording consent from the parent of {missingConsent.map((s) => s.name).join(", ")}.
      </p>
    )}
    <MultiStudentSessionPage
      session={{
        id: sessionData.id,
        title: sessionData.title,
        status: sessionData.status,
        startTime: sessionData.startTime,
        duration: sessionData.duration || 60,
        videoRoomUrl: sessionData.videoRoomUrl || undefined,
        videoRoomId: sessionData.videoRoomId || undefined,
        students,
      }}
      videoToken={videoToken}
      isTutor={isTutor}
      tutorName={sessionData.tutor.name || "Unknown Tutor"}
    />
    </>
  );
}
