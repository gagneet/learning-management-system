# GAM-3 Ethical defaults as centre settings

**Status (2026-12-07):** Partly done: prize shop off by default and a centre rewards switch (PR #67), no leaderboard (PR #63), cooperative group goal (PR #90). Open: "days practised this week".
Centre settings (defaults): leaderboard OFF (no named ranking ever on shared screens), cooperative class goal ON,
prize shop OFF, prizes tutor-granted. "Days practised this week" computed from the work record in the centre timezone;
no stored streak, no loss-framed copy. Remove `COURSE_UNLOCK` award type. Only centre admins change settings (audited).
Tests: negative (tutor/parent cannot change; shop routes 404 when off), positive (defaults; toggles audited), edge (week boundary in centre tz, absence weeks show no "lost" message).
