# TODAY-1: Tutor Home tiles match their pages (PR #99, done)

**Goal**: each Home tile counts exactly what the page it opens lists.

**Scope**: `lib/academic/tutor-actions.ts` (getTutorMyDayData), `lib/marking/tutor-load.ts` (countTutorMarking shares the
Marking Queue's where-clauses), `lib/tutor-students.ts` (flagCountsSelect, flagsFor, needsAttention shared with My Students).

**Acceptance**
- To mark = Marking Queue total (submitted level lessons + unmarked paper + submitted homework the tutor set or on their courses); past 48 h = the queue's count
- Help requests = open requests in the tutor's sessions and centre (help inbox scope), counted, not list length
- Need attention = tutor's students (tutorStudentWhere) with a red/amber My Students flag; "of N" over the same students
- Sessions today: centre-scoped, cancelled not counted

**Tests** (`tests/api/tutor-home.test.ts`)
- Negative: no role has a card for its own Home or two cards to one page; info-only flags (promotion, catch-up) don't count as attention
- Positive: help total 27 with 20 listed; marking 3 + 2 + 30 = 35, 5 past 48 h; 3 of 4 students flagged
- Edge: cancelled session listed, not counted
