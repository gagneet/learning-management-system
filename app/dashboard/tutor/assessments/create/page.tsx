// @featuretrace:tutor-assessment-create — Record a subject assessment (template F): my course students and courses → wizard.
// Layer: frontend
// Data flow: auth() → prisma (centre students enrolled in my courses, my courses) → AssessmentWizard → POST /api/v1/assessments
// Related: components/dashboard/tutor/AssessmentWizard.tsx
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AssessmentWizard from "@/components/dashboard/tutor/AssessmentWizard";
import { FormPage } from "@/components/templates";

export default async function CreateAssessmentPage() {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (user.role !== "TEACHER" && user.role !== "CENTER_ADMIN" && user.role !== "CENTER_SUPERVISOR") {
    redirect("/dashboard");
  }

  // Fetch students enrolled in tutor's courses
  const students = await prisma.user.findMany({
    where: {
      role: "STUDENT",
      deactivatedAt: null,
      centerId: user.centerId,
      enrollments: {
        some: {
          course: {
            teacherId: user.id
          }
        }
      }
    },
    select: {
      id: true,
      name: true
    }
  });

  // Fetch courses taught by tutor
  const courses = await prisma.course.findMany({
    where: {
      teacherId: user.id
    },
    select: {
      id: true,
      title: true
    }
  });

  return (
    <FormPage eyebrow="Assessment" title="Record Subject Assessment" description="Update a student's academic progress and grade level.">
      <AssessmentWizard students={students} courses={courses} />
    </FormPage>
  );
}
