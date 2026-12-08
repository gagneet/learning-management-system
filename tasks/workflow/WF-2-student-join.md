# WF-2: A student's Join button never dead-ends (done in 2.0.0-beta.6)

**Goal**: during a live hybrid session, Mia's My Sessions showed "Join live video", which opened
`/dashboard/tutor/sessions/<id>/video` → "Video session not yet started. Please wait for the tutor", with a Back link to the
tutor's session page. The session had a Teams link, and her own session page already offered "Join the online lesson".

**Scope**: `studentJoin()` in `lib/student-pages.ts`, `app/dashboard/student/sessions/page.tsx`, the crumb on
`app/dashboard/tutor/sessions/[id]/video/page.tsx`.

**Acceptance**
- In-built room open (`videoRoomUrl`) → the video page ("Join live video" / "Join video")
- No room yet, meeting link set → the meeting link, in a new tab ("Join now" / "Join session")
- Online with neither → the student's own session page ("Open my session")
- In-room with no link, or join window closed → no button
- On the shared video page a student's Back goes to `/dashboard/student/session/<id>`

**Tests** (`tests/api/student-pages.test.ts`, "studentJoin")
- Negative: window closed; PHYSICAL without a link
- Positive: room open; meeting link when there is no room
- Edge: ONLINE with neither goes to the student's page, not the tutor's video page

**Open**
- The video page lives under `/dashboard/tutor/` but serves students: move it to a shared path (`/dashboard/session/[id]/video`) with a redirect
- The waiting notice should refresh itself and say what to do meanwhile
- The planner requires an external meeting link for Online/Both although the product has its own video room: decide whether the
  link is optional when the in-built room is enabled, and which one the student is sent to when both exist
- The tutor's session page has two starts ("Start video session", "Start session"): one start that opens the room for online modes
