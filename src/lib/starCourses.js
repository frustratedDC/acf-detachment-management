/**
 * Star-level courses.
 * Courses a cadet attends externally — they have no syllabus lessons.
 * Attendance is recorded on PersonnelManager.CompletedCourses (array of course codes)
 * and ticked by an instructor from Bulk Progress Entry.
 */
export const STAR_LEVEL_COURSES = {
  '3 Star': [
    { Code: 'JCIC', Name: 'Junior Cadet Instructor Course', IsMandatory: true },
  ],
  '4 Star': [
    { Code: 'SCIC', Name: 'Senior Cadet Instructor Course', IsMandatory: false, Requires: 'JCIC' },
  ],
};

/** Star levels that carry courses */
export const COURSE_LEVELS = Object.keys(STAR_LEVEL_COURSES);

export function coursesForLevel(starLevel) {
  return STAR_LEVEL_COURSES[starLevel] || [];
}

export function hasCompletedCourse(cadet, code) {
  return (cadet?.CompletedCourses || []).includes(code);
}

/** Holding either of these courses makes a cadet a Cadet Instructor (AccessLevel 2) */
export const INSTRUCTOR_COURSE_CODES = ['JCIC', 'SCIC'];
export const INSTRUCTOR_ACCESS_LEVEL = 2;

/**
 * Mandatory courses for a star level the cadet has not yet attended.
 * A cadet cannot be promoted out of a level until these are held (e.g. JCIC to leave 3 Star).
 */
export function missingMandatoryCourses(cadet, starLevel) {
  return coursesForLevel(starLevel)
    .filter(c => c.IsMandatory && !hasCompletedCourse(cadet, c.Code))
    .map(c => c.Code);
}

export function holdsInstructorCourse(cadet) {
  return (cadet?.CompletedCourses || []).some(code => INSTRUCTOR_COURSE_CODES.includes(code));
}