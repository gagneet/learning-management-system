# Parent tour: your first visit

A short guided tour for a parent signing in for the first time. Each stop is one screen or card, in the order a new parent meets it. Stop ids are stable: the in-app tour (`lib/tours.ts`) uses the same ids in the same order, and a test checks they match.

Demo account for recording: `parent1@lms.com`, password `admin123` (two children). Labels in bold are exactly as they appear on screen.

In the app, the tour starts by itself on your first visit to Home. To see it again, press **Help** in your account menu, then **Take the tour**.

## Stop 1: Choose your password

id: `parent-1-invite`

**Where**: the link in the email "Set your password for AetherLearn" (`/invite/...`). No sign-in needed.

**What you see**: a page that welcomes you by first name and shows the email address you will sign in with. Two boxes: **New password** (at least 10 characters) and **Type it again**. The link works once and expires after 7 days.

**Try this**: choose a password, type it twice and press **Set password**. You land on the sign-in page with "Password set — sign in with your email and new password." Sign in with **Email Address**, **Password** and **Sign In**.

## Stop 2: Overview and your children

id: `parent-2-overview`

**Where**: `/dashboard/parent`, tab **Overview**.

**What you see**: the tabs **Overview**, **Sessions**, **Year Levels & Progress**, **Payments**, **Support Tickets** and **Permissions** (on a small screen, the last ones sit under **More**). At the top right, your child's name. With more than one child, a row of names also sits at the top of the overview. If you have not chosen permissions yet, a card at the top asks you to choose them.

**Try this**: press your child's name at the top right and pick another child. The page stays put and shows that child.

## Stop 3: Permissions

id: `parent-3-permissions`

**Where**: `/dashboard/parent/permissions`, tab **Permissions** (or **Choose permissions** on the overview card).

**What you see**: two switches for the selected child, **Session recordings** and **Photos of written work**. Each says what it shares, who can see it and what happens if you say no.

**Try this**: set each switch to **Allowed** or **Not allowed**. You can change it again at any time.

## Stop 4: How your child is going

id: `parent-4-progress`

**Where**: `/dashboard/parent`, the **How [child] is going** card.

**What you see**: one card per subject with your child's Year level, the age-expected Year level, a tag (**Ahead**, **On track** or **Extra support**), lessons done at this level and what comes next. A chart compares level with age-expected, term by term.

**Try this**: press **Year levels & progress** under the cards to open the full view (Stop 8 goes deeper).

## Stop 5: Next session and "Absent or late?"

id: `parent-5-next-session`

**Where**: `/dashboard/parent`, the **Next session** card.

**What you see**: the day and time (in the centre's time), the session name, place and tutor. While a session runs, the card says **In session now**.

**Try this**: press **Absent or late?**. In **Can't make it as planned?** choose **Absent**, **Will be late** or (for sessions in the room and online) **Joining online instead of in the room**, then press **Report absence** or **Tell the tutor**. The tutor is told at once. To undo, use **[child] can come after all** or **Take back "…"** on the Sessions page before the session starts.

## Stop 6: Sessions

id: `parent-6-sessions`

**Where**: `/dashboard/parent/sessions`, tab **Sessions** (or **All sessions** on the overview).

**What you see**: **Upcoming** and **Past four weeks**, grouped by day. Each row shows time, session name, place and tutor. Past rows show **Attended**, **Late**, **Absent**, **Excused**, **Session cancelled** or **Waiting for the centre to confirm**. The page notes that times are in centre time.

**Try this**: press the name of a past session to open its page.

## Stop 7: A session and its report

id: `parent-7-session-report`

**Where**: `/dashboard/parent/sessions/[id]` (a session's page), or `/dashboard/parent/reports/[id]` from the "report is ready to read" notification.

**What you see**: attendance, then the tutor's report: **What they worked on** with what happens next time, **Stars from the tutor:** and a note from the tutor. Until the report is ready, the page says "The tutor's report for this session isn't ready yet." Shared **Notes from the tutor** also appear here.

**Try this**: press **Ask about this session**, choose **Question**, write your question and press **Send to the tutor**. It goes to that session's tutor as a ticket.

## Stop 8: Year levels and progress

id: `parent-8-levels`

**Where**: `/dashboard/parent/assessment`, tab **Year Levels & Progress**.

**What you see**: **Assessment progress by subject**, with the Year level, lessons done, **Ready for level test** when every lesson is finished, **Level changes** (placed, moved up, moved back, with dates) and **Level tests**. On the right, **Tutor stars**.

**Try this**: open the list of lessons at this level to see scores and tutor feedback for each lesson.

## Stop 9: Payments

id: `parent-9-payments`

**Where**: `/dashboard/parent/payments`, tab **Payments**.

**What you see**: **Outstanding** and **Next payment due** for the selected child, the filters **All**, **To pay** and **Paid**, and each invoice with its status.

**Try this**: open an unpaid invoice and press **Pay now** (or **View invoice**). **How to pay** shows the centre's bank, BPAY or in-person details. Use the invoice number as the reference.
