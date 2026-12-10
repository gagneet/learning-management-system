# Guide for super admins

## Who this is for

This guide is for super admins (the **Super Admin** role). You look after the whole platform: every centre, the platform curriculum and the organisation defaults.

What you can do:

- See every centre on your Home, with students, tutors, classes and recent admin sign-ins.
- List users, classes, courses and admin sign-ins across all centres.
- Decide approval requests from any centre, including making someone a centre admin.
- Edit the platform curriculum: the **Skill Map** steps, and the platform lessons and promotion tests under **Assessment Levels**.
- Set the organisation defaults for ending sessions and the pass mark.
- Change your home centre's settings, fees and people.
- Approve or reject refunds. Centre admins and finance admins can too; nobody decides a refund they asked for.

What you can't do:

- Decide a request you raised yourself. Another approver has to.
- Edit people in a centre other than your home centre. Their pages are read-only for you. Your home centre is the centre your account belongs to.
- Change your own role or deactivate your own account.
- Open **Today in the centre**. It is for centre admins and supervisors.

Some pages show all centres and some show only your home centre:

- All centres: your Home, **All Users**, **Classes**, **Approvals**, **Admin Login Logs**, **System Analytics** (you can pick one centre), **Assessment Analytics**, **Assessment KPIs**, **Class Assessment** and **Assessment Risk**.
- Your home centre only: **Fees & Invoices**, **Transactions**, **Support Tickets**, **Audit Log** and the centre sections of **Settings**.

## Your Home

When you sign in you land on **Platform overview**. The heading shows the app's version.

- **Key figures**: **Centres**, **Students**, **Tutors**, **Waiting for a decision** and **Database** (**Connected** or **Unreachable**).
- **Centres**: each centre with its students, tutors and classes.
- **Needs a decision**: pending approvals in every centre, oldest first, and any published course with no lessons. Choose **All approvals** for the full list.
- **Recent admin sign-ins**: who signed in, their role and centre, when, and whether it worked. Choose **All sign-ins** for the full log.
- **Quick Actions**: shortcuts to your pages.

The sidebar lists **Home**, then **All Users**, **System Analytics**, **Classes** and **Approvals**, then **Admin Login Logs**, **Enquiries**, **All Courses**, **Settings**, **Assessment Levels**, **Skill Map**, **Audit Log**, **Fees & Invoices**, **Support Tickets**, **Assessment Analytics**, **Assessment KPIs**, **Class Assessment** and **Assessment Risk**.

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

A request past its expiry can no longer be decided.

### Add staff or a family

1. Open **All Users**.
2. Choose **Add staff** or **Add family**, or **Import families** for a spreadsheet.
3. Fill in the form and save. You can give any staff role, including **Centre Admin**.
4. On the person's page, under **Sign-in**, choose **Send invitation** so they can set their own password.

People are added to your home centre.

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
2. Use the **Lessons**, **Promotion Tests** and **Students** tabs. To add a test, choose **Add Promotion Test**, then **Create Test**.

Platform lessons and tests apply to every centre. A centre can add its own lesson, which replaces the platform one for that centre only.

### Set the organisation defaults

1. Open **Settings**.
2. Under **Ending sessions**, find **Organisation defaults (all centres)**.
3. Set **Reopen window (minutes)** and **Wrap-up open for (days)**. Choose **Save organisation values**. A centre admin or supervisor can shorten these for their centre, but not lengthen them.
4. Under **Advance or repeat: pass mark and time allowed**, set **Pass mark (%)** and **Time allowed (× planned)** and choose **Save**. The minimum is the standard every centre starts with. A centre may go up to 20% below it, and no centre or tutor above the maximum.

The rest of **Settings** is for your home centre, the same as a centre admin sees.

### Check platform use

1. Open **System Analytics**.
2. Pick a centre and choose **Show**, or keep **All centres**. Pick the period.
3. Read **Active students**, **Sessions delivered**, **Attendance**, **Lessons marked** and **Time to mark**, and the **By centre** table.

### Fix a published course with no lessons

1. On your Home, under **Needs a decision**, choose the line about published courses with no lessons.
2. On **All Courses**, add lessons to the course, or choose **Move to draft** on its row.

### Reply to demo requests

Open **Enquiries**. Each **Book a demo** request from the public site is listed, newest first, with the person's email,
phone, child's school year, suburb or centre and message. Reply by email, then set the row's status to **Contacted** (or
**Closed**) and choose **Save**. Each change is recorded in the audit log. Filter by **Status** to see only the new ones.
If `ENQUIRY_NOTIFY_TO` is set and email is configured, each new request is also emailed there.

### Check admin sign-ins

Open **Admin Login Logs**. Search by email, name or IP, and filter by result. Each time is shown in that centre's time zone.

## Things to know

- Everything is audited, including your own changes. **Audit Log** shows your home centre's changes.
- Dates and times are shown in the centre's time zone.
- Supervisors don't see money unless a centre admin turns on **Supervisors can see the centre's money** in that centre's settings.
- Staff never set or see passwords. People choose their own from an invitation link, which works once for 7 days.
- **Forgot password?** on the sign-in page appears only when `EMAIL_SERVER_HOST` and `NEXTAUTH_URL` are set. Without them
  the page says "Ask your centre for a new sign-in link" and `/forgot-password` is not found. The link it emails works once,
  for 30 minutes. Limits: 3 requests an hour per address, 10 per IP address. Every request gets the same answer.
- Deactivating is never deleting. History stays.

## Getting help

- Raise a ticket from **Support Tickets**.
- Open **Help & support** or **Documentation** from the page footer.

## Try it with a demo account

Sign in as `admin@lms.com` with password `admin123`.
