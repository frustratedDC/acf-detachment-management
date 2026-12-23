/**
 * Star-level courses.
 * Courses a cadet attends externally — they have no syllabus lessons.
 * Attendance is recorded on PersonnelManager.CompletedCourses (array of course codes)
 * and ticked by an instructor from Bulk Progress Entry.
 */
export const STAR_LEVEL_COURSES = {
  '3 Star': [
    // Attended during 3 Star, but not a gate on promotion into 3 Star
    { Code: 'JCIC', Name: 'Junior Cadet Instructor Course', IsMandatory: false },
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

export function holdsInstructorCourse(cadet) {
  return (cadet?.CompletedCourses || []).some(code => INSTRUCTOR_COURSE_CODES.includes(code));
}