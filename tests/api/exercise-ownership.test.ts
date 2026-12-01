// @featuretrace:exercise-ownership — Who may use an exercise: course add-on centre, centre level lesson, or platform curriculum.
// Layer: test
// Data flow: tests → lib/exercises.ts canUseExercise/exerciseOwnerCentre (centre-scoped)
// Related: lib/exercises.ts
//          app/api/v1/exercises/[id]/route.ts
import { canUseExercise, exerciseLessonTitle, exerciseLinkError, exerciseOwnerCentre, type ExerciseOwner } from "@/lib/exercises";

const courseExercise: ExerciseOwner = {
  lesson: { title: "Loops", module: { course: { centerId: "c1" } }, unit: null },
  ageLesson: null,
};
const unitExercise: ExerciseOwner = {
  lesson: { title: "Algebra", module: null, unit: { course: { centerId: "c2" } } },
  ageLesson: null,
};
const platformLevel: ExerciseOwner = { lesson: null, ageLesson: { title: "Fractions of a set", centreId: null } };
const centreLevel: ExerciseOwner = { lesson: null, ageLesson: { title: "Our fractions", centreId: "c1" } };
const orphan: ExerciseOwner = { lesson: null, ageLesson: null };

const tutor = { role: "TEACHER", centerId: "c1" };
const otherCentre = { role: "STUDENT", centerId: "c9" };
const superAdmin = { role: "SUPER_ADMIN", centerId: null };

describe("exerciseOwnerCentre", () => {
  it("resolves the centre from a course lesson (module or unit), a level lesson, or the platform", () => {
    expect(exerciseOwnerCentre(courseExercise)).toBe("c1");
    expect(exerciseOwnerCentre(unitExercise)).toBe("c2");
    expect(exerciseOwnerCentre(centreLevel)).toBe("c1");
    expect(exerciseOwnerCentre(platformLevel)).toBe("PLATFORM");
    expect(exerciseOwnerCentre(orphan)).toBeNull();
  });
});

describe("canUseExercise", () => {
  it("lets every centre use platform curriculum exercises", () => {
    expect(canUseExercise(tutor, platformLevel)).toBe(true);
    expect(canUseExercise(otherCentre, platformLevel)).toBe(true);
  });

  it("limits centre-owned exercises to that centre", () => {
    expect(canUseExercise(tutor, courseExercise)).toBe(true);
    expect(canUseExercise(tutor, centreLevel)).toBe(true);
    expect(canUseExercise(otherCentre, courseExercise)).toBe(false);
    expect(canUseExercise(otherCentre, centreLevel)).toBe(false);
  });

  it("denies an exercise with no owner to everyone but SUPER_ADMIN", () => {
    expect(canUseExercise(tutor, orphan)).toBe(false);
    expect(canUseExercise(superAdmin, orphan)).toBe(true);
  });
});

it("titles an exercise by its level lesson first, then its course lesson", () => {
  expect(exerciseLessonTitle(platformLevel)).toBe("Fractions of a set");
  expect(exerciseLessonTitle(courseExercise)).toBe("Loops");
  expect(exerciseLessonTitle(orphan)).toBe("Practice");
});

describe("exerciseLinkError (attaching exercises to a level lesson)", () => {
  it("lets a platform lesson take only platform or unowned exercises", () => {
    expect(exerciseLinkError(null, [platformLevel, orphan])).toBeNull();
    expect(exerciseLinkError(null, [courseExercise])).toMatch(/centre/i);
  });

  it("lets a centre lesson take its own centre's exercises, never another centre's", () => {
    expect(exerciseLinkError("c1", [courseExercise, centreLevel])).toBeNull();
    expect(exerciseLinkError("c1", [unitExercise])).toMatch(/centre/);
  });

  it("never lets a centre claim an ownerless exercise (it may hold another centre's content)", () => {
    expect(exerciseLinkError("c1", [orphan])).toMatch(/owner/i);
  });

  it("never moves a platform exercise into a centre lesson (it would vanish from every other centre)", () => {
    expect(exerciseLinkError("c1", [platformLevel])).toMatch(/platform/i);
  });
});
