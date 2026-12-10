# Student tour: your first visit

A guided tour of AetherLearn for a new student, in the order you meet things. Each stop has a stable id: the in-app tour (`lib/tours.ts`) uses the same ids in the same order, and a test checks they match. Where a stop looks different for ages 5 to 8, 9 to 13 or 14 and over, it says so.

The full guide is [student.md](student.md).

In the app, the tour starts by itself on your first visit to Home. To see it again, press **Help** in your account menu, then **Take the tour**.

## Stop 1: Signing in

id: `student-1-sign-in`

**Where**: `/login` (the sign-in page, **Welcome back**).

**What you see**: two boxes, **Email Address** and **Password**, and a **Sign In** button. An eye button shows or hides your password.

**Try this**: type the email and password your centre gave you and press **Sign In**.

## Stop 2: Your Home

id: `student-2-home`

**Where**: `/dashboard/student`. Nav label: **Home** (ages 5 to 8 and 14 and over), **Today** (ages 9 to 13).

**What you see**:

- Ages 5 to 8: **Hi** and your name, a **Read to me** button, big step cards marked **Now**, **Next**, **Done!**, **On paper** or **With your tutor**, your reading path of stones, and **My stars**.
- Ages 9 to 13: **Hey** and your name, "ready for today?", **Today's plan** with a **Continue:** button, **Homework**, your level card, **From your tutor** and **Weekly run**.
- Ages 14 and over: today's date, then **Next session**, **Due this week** and **Upcoming assessment**, a **Subjects** table, a level chart, **Homework**, **My goals** and **Private feedback**.

**Try this**: ages 5 to 8, press **Read to me**. Older students, find your next lesson on the page.

## Stop 3: Finding your way around

id: `student-3-navigation`

**Where**: the menu on every page.

**What you see**:

- Ages 5 to 8: picture buttons down the side (along the bottom on a phone): **Home**, **Learn**, **Stars**, **Map**, and a round red **Help** button. **Courses** appears if you are enrolled in a course.
- Ages 9 to 13: tabs across the top: **Today**, **My Sessions**, **Homework**, **My Goals**, **My Achievements**, and **More** for the rest. A red **Ask for help** button sits at the top right.
- Ages 14 and over: a dark menu on the left: **Home**, **My Sessions**, **Homework**, **My Goals**, **Request Help**, then **More**.

**Stars** and **My Achievements** only appear if your centre uses rewards.

**Try this**: open your account menu (your initials or picture) and look at **Reading & accessibility**.

## Stop 4: Your lessons

id: `student-4-sessions`

**Where**: `/dashboard/student/sessions`. Nav label: **My Sessions**. Ages 5 to 8 skip this stop: **Start** on Home takes you into today's lesson.

**What you see**: **Upcoming Sessions** grouped by day, each with the time, tutor and place (**In room**, **Online** or **In room or online**). A running lesson has a **Live now** tag. Online lessons get a join button five minutes before they start. **Past Sessions** shows your attendance.

**Try this**: press the name of your next lesson to open it.

## Stop 5: Inside a lesson

id: `student-5-my-session`

**Where**: `/dashboard/student/session/<lesson>`, opened from **My Sessions** or from **Start** / **Continue** on Home.

**What you see**: the **Now** box with the step you are on (**On the computer**, **With your tutor** or **Written work**), a **Stuck?** box with an **I need help** button, and **Today's plan** with every step. Online lessons also have a **Join online** box.

**Try this**: on a computer step, press **Start practice**.

## Stop 6: A Quick Check

id: `student-6-quick-check`

**Where**: `/dashboard/student/exercises/<exercise>`, opened from **Start practice**, from a lesson's **Practice**, or from homework.

**What you see**: one question at a time, a **Read aloud** button, **Show a hint** when the question has one, and **Save & exit** at the top. After a wrong answer you see **Not quite. Try again.** with an idea to try. After three wrong tries (fewer on some multiple choice questions) you see **Here is how it works** with the answer. Ages 5 to 8 get a **Read the hint to me** button.

**Try this**: answer a question and press **Check**.

## Stop 7: Asking for help

id: `student-7-help`

**Where**: `/dashboard/student/help`. Nav label: **Help** (ages 5 to 8), **Ask for help** (ages 9 to 13), **Request Help** (ages 14 and over).

**What you see**: a big **I need help** button while you are in a live lesson. Ages 5 to 8 can first tap a picture: **I'm stuck**, **I can't read it**, **Computer problem** or **I've finished**. Older students can type what they need. Your past requests are listed underneath. Outside a live lesson, the page explains that help works during a live session.

**Try this**: during a live lesson, press **I need help** and watch the button change to say your tutor knows.

## Stop 8: Homework

id: `student-8-homework`

**Where**: `/dashboard/student/homework`. Nav label: **Homework** (ages 5 to 8: **Learn**).

**What you see**: **To do** and **Marked** tabs. Each piece shows how far you are and when it is due. Marked work shows your tutor's comments after **Your tutor says:**.

**Try this**: press a piece of homework under **To do** to start it.

## Stop 9: Your progress and awards

id: `student-9-progress`

**Where**: `/dashboard/student/assessment`, nav label **My Assessment** (ages 5 to 8: **Map**). Then `/dashboard/student/gamification`, nav label **My Achievements** (ages 5 to 8: **Stars**), if your centre uses rewards.

**What you see**: **My assessment progress** (ages 5 to 8: **My learning map**) shows each subject, your level, how many lessons you have mastered, and a **Next: lesson** button. **My awards** shows your **Mastery points** and how you earn them, **Badges**, and **Stars from tutors**.

**Try this**: press **Next: lesson** to see what you will learn next.
