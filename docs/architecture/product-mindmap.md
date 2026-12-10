# AetherLearn at a glance (mind maps, 2.2.1)

Two maps: what the product does today, by role, and what is planned next (from `tasks/`). Feature-level maps generated
from the code live in [docs/featuretrace/](../featuretrace/FEATURETRACE_INDEX.md) (one per `@featuretrace` tag) and
[docs/tech/generated/](../tech/generated/index.md) (feature groups, schema, API). Role guides: [user-guides/roles/](../user-guides/roles/README.md).

## What it does today

```mermaid
mindmap
  root((AetherLearn 2.2))
    Students
      Home by age band
        5 to 8: big buttons, read-aloud
        9 to 13
        14 plus: dark teen shell
      Today's plan and live sessions
      Exercises: hints, three tries, worked answer
      Help requests to the tutor
      Levels, catch-ups, homework
      Goals, badges, Mastery points
    Parents
      Overview of each child
      Sessions: late, absent, join online
      Session reports
      Year levels and progress
      Payments and invoices
      Support tickets, permissions
    Tutors
      Home is My Day
      Planner: per-student plans
      Live console: help queue, register
      End for one or all, wrap-up, reopen
      Carry-over, outcome moves the plan
      Skill Map: Quick Checks, papers
      Starting Point and Listen-in Checks
      Marking queue
    Assessors
      Queue: claim on open
      Draft and released marks
      Moderation, rubrics, turnaround
    Centre leaders
      Supervisor: Today in the centre, reports review, help inbox, analytics, risk
      Centre admin: people, families, staff, invitations, import, classes, settings
      Finance admin: fees, invoices, payments, refunds with approval
    Platform
      Super admin: every centre, Skill Map editing, system analytics
      Multi-tenant by centre, centre time zone
      Audit log, approvals, RBAC
      Skill Map: English and Maths F to 10, AC9 codes
```

## What is planned next

```mermaid
mindmap
  root((Next))
    Ops
      OPS-1 nodemailer upgrade: all open alerts
      OPS-2 cron jobs on the server
      OPS-3 E2E on a throwaway database
      OPS-4 email account
      OPS-5 review 3: finance, centre admin, phones, themes
    Lessons Years 1 to 6
      LP-1 lesson plan format
      LP-2 plan for the tutor
      LP-3 online lesson for the student
      LP-4 paper lesson pack
      LP-5 centres copy and edit
      LP-6 to LP-11 English and Maths content
      LP-12 STEM and Science, LP-13 Reading and Writing
    Guides
      GD-2 help in the app
      GD-3 guided tour: parents, students
      GD-4 screenshots
      GD-5 explainer videos
    Curriculum
      CUR-12 Science, Reading, Writing, STEM in the Skill Map
      CUR-13b centre-authored steps
    Later
      Scheduling SCH-1 to SCH-6
      Staff pay PAY-1 to PAY-7
      Gamification GAM-3 to GAM-6
      Mobile path
```
