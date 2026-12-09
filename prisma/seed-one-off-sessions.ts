// @featuretrace:booking-conflicts — WF-10c: the demo seed's one-off sessions (around "today", outside the weekly term) as
//                                   data, so a test can prove nobody is booked into two of them, or into one and a term class.
// Layer: seed
// Data flow: prisma/seed.ts → oneOffSessions(now, timeZone) → Session + StudentSessionEnrollment rows for the demo centre
//            (centre-scoped; R2-13: tutoring titles, not course names); tests/api/booking-conflicts.test.ts → clashingPairs with the term and the live room
// Related: prisma/seed-demo-term.ts (the weekly term), prisma/seed-demo-extras.ts (the live room), lib/tutoring/booking-conflicts.ts
// Tests: tests/api/booking-conflicts.test.ts
//
// Pure: no Prisma value import. Tutors, students, courses and lessons are indexes and keys that seed.ts maps to its rows.
import type { SessionMode, SessionProvider, SessionStatus, VideoProvider } from '@prisma/client';
import { zonedParts, zonedTimeToUtc } from '../lib/academic/timezone';

/** `hour:minute` on the centre's calendar day that contains `day`. */
export function atCentreTime(day: Date, hour: number, minute: number, timeZone: string): Date {
  const p = zonedParts(day, timeZone);
  return zonedTimeToUtc(p.year, p.month, p.day, hour, minute, timeZone);
}

export type OneOffLesson = 'lesson1_1_1' | 'lesson1_2_1' | 'lesson2_1_1' | 'lesson2_1_2' | 'lesson3_1_1';

export interface OneOffEnrolment {
  /** student1–student4 of the seed. */
  student: 0 | 1 | 2 | 3;
  /** course1–course3 of the seed. */
  course: 0 | 1 | 2;
  lesson: OneOffLesson;
  completed: boolean;
  notes: string;
}

export interface OneOffSession {
  /** Spread into `session.create` with the tutor and centre ids. */
  data: {
    title: string;
    description: string;
    provider: SessionProvider;
    startTime: Date;
    endTime: Date;
    status: SessionStatus;
    sessionMode: SessionMode;
    meetingLink?: string;
    physicalLocation?: string;
    videoProvider?: VideoProvider;
    videoRoomId?: string;
    videoRoomUrl?: string;
  };
  /** teacher1 (programming) or teacher2 (maths). */
  tutor: 0 | 1;
  enrolments: OneOffEnrolment[];
}

const enrol = (student: OneOffEnrolment['student'], course: OneOffEnrolment['course'], lesson: OneOffLesson, completed: boolean, notes: string): OneOffEnrolment =>
  ({ student, course, lesson, completed, notes });

/**
 * The one-off sessions, in the order the seed creates them. All run between 10:00 and 4:00 pm centre time, clear of the
 * term's after-school classes (prisma/seed-demo-term.ts); the live room covers "now" and cancels whatever it lands on.
 */
export function oneOffSessions(now: Date, timeZone: string) {
  const at = (day: Date, hour: number, minute: number) => atCentreTime(day, hour, minute, timeZone);
  /** Today's earlier sessions are over by the time the demo runs; only the seeded live room is LIVE. */
  const statusNow = (end: Date) => (end.getTime() <= now.getTime() ? 'COMPLETED' as const : 'SCHEDULED' as const);
  const daysFrom = (days: number) => {
    const d = new Date(now.getTime());
    d.setDate(d.getDate() + days);
    return d;
  };
  const today = now;
  const tomorrow = daysFrom(1);
  const yesterday = daysFrom(-1);
  const lastWeek = daysFrom(-7);

  const sessions = {
    todaySession1: {
      data: {
        title: 'Maths & English catch-up',
        description: 'Extra session: each student works on their own level plan.',
        provider: 'TEAMS',
        startTime: at(today, 10, 0),
        endTime: at(today, 11, 0),
        status: statusNow(at(today, 11, 0)),
        sessionMode: 'ONLINE',
        meetingLink: 'https://teams.microsoft.com/join/abc123',
      },
      tutor: 0,
      enrolments: [
        enrol(0, 0, 'lesson1_1_1', false, 'Working on Introduction to Programming'),
        enrol(1, 0, 'lesson1_1_1', false, 'Reviewing programming basics'),
        enrol(2, 0, 'lesson1_1_1', false, 'Catching up on fundamentals'),
      ],
    },
    todaySession2: {
      data: {
        title: 'Maths & English small group',
        description: 'Small-group tutoring at each student\'s level.',
        provider: 'ZOOM',
        startTime: at(today, 14, 0),
        endTime: at(today, 15, 0), // WF-10: ends as Algebra (15:00) starts
        status: statusNow(at(today, 15, 0)),
        sessionMode: 'PHYSICAL',
        physicalLocation: 'Room 101, Main Campus Building',
      },
      tutor: 0,
      enrolments: [
        enrol(0, 1, 'lesson2_1_1', false, 'HTML structure and tags'),
        enrol(1, 1, 'lesson2_1_1', false, 'Building first webpage'),
        enrol(3, 1, 'lesson2_1_1', false, 'Introduction to HTML'),
      ],
    },
    todaySession3: {
      data: {
        title: 'Maths small group',
        description: 'Collaborative problem-solving session',
        provider: 'TEAMS',
        startTime: at(today, 15, 0),
        endTime: at(today, 16, 0),
        status: statusNow(at(today, 16, 0)),
        sessionMode: 'ONLINE',
        meetingLink: 'https://teams.microsoft.com/join/def456',
      },
      tutor: 1,
      enrolments: [
        enrol(0, 2, 'lesson3_1_1', false, 'Advanced algebraic expressions'),
        enrol(2, 2, 'lesson3_1_1', false, 'Basic algebra review'),
      ],
    },
    tomorrowSession1: {
      data: {
        title: 'Maths & English extra practice',
        description: 'Practice on the lessons from this week.',
        provider: 'TEAMS',
        startTime: at(tomorrow, 10, 0),
        endTime: at(tomorrow, 11, 30),
        status: 'SCHEDULED',
        sessionMode: 'ONLINE',
        meetingLink: 'https://teams.microsoft.com/join/tomorrow1',
      },
      tutor: 0,
      enrolments: [
        enrol(0, 0, 'lesson1_2_1', false, 'Advanced variable concepts'),
        enrol(1, 0, 'lesson1_2_1', false, 'Variable practice exercises'),
      ],
    },
    tomorrowSession2: {
      data: {
        title: 'English & Maths homework help',
        description: 'Help with this week\'s homework, at each student\'s level.',
        provider: 'ZOOM',
        startTime: at(tomorrow, 14, 0),
        endTime: at(tomorrow, 15, 30),
        status: 'SCHEDULED',
        sessionMode: 'PHYSICAL',
        physicalLocation: 'Room 205, Science Building',
      },
      tutor: 0,
      enrolments: [
        enrol(0, 1, 'lesson2_1_2', false, 'CSS layout techniques'),
        enrol(1, 1, 'lesson2_1_2', false, 'Styling basics'),
        enrol(3, 1, 'lesson2_1_2', false, 'First CSS styles'),
      ],
    },
    completedSession1: {
      data: {
        title: 'First tutoring session',
        description: 'Introductory session',
        provider: 'TEAMS',
        startTime: at(lastWeek, 10, 0),
        endTime: at(lastWeek, 11, 0),
        status: 'COMPLETED',
        sessionMode: 'ONLINE',
        meetingLink: 'https://zoom.us/j/completed1',
      },
      tutor: 0,
      enrolments: [
        enrol(0, 0, 'lesson1_1_1', true, 'Successfully completed introduction'),
        enrol(1, 0, 'lesson1_1_1', true, 'Good understanding of basics'),
      ],
    },
    completedSession2: {
      data: {
        title: 'English small group',
        description: 'Reading and writing at each student\'s level.',
        provider: 'ZOOM',
        startTime: at(yesterday, 14, 0),
        endTime: at(yesterday, 15, 30),
        status: 'COMPLETED',
        sessionMode: 'PHYSICAL',
        physicalLocation: 'Room 303, Arts Building',
      },
      tutor: 0,
      enrolments: [
        enrol(0, 1, 'lesson2_1_1', true, 'Excellent progress on HTML'),
        enrol(1, 1, 'lesson2_1_1', false, 'Needs more practice'),
        enrol(3, 1, 'lesson2_1_1', true, 'Quick learner'),
      ],
    },
    completedSession3: {
      data: {
        title: 'Maths problem-solving practice',
        description: 'Worded problems at each student\'s level.',
        provider: 'TEAMS',
        startTime: at(lastWeek, 15, 0),
        endTime: at(lastWeek, 16, 0),
        status: 'COMPLETED',
        sessionMode: 'ONLINE',
        meetingLink: 'https://teams.microsoft.com/join/completed3',
      },
      tutor: 1,
      enrolments: [
        enrol(0, 2, 'lesson3_1_1', true, 'Mastered algebraic expressions'),
        enrol(2, 2, 'lesson3_1_1', false, 'Struggled with concepts, needs follow-up'),
      ],
    },
    // Video-enabled session (Daily.co integrated)
    videoSession: {
      data: {
        title: 'Online small group (video)',
        description: 'In-built Daily.co video session with multiple students at different levels',
        provider: 'OTHER',
        startTime: at(today, 13, 0),
        endTime: at(today, 14, 0),
        status: 'SCHEDULED',
        sessionMode: 'ONLINE',
        videoProvider: 'DAILY',
        videoRoomId: 'demo-room-aetherlearn-001',
        videoRoomUrl: 'https://aetherlearn.daily.co/demo-room-aetherlearn-001',
      },
      tutor: 0,
      enrolments: [
        enrol(0, 0, 'lesson1_1_1', false, 'Working on programming fundamentals via video'),
        enrol(1, 1, 'lesson2_1_1', false, 'HTML basics via video session'),
        enrol(2, 2, 'lesson3_1_1', false, 'Algebra review via video session'),
      ],
    },
    // Completed video session (for recording demo)
    completedVideoSession: {
      data: {
        title: 'Recorded online session',
        description: 'A completed video session with a recording available',
        provider: 'OTHER',
        startTime: at(yesterday, 10, 0),
        endTime: at(yesterday, 11, 0),
        status: 'COMPLETED',
        sessionMode: 'ONLINE',
        videoProvider: 'DAILY',
        videoRoomId: 'completed-room-aetherlearn-001',
        videoRoomUrl: 'https://aetherlearn.daily.co/completed-room-aetherlearn-001',
      },
      tutor: 0,
      enrolments: [
        enrol(0, 0, 'lesson1_1_1', true, 'Great engagement in video session'),
        enrol(1, 0, 'lesson1_1_1', true, 'Good participation'),
      ],
    },
    // A back-to-back session for Tutor 1: 11:00–12:00 starts as the 10:00 Q&A ends (WF-10: no double bookings in the demo).
    programmingWorkshop: {
      data: {
        title: 'Holiday program: Maths & English',
        description: 'Straight after the 10:00 catch-up',
        provider: 'ZOOM',
        startTime: at(today, 11, 0),
        endTime: at(today, 12, 0),
        status: statusNow(at(today, 12, 0)),
        sessionMode: 'ONLINE',
      },
      tutor: 0,
      enrolments: [],
    },
  } satisfies Record<string, OneOffSession>;
  return sessions as Record<keyof typeof sessions, OneOffSession>;
}
