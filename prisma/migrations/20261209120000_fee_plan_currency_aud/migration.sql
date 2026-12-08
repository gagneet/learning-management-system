-- WF-13: new fee plans default to AUD (was USD). Existing rows keep their currency: the UI never offered a currency, but an
-- API caller could have set USD on purpose, so they are not rewritten here.
-- AlterTable
ALTER TABLE "FeePlan" ALTER COLUMN "currency" SET DEFAULT 'AUD';

