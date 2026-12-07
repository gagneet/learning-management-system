# GAM-6 Achievement: analysis before change

**Status (2026-12-07):** Todo: the Achievement model is still kept pending this analysis (GAM-1).
Owner asked to keep `Achievement` until analysed. Current facts: written only by the seed (and user-transfer import), read by
student/parent dashboards, gamification page and `/api/gamification/[userId]`; no runtime code earns one.
Research (gamification-young-learners.md §3, rule 3–5) recommends one badge system tied to mastery milestones.
Deliverable: a short decision note comparing (a) fold into BadgeDefinition/BadgeAward with a MILESTONE category,
(b) repurpose as automatic mastery milestones written by GAM-2 events, (c) remove. Then implement the chosen option as its own PR.
