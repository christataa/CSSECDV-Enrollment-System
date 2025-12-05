const { query } = require('../connection');

/**
 * CourseRepository - Handles ABSTRACT course operations
 * Courses are just definitions (code, name, description)
 * Sections handle the concrete instances with capacity and professors
 */
class CourseRepository {
  /**
   * Find all courses
   */
  static async findAll() {
    const result = await query('SELECT * FROM courses ORDER BY code');
    return result.rows;
  }

  /**
   * Find course by ID
   */
  static async findById(id) {
    const result = await query('SELECT * FROM courses WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  /**
   * Find course by code
   */
  static async findByCode(code) {
    const result = await query('SELECT * FROM courses WHERE code = $1', [code]);
    return result.rows[0] || null;
  }

  /**
   * Create a new course
   */
  static async create(courseData) {
    const { code, name, description } = courseData;

    const result = await query(
      `INSERT INTO courses (code, name, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [code, name, description]
    );

    return result.rows[0];
  }

  /**
   * Update course data
   */
  static async update(id, courseData) {
    const { name, description } = courseData;

    let updateFields = [];
    let params = [];
    let paramCount = 1;

    if (name !== undefined) {
      updateFields.push(`name = $${paramCount++}`);
      params.push(name);
    }

    if (description !== undefined) {
      updateFields.push(`description = $${paramCount++}`);
      params.push(description);
    }

    if (updateFields.length === 0) {
      return await this.findById(id);
    }

    params.push(id);

    const result = await query(
      `UPDATE courses SET ${updateFields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      params
    );

    return result.rows[0] || null;
  }

  /**
   * Delete course by ID
   */
  static async delete(id) {
    const result = await query('DELETE FROM courses WHERE id = $1', [id]);
    return result.rowCount > 0;
  }
}

module.exports = CourseRepository;
