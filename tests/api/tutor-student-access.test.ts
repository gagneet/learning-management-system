// @featuretrace:tutor-students — A tutor may open the profile of any student My Students lists (courses or sessions), and no other.
// Layer: test
// Data flow: tests → isTutorsStudent → prisma.user.count(tutorStudentWhere ∧ id) (centre-scoped)
// Related: lib/tutor-student-access.ts
//          app/dashboard/tutor/students/[studentId]/page.tsx
import { prisma } from "@/lib/prisma";
import { isTutorsStudent } from "@/lib/tutor-student-access";
import { tutorStudentWhere } from "@/lib/tutor-students";

vi.mock("@/lib/prisma", () => ({ prisma: { user: { count: vi.fn() } } }));
const count = prisma.user.count as unknown as ReturnType<typeof vi.fn>;

describe("isTutorsStudent", () => {
  beforeEach(() => vi.clearAllMocks());
  it("uses the My Students definition (courses or sessions, in the centre) for this one student", async () => {
    count.mockResolvedValue(1);
    expect(await isTutorsStudent("t1", "c1", "s1")).toBe(true);
    expect(count.mock.calls[0][0]).toEqual({ where: { AND: [tutorStudentWhere("t1", "c1"), { id: "s1" }] } });
  });
  it("is false for a student the tutor doesn't teach", async () => {
    count.mockResolvedValue(0);
    expect(await isTutorsStudent("t1", "c1", "s9")).toBe(false);
  });
});
