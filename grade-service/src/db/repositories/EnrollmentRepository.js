const { query, getClient } = require('../connection');

/**
 * EnrollmentRepository - Handles enrollment operations
 * Enrollments link students to SECTIONS (not courses directly)
 *
 * Business Rules:
 * - One-Record-Per-Course: Student can only have ONE enrollment per course code EVER
 * - Unenrollment: Only allowed if grade=NULL (deletes the row entirely)
 * - Grading: NULL or 0.0, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0
 * - Ungrading: Professor can change grade back to NULL
 */
class EnrollmentRepository {
  /**
   * Find all enrollments
   */
  static async findAll() {
    const result = await query('SELECT * FROM enrollments ORDER BY enrolled_at DESC');
    return result.rows;
  }

  /**
   * Find enrollment by ID
   */
  static async findById(id) {
    const result = await query('SELECT * FROM enrollments WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  /**
   * Find enrollments by student ID
   */
  static async findByStudentId(studentId) {
    const result = await query(
      'SELECT * FROM enrollments WHERE student_id = $1 ORDER BY enrolled_at DESC',
      [studentId]
    );
    return result.rows;
  }

  /**
   * Find enrollments by section ID
   */
  static async findBySectionId(sectionId) {
    const result = await query(
      'SELECT * FROM enrollments WHERE section_id = $1 ORDER BY enrolled_at DESC',
      [sectionId]
    );
    return result.rows;
  }

  /**
   * Find enrollment by student and section
   */
  static async findByStudentAndSection(studentId, sectionId) {
    const result = await query(
      'SELECT * FROM enrollments WHERE student_id = $1 AND section_id = $2',
      [studentId, sectionId]
    );
    return result.rows[0] || null;
  }

  /**
   * Check if student has any enrollment record for a course
   * This is used for the one-record-per-course rule
   * Returns: { hasRecord, isActive (grade=NULL), isGraded (grade!=NULL), enrollment }
   */
  static async checkStudentCourseHistory(studentId, courseId, getSectionsByCourse) {
    // Get all sections for the course
    const sections = await getSectionsByCourse(courseId);

    if (!sections || sections.length === 0) {
      return { hasRecord: false, isActive: false, isGraded: false, enrollment: null };
    }

    const sectionIds = sections.map(s => s.id);

    // Check if student has enrollment in any section of this course
    const result = await query(
      `SELECT * FROM enrollments
       WHERE student_id = $1 AND section_id = ANY($2)
       LIMIT 1`,
      [studentId, sectionIds]
    );

    if (result.rows.length === 0) {
      return { hasRecord: false, isActive: false, isGraded: false, enrollment: null };
    }

    const enrollment = result.rows[0];
    return {
      hasRecord: true,
      isActive: enrollment.grade === null,
      isGraded: enrollment.grade !== null,
      enrollment
    };
  }

  /**
   * Create new enrollment
   * Links student to a SECTION (not course)
   */
  static async create(studentId, sectionId) {
    const result = await query(
      `INSERT INTO enrollments (student_id, section_id)
       VALUES ($1, $2)
       RETURNING *`,
      [studentId, sectionId]
    );

    return result.rows[0];
  }

  /**
   * Upload/update grade for an enrollment
   * Valid grades: 0.0, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0
   */
  static async updateGrade(id, grade) {
    const result = await query(
      `UPDATE enrollments SET grade = $1
       WHERE id = $2
       RETURNING *`,
      [grade, id]
    );

    return result.rows[0] || null;
  }

  /**
   * Remove grade (set back to NULL) - "Ungrade"
   * This allows professor to reset a grade
   */
  static async removeGrade(id) {
    const result = await query(
      `UPDATE enrollments SET grade = NULL, graded_at = NULL
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    return result.rows[0] || null;
  }

  /**
   * Delete enrollment (drop course)
   * Only allowed if grade is NULL
   * Returns: { success, message, enrollment }
   */
  static async delete(id) {
    const client = await getClient();

    try {
      await client.query('BEGIN');

      // Check if enrollment exists and has no grade
      const checkResult = await client.query(
        'SELECT * FROM enrollments WHERE id = $1 FOR UPDATE',
        [id]
      );

      const enrollment = checkResult.rows[0];

      if (!enrollment) {
        await client.query('ROLLBACK');
        return { success: false, message: 'Enrollment not found', enrollment: null };
      }

      if (enrollment.grade !== null) {
        await client.query('ROLLBACK');
        return { success: false, message: 'Cannot unenroll from a graded course', enrollment };
      }

      // Delete the enrollment
      await client.query('DELETE FROM enrollments WHERE id = $1', [id]);

      await client.query('COMMIT');
      return { success: true, message: 'Enrollment deleted', enrollment };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get grades for a student (enrollments with grades)
   */
  static async getStudentGrades(studentId) {
    const result = await query(
      `SELECT * FROM enrollments
       WHERE student_id = $1
       ORDER BY enrolled_at DESC`,
      [studentId]
    );

    return result.rows;
  }

  /**
   * Get grades for a section (enrollments with grades)
   */
  static async getSectionGrades(sectionId) {
    const result = await query(
      `SELECT * FROM enrollments
       WHERE section_id = $1
       ORDER BY grade DESC NULLS LAST`,
      [sectionId]
    );

    return result.rows;
  }

  /**
   * Check if student is enrolled in a specific section
   */
  static async isEnrolledInSection(studentId, sectionId) {
    const result = await query(
      `SELECT id FROM enrollments WHERE student_id = $1 AND section_id = $2`,
      [studentId, sectionId]
    );

    return result.rows.length > 0;
  }

  /**
   * Get enrollment count for a section
   */
  static async getEnrollmentCount(sectionId) {
    const result = await query(
      `SELECT COUNT(*) as count FROM enrollments WHERE section_id = $1`,
      [sectionId]
    );

    return parseInt(result.rows[0].count);
  }

  /**
   * Get grade statistics for a student
   */
  static async getStudentGradeStats(studentId) {
    const result = await query(
      `SELECT
         COUNT(*) as total_courses,
         COUNT(CASE WHEN grade IS NOT NULL THEN 1 END) as graded_courses,
         ROUND(AVG(grade), 2) as average_grade,
         MAX(grade) as highest_grade,
         MIN(grade) as lowest_grade
       FROM enrollments
       WHERE student_id = $1`,
      [studentId]
    );

    return result.rows[0];
  }

  /**
   * Get grade statistics for a section
   */
  static async getSectionGradeStats(sectionId) {
    const result = await query(
      `SELECT
         COUNT(*) as total_students,
         COUNT(CASE WHEN grade IS NOT NULL THEN 1 END) as graded_students,
         ROUND(AVG(grade), 2) as average_grade,
         MAX(grade) as highest_grade,
         MIN(grade) as lowest_grade
       FROM enrollments
       WHERE section_id = $1`,
      [sectionId]
    );

    return result.rows[0];
  }
}

module.exports = EnrollmentRepository;
