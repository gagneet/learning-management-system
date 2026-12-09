# Supervisor figures: what each one counts

One name per figure, used on every page (R2-14). The tile's hint (tooltip and screen-reader text) comes from
`METRIC_HINT` in `lib/supervisor-analytics.ts`. All periods are in the centre's time zone (`periodRanges`).

| Name | Counts | Period | Where |
|---|---|---|---|
| Active students | Students booked into at least one session (`StudentSessionEnrollment`) | The chosen period: this week / this term / this year | Centre overview |
| Attendance | Present + late ÷ marked attendance records | The chosen period | Centre overview |
| Avg group size | Booked seats ÷ sessions | The chosen period | Centre overview |
| Lessons marked | Level lessons (`AgeAssessmentLesson`) marked, at any score (`AgeLessonCompletion.gradedAt`) | The chosen period (overview), this week (Assessment KPIs) | Centre overview, Assessment KPIs |
| Lessons mastered | Lessons at each student's current level mastered at their pass mark (`StudentAgeAssessment.lessonsCompleted`, R2-1) | Now (not a period) | Assessment Analytics |
| Sessions delivered | Sessions with status Completed | The chosen period | System Analytics (R2-12) |
| Time to mark | Median hours from a level lesson's hand-in (`completedAt`) to marked (`gradedAt`), lessons marked in the period | The chosen period | System Analytics (R2-12) |

"Lessons marked" and "Lessons mastered" are different figures and will differ: a lesson marked below the pass mark is
marked but not mastered, and mastered lessons from an earlier level are not counted at the current one.
