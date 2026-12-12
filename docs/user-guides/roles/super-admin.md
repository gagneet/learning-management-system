# Guide for super admins

## Who this is for

This guide is for super admins (the **Super Admin** role). You look after the whole platform: every centre, the platform curriculum and the organisation defaults.

What you can do:

- See every centre on your Home, with students, tutors, classes and recent admin sign-ins.
- List users, classes, courses and admin sign-ins across all centres.
- Decide approval requests from any centre, including making someone a centre admin.
- Edit the platform curriculum: the **Skill Map** steps, and the platform lessons and promotion tests under **Assessment Levels**.
- Set the organisation defaults for ending sessions and the pass mark.
- Change any centre's settings: pick the centre at the top of **Settings**.
- See every centre's fees, payments, refunds, support tickets and audit log.
- Change your home centre's fees and people.
- Approve or reject refunds. Centre admins and finance admins can too; nobody decides a refund they asked for.

What you can't do:

- Decide a request you raised yourself. Another approver has to.
- Edit people in a centre other than your home centre. Their pages are read-only for you. Your home centre is the centre your account belongs to.
- Change your own role or deactivate your own account.
- Create invoices or fee plans in another centre. New invoices and fee plans go to your home centre.

Some pages show all centres and some show only your home centre:

- All centres: your Home, **All Users**, **Classes**, **Approvals**, **Admin Login Logs**, **System Analytics** (you can pick one centre), **Assessment Analytics**, **Assessment KPIs**, **Class Assessment** and **Assessment Risk**.
- All centres, with a **Centre** column and a **Centre** filter: **Fees & Invoices**, **Transactions** (**Payments & Refunds**), **Support Tickets** and **Audit Log**. Pick a centre in the filter to see only that one; **All centres** shows them all.
- One centre at a time, picked at the top of the page (your home centre first): the centre sections of **Settings**, and **Today in the centre**.

## Your Home

When you sign in you land on **Platform overview**. The heading shows the app's version.

- **Key figures**: **Centres**, **Students**, **Tutors**, **Waiting for a decision** and **Database** (**Connected** or **Unreachable**).
- **Centres**: each centre with its students, tutors and classes.
- **Needs a decision**: pending approvals in every centre, oldest first, and any published course with no lessons. Choose **All approvals** for the full list.
- **Recent admin sign-ins**: who signed in, their role and centre, when, and whether it worked. Choose **All sign-ins** for the full log.
- **Quick Actions**: shortcuts to your pages.

The sidebar lists **Home**, then **All Users**, **System Analytics**, **Classes** and **Approvals**, then **Today in the centre**, **Admin Login Logs**, **Enquiries**, **All Courses**, **Settings**, **Assessment Levels**, **Skill Map**, **Audit Log**, **Fees & Invoices**, **Support Tickets**, **Assessment Analytics**, **Assessment KPIs**, **Class Assessment** and **Assessment Risk**.

## How do I…

### Make someone a centre admin

1. Open **All Users** and find the person. They must be staff in your home centre.
2. Under **Role**, pick **Centre Admin** and choose **Change role**.
3. This is a move up, so it waits for approval. Another super admin decides it, because only a super admin can make someone a centre admin and you can't decide your own request.

Moving someone down applies at once. The centre's only centre admin can't be moved down or deactivated until someone else is centre admin.

### Decide an approval request

1. Open **Approvals**. Pending requests from every centre are listed first.
2. Choose a request to see who asked, when it expires, and what it is for.
3. Under **Decision**, add a **Comment** if you like. Choose **Approve**, or **Reject** (a reason is required to reject).

A request past its expiry can no longer be decided. A refund request decides the refund itself: approving it pays the refund, rejecting it turns the refund down, exactly as on **Transactions**, and a refund decided on **Transactions** settles its request. You can't decide a refund you asked for. A **Fee waiver**, **Tutor override** or **Payroll exception** has no **Approve** button: nothing in the app applies it, so it can only be rejected.

### Add staff or a family

1. Open **All Users**.
2. Choose **Add staff** or **Add family**, or **Import families** for a spreadsheet.
3. Fill in the form and save. You can give any staff role, including **Centre Admin**.
4. On the person's page, under **Sign-in**, choose **Send invitation** so they can set their own password.

People are added to your home centre.

### Reset someone's password

For someone who has forgotten their password while the site doesn't send email. Only you can do this.

1. Open **Manage Users** and open the person's name. They can be in any centre.
2. Under **Password reset**, choose **Create a reset link**.
3. The page shows the link once: choose **Copy link** and give it to them yourself, through a channel you know is theirs.

The link works once, for 7 days, and stops any older link working. Their password works until they use it. The reset is in
the audit log (who, for whom, from which IP address), and the person gets a notice in the app: "Password reset issued". The
section shows only for someone who has their own password and isn't deactivated. Someone who never signed in gets an
invitation instead. You can't reset your own account or another super admin's here.

### Deactivate someone

1. Open **All Users** and open the person's name (in your home centre).
2. For staff, use **Hand over** first to move their upcoming sessions and marking to a colleague.
3. Under **Account**, choose **Deactivate [name]**, then **Deactivate**.

Nothing is deleted. Choose **Reactivate [name]** to undo it.

### Edit a Skill Map step

The Skill Map is the platform curriculum for English and Mathematics, Foundation to Year 10. Changes apply to every centre.

1. Open **Skill Map**.
2. Pick the subject, then the year.
3. Find the step. Change its **Title**, **Goal** or **Curriculum codes (v9.0, comma-separated)**.
4. To switch a step off, untick **Offered to tutors and planned in lessons**.
5. Choose **Save step**.

A step's questions, year and order can't be changed here.

### Change the platform lessons and promotion tests

1. Open **Assessment Levels** and open a level.
2. Use the **Lessons**, **Promotion Tests** and **Students** tabs. To add a test, choose **Add Promotion Test**, pick the
   **Subject** (only subjects with no platform test at this level), fill in the test and its **Questions**, and choose
   **Add Level Test**.

Platform lessons and tests apply to every centre. A centre can add its own lesson, which replaces the platform one for that centre only.

### Edit a Level Test

1. Open **Assessment Levels**, open a level and go to the **Promotion Tests** tab.
2. Choose **Edit** on a test. Change the **Title**, **Description**, **Pass mark (%)** (1 to 100), **Excellence mark
   (%)** (not under the pass mark), **Time limit (minutes)** (1 to 300), **Marked automatically** and **Active**.
3. Under **Questions**, change each question's text, **Type**, **Answer** and **Marks**. A multiple-choice question
   lists its **Options** one per line, and the answer must match one. Use **Add question** and **Remove** as needed.
   Total marks are the questions' marks added up.
4. Choose **Save Level Test**.

Students can read a Level Test, so a question can't carry a hint or a worked answer. Attempts already recorded keep
their answers, score and result. While an attempt is waiting to be marked, you can't change the questions, the marks
or the pass and excellence marks: mark it first. A centre that has its own copy of the test keeps its copy. Every
save is in the **Audit Log**.

### Set the organisation defaults

1. Open **Settings**.
2. Under **Ending sessions**, find **Organisation defaults (all centres)**.
3. Set **Reopen window (minutes)** and **Wrap-up open for (days)**. Choose **Save organisation values**. A centre admin or supervisor can shorten these for their centre, but not lengthen them.
4. Under **Advance or repeat: pass mark and time allowed**, set **Pass mark (%)** and **Time allowed (× planned)** and choose **Save**. The minimum is the standard every centre starts with. A centre may go up to 20% below it, and no centre or tutor above the maximum.

The rest of **Settings** is for one centre, the same as a centre admin sees. It opens on your home centre.

### Change another centre's settings

1. Open **Settings**.
2. At the top, under **Centre**, pick the centre and choose **Show**. Your home centre is marked **(home centre)**.
3. Change a section and save it. The change goes to the centre you picked, and the **Audit Log** records it against that centre.

### See today's sessions in a centre

1. Open **Today in the centre**. It opens on your home centre.
2. Under **Centre**, pick another centre and choose **Show**.

You see the same run-sheet a centre admin sees: every session today, its tutor, room, students and what is outstanding. You can resolve a session nobody started.

### Check money, tickets and the audit log across centres

1. Open **Fees & Invoices**, **Transactions**, **Support Tickets** or **Audit Log**.
2. Each row shows its **Centre**. To see one centre, pick it under **Centre** and apply the filter.

Dates and times on each row are shown in that row's centre's time zone. On **Transactions** you can approve or reject a refund in any centre, except one you asked for. The **New invoice** and **New fee plan** forms show only while your home centre is in view (**All centres** or your home centre picked).

### Check platform use

1. Open **System Analytics**.
2. Pick a centre and choose **Show**, or keep **All centres**. Pick the period.
3. Read **Active students**, **Sessions delivered**, **Attendance**, **Lessons marked** and **Time to mark**, and the **By centre** table.

### Fix a published course with no lessons

1. On your Home, under **Needs a decision**, choose the line about published courses with no lessons.
2. On **All Courses**, add lessons to the course, or choose **Move to draft** on its row.

**All Courses** lists courses only. English and Maths from Foundation to Year 10 are in the Skill Map: the note at the
top of the page links to it (**Open the Skill Map**) and to **Assessment Levels**.

### Reply to demo requests

Open **Enquiries**. Each **Book a demo** request from the public site is listed, newest first, with the person's email,
phone, child's school year, suburb or centre and message. Reply by email, then set the row's status to **Contacted** (or
**Closed**) and choose **Save**. Each change is recorded in the audit log. Filter by **Status** to see only the new ones.
If `ENQUIRY_NOTIFY_TO` is set and email is configured, each new request is also emailed there.

### Check admin sign-ins

Open **Admin Login Logs**. Search by email, name or IP, and filter by result. Each time is shown in that centre's time zone.

## Things to know

- Everything is audited, including your own changes. **Audit Log** shows every centre's changes.
- Dates and times are shown in the centre's time zone.
- Supervisors don't see money unless a centre admin turns on **Supervisors can see the centre's money** in that centre's settings.
- Staff never set or see passwords. People choose their own from an invitation link, which works once for 7 days. Once
  someone has their own password, a new link goes to their email only, never to the screen (**Email a new link**); without
  email it is refused. You are the exception: **Password reset** shows the link to you once.
- Once someone has their own password, only you can change their email. Supervisors and centre admins see it read-only:
  a new address would let whoever changed it reset the password.
- **Forgot password?** on the sign-in page appears only when `EMAIL_SERVER_HOST` and `NEXTAUTH_URL` are set. Without them
  the page says "Ask your centre for a new sign-in link" and `/forgot-password` is not found. The link it emails works once,
  for 30 minutes. Limits: 3 requests an hour per address, 10 per IP address. Every request gets the same answer.
- Deactivating is never deleting. History stays.

## Getting help

- Raise a ticket from **Support Tickets**.
- Open **Help & support** or **Documentation** from the page footer.

## Try it with a demo account

Sign in as `admin@lms.com` with password `admin123`.
