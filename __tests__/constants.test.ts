import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  CURRENT_SEMESTER,
  NEXT_SEMESTER,
  INSTRUCTOR_APPS_DUE_DATE,
  INSTRUCTOR_APPS_OPEN_DATE,
  PARENT_ORIENTATION_DATE,
  REGISTRATION_ENDS_DATE,
  REGISTRATION_OPEN_DATE,
  SEMESTER_END_DATE,
  SEMESTER_START_DATE,
  STUDENT_ORIENTATION_DATE,
  formatDate,
  semesterDates,
} from '@/lib/constants';
import { readFileSync, readdirSync } from 'fs';
import path from 'path';

// `lib/semesterDates.json` is hand-copied from the admin repo at each semester rollover (see
// "Adding a New Semester" in that repo's README). These assertions mirror the admin repo's
// `__tests__/collections.test.ts` so a malformed date or a missing/renamed field fails loudly
// here at `yarn test` time rather than silently rendering "Invalid Date" on the live site.
describe('semesterDates.json', () => {
  const dateEntries = (Object.entries(semesterDates) as Array<[string, string]>).filter(
    ([field]) => field !== 'instructorOrientationLink' && field !== 'instructorOrientationTime'
  );

  it('has exactly the fields the admin and portal repos define', () => {
    expect(Object.keys(semesterDates).sort()).toEqual(
      [
        'classesEnd',
        'classesStart',
        'instructorOrientation',
        'instructorOrientationLink',
        'instructorOrientationTime',
        'interviewsEnd',
        'interviewsStart',
        'newInstructorAppsDue',
        'newInstructorAppsOpen',
        'parentOrientation',
        'registrationsDue',
        'registrationsOpen',
        'returningInstructorAppsDue',
        'returningInstructorAppsOpen',
        'studentOrientation',
      ].sort()
    );
  });

  it.each(dateEntries)('%s is a valid MM/DD/YY date', (_field, value) => {
    expect(value).toMatch(/^\d{2}\/\d{2}\/\d{2}$/);
    expect(new Date(value).toString()).not.toBe('Invalid Date');
  });

  // Every field describes a single semester, so a stray year is a copy/paste slip.
  it('has every date in the same year', () => {
    const years = new Set(dateEntries.map(([, value]) => value.slice(-2)));
    expect(years.size).toBe(1);
  });

  it('instructorOrientationLink is a valid URL', () => {
    expect(semesterDates.instructorOrientationLink).toMatch(/^https:\/\//);
    expect(() => new URL(semesterDates.instructorOrientationLink)).not.toThrow();
  });

  it('instructorOrientationTime is a valid 24-hour HH:mm time', () => {
    expect(semesterDates.instructorOrientationTime).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
  });

  it('orders the semester milestones sensibly', () => {
    expect(REGISTRATION_OPEN_DATE.getTime()).toBeLessThan(REGISTRATION_ENDS_DATE.getTime());
    expect(INSTRUCTOR_APPS_OPEN_DATE.getTime()).toBeLessThan(INSTRUCTOR_APPS_DUE_DATE.getTime());
    expect(SEMESTER_START_DATE.getTime()).toBeLessThan(SEMESTER_END_DATE.getTime());
    expect(INSTRUCTOR_APPS_DUE_DATE.getTime()).toBeLessThanOrEqual(SEMESTER_START_DATE.getTime());
  });
});

describe('derived date constants', () => {
  it('read the JSON field each one names', () => {
    expect(SEMESTER_START_DATE).toEqual(new Date(semesterDates.classesStart));
    expect(SEMESTER_END_DATE).toEqual(new Date(semesterDates.classesEnd));
    expect(REGISTRATION_OPEN_DATE).toEqual(new Date(semesterDates.registrationsOpen));
    expect(REGISTRATION_ENDS_DATE).toEqual(new Date(semesterDates.registrationsDue));
    expect(STUDENT_ORIENTATION_DATE).toEqual(new Date(semesterDates.studentOrientation));
    expect(PARENT_ORIENTATION_DATE).toEqual(new Date(semesterDates.parentOrientation));
    expect(INSTRUCTOR_APPS_OPEN_DATE).toEqual(new Date(semesterDates.newInstructorAppsOpen));
    expect(INSTRUCTOR_APPS_DUE_DATE).toEqual(new Date(semesterDates.newInstructorAppsDue));
  });
});

describe('CURRENT_SEMESTER', () => {
  // It labels the dates in semesterDates.json, so it has to be read out of those dates rather
  // than off today's calendar - otherwise the label and the date beside it in a sentence can
  // name different semesters.
  it('names the semester that classesStart falls in', () => {
    expect(CURRENT_SEMESTER).toBe(SEMESTER_START_DATE.getMonth() >= 6 ? 'Fall' : 'Spring');
  });

  it('is one of the two season labels the prose interpolates', () => {
    expect(['Fall', 'Spring']).toContain(CURRENT_SEMESTER);
  });

  // Real rollovers to date: Spring26 started 03/15/26, Fall26 starts 09/27/26 - months of margin
  // on either side of the July split, so a shifted start date can't flip the label.
  it.each([
    ['03/15/26', 'Spring'],
    ['09/27/26', 'Fall'],
  ])('classifies a %s start as the %s semester', (classesStart, expected) => {
    expect(new Date(classesStart).getMonth() >= 6 ? 'Fall' : 'Spring').toBe(expected);
  });
});

describe('NEXT_SEMESTER', () => {
  it('is the season after CURRENT_SEMESTER', () => {
    expect(NEXT_SEMESTER).toBe(CURRENT_SEMESTER === 'Fall' ? 'Spring' : 'Fall');
  });
});

// The phases exist so a page can render one message per state without gaps or overlaps. These
// walk a whole calendar year against both real semesters gbSTEM has run, because the Fall 2026
// dates hide the interesting case: registration closes the same day classes start, so the
// "registration closed, classes not started yet" phase is empty there and only shows up against
// Spring 2026, where those dates are a week apart.
describe('semesterPhaseOn', () => {
  const FALL_26 = {
    classesEnd: '12/20/26',
    classesStart: '09/27/26',
    instructorOrientation: '09/20/26',
    newInstructorAppsDue: '09/18/26',
    newInstructorAppsOpen: '08/05/26',
    parentOrientation: '09/20/26',
    registrationsDue: '09/27/26',
    registrationsOpen: '08/05/26',
    returningInstructorAppsDue: '09/18/26',
    returningInstructorAppsOpen: '08/05/26',
    studentOrientation: '09/20/26',
  };
  const SPRING_26 = {
    ...FALL_26,
    classesEnd: '06/13/26',
    classesStart: '03/15/26',
    newInstructorAppsDue: '03/05/26',
    newInstructorAppsOpen: '02/01/26',
    registrationsDue: '03/08/26',
    registrationsOpen: '01/31/26',
  };

  async function walkTheYear(dates: typeof FALL_26) {
    vi.resetModules();
    vi.doMock('@/lib/semesterDates.json', () => ({ default: dates }));
    const { semesterPhaseOn } = await import('@/lib/constants');
    const days: Array<{ date: Date; phase: string }> = [];
    for (const d = new Date('01/01/26'); d <= new Date('12/31/26'); d.setDate(d.getDate() + 1)) {
      const date = new Date(d);
      days.push({ date, phase: semesterPhaseOn(date) });
    }
    return days;
  }

  afterEach(() => {
    vi.resetModules();
    vi.doUnmock('@/lib/semesterDates.json');
  });

  const PHASES = [
    'before-registration',
    'registration-open',
    'registration-closed',
    'classes-in-progress',
    'semester-over',
  ];

  it.each([
    ['Fall 2026', FALL_26],
    ['Spring 2026', SPRING_26],
  ])('gives every day of %s exactly one known phase', async (_name, dates) => {
    const days = await walkTheYear(dates);
    expect(days).toHaveLength(365);
    for (const { phase } of days) {
      expect(PHASES).toContain(phase);
    }
  });

  it.each([
    ['Fall 2026', FALL_26],
    ['Spring 2026', SPRING_26],
  ])('never contradicts the dates it was given, across %s', async (_name, dates) => {
    for (const { date, phase } of await walkTheYear(dates)) {
      const on = (field: keyof typeof dates) => new Date(dates[field]);
      // A lookup table dispatched unconditionally (rather than a switch) so every
      // iteration's expect() call actually runs - a naked switch/case around
      // expect() can't prove it isn't silently skipping an untested phase.
      const assertBounds: Record<string, () => void> = {
        'before-registration': () =>
          expect(date.getTime()).toBeLessThan(on('registrationsOpen').getTime()),
        'registration-open': () => {
          expect(date.getTime()).toBeGreaterThanOrEqual(on('registrationsOpen').getTime());
          expect(date.getTime()).toBeLessThanOrEqual(on('registrationsDue').getTime());
        },
        'registration-closed': () => {
          expect(date.getTime()).toBeGreaterThan(on('registrationsDue').getTime());
          expect(date.getTime()).toBeLessThan(on('classesStart').getTime());
        },
        'classes-in-progress': () => {
          expect(date.getTime()).toBeGreaterThanOrEqual(on('classesStart').getTime());
          expect(date.getTime()).toBeLessThanOrEqual(on('classesEnd').getTime());
        },
        'semester-over': () => expect(date.getTime()).toBeGreaterThan(on('classesEnd').getTime()),
      };
      assertBounds[phase]();
    }
  });

  // The regression this whole type exists for: six days that previously matched no condition at
  // all and rendered an empty alert box on the home page.
  it('covers the Spring 2026 gap between registration closing and classes starting', async () => {
    const days = await walkTheYear(SPRING_26);
    const gap = days.filter(({ phase }) => phase === 'registration-closed');
    expect(gap.map(({ date }) => date.toLocaleDateString('en-US'))).toEqual([
      '3/9/2026',
      '3/10/2026',
      '3/11/2026',
      '3/12/2026',
      '3/13/2026',
      '3/14/2026',
    ]);
  });

  // The other half: Fall 2026's registration deadline falls on the first day of classes, which
  // used to satisfy both the "register by" and "semester underway" conditions at once.
  it('picks registration-open, not classes-in-progress, on Fall 2026 boundary day', async () => {
    const days = await walkTheYear(FALL_26);
    const boundary = days.find(({ date }) => date.toLocaleDateString('en-US') === '9/27/2026');
    expect(boundary?.phase).toBe('registration-open');
  });
});

describe('formatDate', () => {
  it('renders a MM/DD/YY date as long-form prose', () => {
    expect(formatDate(new Date('09/27/26'))).toBe('September 27, 2026');
  });
});

describe('semesterStatusOn / currentSemesterStatus', () => {
  const FALL_26 = {
    classesEnd: '12/20/26',
    classesStart: '09/27/26',
    instructorOrientation: '09/20/26',
    newInstructorAppsDue: '09/18/26',
    newInstructorAppsOpen: '08/05/26',
    parentOrientation: '09/20/26',
    registrationsDue: '09/27/26',
    registrationsOpen: '08/05/26',
    returningInstructorAppsDue: '09/18/26',
    returningInstructorAppsOpen: '08/05/26',
    studentOrientation: '09/20/26',
  };

  async function loadWithFall26() {
    vi.resetModules();
    vi.doMock('@/lib/semesterDates.json', () => ({ default: FALL_26 }));
    return import('@/lib/constants');
  }

  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
    vi.doUnmock('@/lib/semesterDates.json');
  });

  it('agrees with semesterPhaseOn on every day of the year', async () => {
    const { semesterStatusOn, semesterPhaseOn } = await loadWithFall26();

    for (const d = new Date('01/01/26'); d <= new Date('12/31/26'); d.setDate(d.getDate() + 1)) {
      const date = new Date(d);
      const status = semesterStatusOn(date);

      expect(status.phase).toBe(semesterPhaseOn(date));
      expect(status.semesterIsOver).toBe(status.phase === 'semester-over');
      // The booleans can overlap other phases by design (see lib/constants.ts), so these are
      // one-directional implications, not a full equality with `phase`.
      expect(status.phase !== 'registration-open' || status.registrationOpen).toBe(true);
      expect(status.phase !== 'before-registration' || status.registrationNotYetOpen).toBe(true);
    }
  });

  /**
   * The regression this whole shape exists for. These values used to be module-scope consts, so
   * they were computed once per process - at build time for a statically prerendered page - and
   * the site then served that answer until someone redeployed. Loading the module *once* and
   * asking it three times across two phase boundaries is what proves the answer follows the
   * clock rather than the deploy. If someone reverts these to `export const X = new Date() > ...`,
   * this fails.
   */
  it('answers from the clock at call time, not from module load', async () => {
    const { currentSemesterStatus } = await loadWithFall26();
    vi.useFakeTimers();

    vi.setSystemTime(new Date('08/04/26'));
    expect(currentSemesterStatus().phase).toBe('before-registration');
    expect(currentSemesterStatus().registrationOpen).toBe(false);

    vi.setSystemTime(new Date('09/01/26'));
    expect(currentSemesterStatus().phase).toBe('registration-open');
    expect(currentSemesterStatus().registrationOpen).toBe(true);

    vi.setSystemTime(new Date('12/21/26'));
    expect(currentSemesterStatus().phase).toBe('semester-over');
    expect(currentSemesterStatus().semesterIsOver).toBe(true);
  });
});

/**
 * Every external destination the site shares with the portal is declared once, here. That was not
 * true until recently and the cost was not theoretical: `components/ClassPage.tsx` carried a
 * `forms.gle` shortlink that resolved to the very same Google Form as `MAILING_LIST_FORM_LINK`,
 * so the site had two spellings of one link and nobody grepping for the constant would have found
 * the other. `components/home/HeroSection.tsx` likewise wrote out `portal.gbstem.org/signup`
 * inline beside a `GBSTEM_SIGNUP` that already held it.
 *
 * This walks the real source tree rather than trusting a convention, because the convention is
 * exactly what failed. It is deliberately narrow: it looks for the *hosts* we centralize, so a
 * new page copying any of these links in by hand fails `yarn test` with the file named.
 */
describe('centralized link constants', () => {
  const readSource = (dir: string): Array<[string, string]> =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return readSource(full);
      if (!/\.tsx?$/.test(entry.name)) return [];
      return [[path.relative(process.cwd(), full), readFileSync(full, 'utf8')] as [string, string]];
    });

  const sources = [
    ...readSource(path.join(process.cwd(), 'app')),
    ...readSource(path.join(process.cwd(), 'components')),
  ];

  it('reads the tree it means to check', () => {
    // A typo'd path would make every assertion below vacuously pass.
    expect(sources.length).toBeGreaterThan(20);
    expect(sources.map(([file]) => file)).toContain(path.join('components', 'RegisterButton.tsx'));
  });

  it.each([
    ['portal.gbstem.org', 'GBSTEM_SIGNUP or GBSTEM_PORTAL'],
    ['docs.google.com/forms', 'MAILING_LIST_FORM_LINK'],
    // The retired shortlink for the mailing-list form. Nothing should reintroduce a second
    // spelling of a link we already have a constant for.
    ['forms.gle', 'MAILING_LIST_FORM_LINK'],
    ['myspreadshop.com', 'GBSTEM_SHOP'],
    // This one had drifted into two spellings, and only one of them answered 200 - the other
    // cost a donor a redirect on the way to giving us money. Worth failing loudly over.
    ['paypal.com', 'GBSTEM_DONATE or a GIVING_CAMPAIGN_* URL'],
  ])('has no page or component writing %s inline', (host, constant) => {
    const offenders = sources
      // A comment explaining the history is not a link; only flag it where it could be an href.
      .filter(([, source]) =>
        source.split('\n').some((line) => line.includes(host) && !line.trimStart().startsWith('*'))
      )
      .map(([file]) => `${file} should use ${constant} from @/lib/constants`);
    expect(offenders).toEqual([]);
  });
});
