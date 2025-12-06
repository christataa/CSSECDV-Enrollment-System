const { query, getClient } = require('../connection');

/**
 * SectionRepository - Handles CONCRETE section operations
 * Sections are instances of courses with capacity, professor, and schedule
 */
class SectionRepository {
  /**
   * Find all sections with course info
   */
  static async findAll() {
    const result = await query(`
      SELECT s.*, c.code as course_code, c.name as course_name,
             CONCAT(u.first_name, ' ', u.last_name) as professor_name
      FROM sections s
      JOIN courses c ON s.course_id = c.id
      LEFT JOIN users u ON s.professor_id = u.id
      ORDER BY c.code, s.section_name
    `);
    return result.rows;
  }

  /**
   * Find section by ID with course info
   */
  static async findById(id) {
    const result = await query(`
      SELECT s.*, c.code as course_code, c.name as course_name,
             CONCAT(u.first_name, ' ', u.last_name) as professor_name
      FROM sections s
      JOIN courses c ON s.course_id = c.id
      LEFT JOIN users u ON s.professor_id = u.id
      WHERE s.id = $1
    `, [id]);
    return result.rows[0] || null;
  }

  /**
   * Find all sections for a course
   */
  static async findByCourseId(courseId) {
    const result = await query(`
      SELECT s.*, c.code as course_code, c.name as course_name,
             CONCAT(u.first_name, ' ', u.last_name) as professor_name
      FROM sections s
      JOIN courses c ON s.course_id = c.id
      LEFT JOIN users u ON s.professor_id = u.id
      WHERE s.course_id = $1
      ORDER BY s.section_name
    `, [courseId]);
    return result.rows;
  }

  /**
   * Find all sections taught by a professor
   */
  static async findByProfessorId(professorId) {
    const result = await query(`
      SELECT s.*, c.code as course_code, c.name as course_name,
             CONCAT(u.first_name, ' ', u.last_name) as professor_name
      FROM sections s
      JOIN courses c ON s.course_id = c.id
      LEFT JOIN users u ON s.professor_id = u.id
      WHERE s.professor_id = $1
      ORDER BY c.code, s.section_name
    `, [professorId]);
    return result.rows;
  }

  /**
   * Find sections with available capacity
   */
  static async findAvailable() {
    const result = await query(`
      SELECT s.*, c.code as course_code, c.name as course_name,
             CONCAT(u.first_name, ' ', u.last_name) as professor_name
      FROM sections s
      JOIN courses c ON s.course_id = c.id
      LEFT JOIN users u ON s.professor_id = u.id
      WHERE s.enrolled_count < s.capacity
      ORDER BY c.code, s.section_name
    `);
    return result.rows;
  }

  /**
   * Create a new section
   */
  static async create(sectionData) {
    const { course_id, section_name, professor_id, capacity = 5, schedule } = sectionData;

    const result = await query(`
      INSERT INTO sections (course_id, section_name, professor_id, capacity, schedule)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [course_id, section_name.toUpperCase(), professor_id, capacity, schedule]);

    return result.rows[0];
  }

  /**
   * Increment enrollment count (used when a student enrolls)
   * Returns the updated section or throws error if full
   */
  static async incrementEnrollment(sectionId) {
    const client = await getClient();

    try {
      await client.query('BEGIN');

      // Lock the row and check capacity
      const sectionResult = await client.query(
        'SELECT * FROM sections WHERE id = $1 FOR UPDATE',
        [sectionId]
      );

      const section = sectionResult.rows[0];

      if (!section) {
        throw new Error('Section not found');
      }

      if (section.enrolled_count >= section.capacity) {
        throw new Error('Section is full');
      }

      // Increment enrolled count
      const result = await client.query(`
        UPDATE sections SET enrolled_count = enrolled_count + 1
        WHERE id = $1
        RETURNING *
      `, [sectionId]);

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Decrement enrollment count (used when a student drops)
   */
  static async decrementEnrollment(sectionId) {
    const result = await query(`
      UPDATE sections
      SET enrolled_count = GREATEST(enrolled_count - 1, 0)
      WHERE id = $1
      RETURNING *
    `, [sectionId]);

    return result.rows[0] || null;
  }

  /**
   * Check if section has available capacity
   */
  static async hasAvailableCapacity(sectionId) {
    const result = await query(
      'SELECT enrolled_count < capacity AS has_capacity FROM sections WHERE id = $1',
      [sectionId]
    );

    return result.rows[0]?.has_capacity || false;
  }

  /**
   * Get course_id for a section
   */
  static async getCourseId(sectionId) {
    const result = await query(
      'SELECT course_id FROM sections WHERE id = $1',
      [sectionId]
    );

    return result.rows[0]?.course_id || null;
  }

  /**
   * Toggle enrollment status (open/close) for a section
   */
  static async toggleEnrollmentStatus(sectionId, isOpen) {
    const result = await query(`
      UPDATE sections
      SET is_open = $2
      WHERE id = $1
      RETURNING *
    `, [sectionId, isOpen]);

    return result.rows[0] || null;
  }

  /**
   * Check if section is open for enrollment
   */
  static async isEnrollmentOpen(sectionId) {
    const result = await query(
      'SELECT is_open FROM sections WHERE id = $1',
      [sectionId]
    );

    return result.rows[0]?.is_open || false;
  }
}

module.exports = SectionRepository;
