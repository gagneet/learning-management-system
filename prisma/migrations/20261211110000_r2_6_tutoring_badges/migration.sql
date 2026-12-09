-- R2-6: the tutoring badge set (lib/config/gamification.ts TUTORING_BADGES). Data only, no schema change.
-- The course-era badges are archived (isActive = false), never deleted: students keep what they hold; lists hide them.

INSERT INTO "BadgeDefinition" ("id", "name", "description", "category", "tier", "xpValue", "criteria", "isActive", "createdAt", "updatedAt")
VALUES
  (gen_random_uuid()::text, 'First Steps', 'Master your first lesson', 'MASTERY', 'BRONZE', 0, '{"type":"lessons_mastered","count":1}', true, now(), now()),
  (gen_random_uuid()::text, 'Level Up', 'Master every lesson in a level', 'MASTERY', 'BRONZE', 0, '{"type":"level_finished","count":1}', true, now(), now()),
  (gen_random_uuid()::text, 'Caught Up', 'Finish a catch-up by its due date', 'COMPLETION', 'BRONZE', 0, '{"type":"catchup_on_time","count":1}', true, now(), now()),
  (gen_random_uuid()::text, 'Never Give Up', 'Master a lesson that needed another go', 'MASTERY', 'BRONZE', 0, '{"type":"tried_again","count":1}', true, now(), now()),
  (gen_random_uuid()::text, 'Ten Sessions', 'Come to 10 sessions', 'SPECIAL', 'BRONZE', 0, '{"type":"sessions_attended","count":10}', true, now(), now())
ON CONFLICT ("name") DO UPDATE SET
  "description" = EXCLUDED."description",
  "category" = EXCLUDED."category",
  "tier" = EXCLUDED."tier",
  "xpValue" = EXCLUDED."xpValue",
  "criteria" = EXCLUDED."criteria",
  "isActive" = true,
  "updatedAt" = now();

UPDATE "BadgeDefinition"
SET "isActive" = false, "updatedAt" = now()
WHERE "name" NOT IN ('First Steps', 'Level Up', 'Caught Up', 'Never Give Up', 'Ten Sessions');
