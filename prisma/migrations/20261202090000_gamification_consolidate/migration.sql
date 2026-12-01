-- GAM-1: consolidate gamification.
-- Before deploying: npm run db:archive:legacy -- 'public."Badge"' 'public."Streak"' 'public."LeaderboardOptIn"'

-- 1. Legacy Badge names become catalogue definitions (BRONZE, matching category).
INSERT INTO "BadgeDefinition" ("id", "name", "description", "category", "tier", "iconUrl", "criteria", "updatedAt")
SELECT gen_random_uuid()::text, b."name", COALESCE(MIN(b."description"), b."name"),
       (CASE MIN(b."type"::text) WHEN 'PARTICIPATION' THEN 'SOCIAL' ELSE MIN(b."type"::text) END)::"BadgeCategory",
       'BRONZE', MIN(b."iconUrl"), '{"legacy": true}'::jsonb, NOW()
FROM "Badge" b
GROUP BY b."name"
ON CONFLICT ("name") DO NOTHING;

-- 2. One award per (student, badge), keeping the earliest date.
INSERT INTO "BadgeAward" ("id", "userId", "badgeId", "awardedAt")
SELECT gen_random_uuid()::text, p."userId", d."id", MIN(b."earnedAt")
FROM "Badge" b
JOIN "GamificationProfile" p ON p."id" = b."profileId"
JOIN "BadgeDefinition" d ON d."name" = b."name"
GROUP BY p."userId", d."id"
ON CONFLICT ("userId", "badgeId") DO NOTHING;

-- 3. Manual staff awards get their own source.
ALTER TYPE "XPSource" ADD VALUE 'TUTOR_RECOGNITION';

-- 4. Drop dead models and columns.
ALTER TABLE "Badge" DROP CONSTRAINT "Badge_profileId_fkey";
ALTER TABLE "Streak" DROP CONSTRAINT "Streak_userId_fkey";
ALTER TABLE "LeaderboardOptIn" DROP CONSTRAINT "LeaderboardOptIn_userId_fkey";
ALTER TABLE "GamificationProfile" DROP COLUMN "nextLevelXP", DROP COLUMN "streak";
DROP TABLE "Badge";
DROP TABLE "Streak";
DROP TABLE "LeaderboardOptIn";
DROP TYPE "BadgeType";
DROP TYPE "StreakType";

-- 5. Each XP event pays once. NULL sourceId (manual awards) stays distinct.
CREATE UNIQUE INDEX "XPTransaction_userId_source_sourceId_key" ON "XPTransaction"("userId", "source", "sourceId");
