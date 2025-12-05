const { query } = require('../connection');
const bcrypt = require('bcryptjs');

class UserRepository {
  /**
   * Find all users
   * @returns {Promise<Array>}
   */
  static async findAll() {
    const result = await query('SELECT * FROM users ORDER BY id');
    return result.rows;
  }

  /**
   * Find user by ID
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  static async findById(id) {
    const result = await query('SELECT * FROM users WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  /**
   * Find user by username
   * @param {string} username
   * @returns {Promise<Object|null>}
   */
  static async findByUsername(username) {
    const result = await query('SELECT * FROM users WHERE username = $1', [username]);
    return result.rows[0] || null;
  }

  /**
   * Find user by email
   * @param {string} email
   * @returns {Promise<Object|null>}
   */
  static async findByEmail(email) {
    const result = await query('SELECT * FROM users WHERE email = $1', [email]);
    return result.rows[0] || null;
  }

  /**
   * Authenticate user with username and password
   * @param {string} username
   * @param {string} password
   * @returns {Promise<Object|null>}
   */
  static async authenticate(username, password) {
    const user = await this.findByUsername(username);

    if (!user) {
      return null;
    }

    // Compare password with hashed password
    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      return null;
    }

    // Return user without password hash
    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Create a new user
   * @param {Object} userData
   * @param {string} userData.username
   * @param {string} userData.password - Plain text password (will be hashed)
   * @param {string} userData.role - 'student' or 'faculty'
   * @param {string} [userData.first_name]
   * @param {string} [userData.last_name]
   * @param {string} [userData.email]
   * @returns {Promise<Object>}
   */
  static async create(userData) {
    const { username, password, role, first_name, last_name, email } = userData;

    // Hash the password
    const password_hash = await bcrypt.hash(password, 10);

    const result = await query(
      `INSERT INTO users (username, password_hash, role, first_name, last_name, email)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, username, role, first_name, last_name, email, created_at, updated_at`,
      [username, password_hash, role, first_name, last_name, email]
    );

    return result.rows[0];
  }

  /**
   * Update user data
   * @param {number} id
   * @param {Object} userData
   * @returns {Promise<Object|null>}
   */
  static async update(id, userData) {
    const { first_name, last_name, email, password } = userData;

    let updateFields = [];
    let params = [];
    let paramCount = 1;

    if (first_name !== undefined) {
      updateFields.push(`first_name = $${paramCount++}`);
      params.push(first_name);
    }

    if (last_name !== undefined) {
      updateFields.push(`last_name = $${paramCount++}`);
      params.push(last_name);
    }

    if (email !== undefined) {
      updateFields.push(`email = $${paramCount++}`);
      params.push(email);
    }

    if (password !== undefined) {
      const password_hash = await bcrypt.hash(password, 10);
      updateFields.push(`password_hash = $${paramCount++}`);
      params.push(password_hash);
    }

    if (updateFields.length === 0) {
      return await this.findById(id);
    }

    params.push(id);

    const result = await query(
      `UPDATE users SET ${updateFields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING id, username, role, first_name, last_name, email, created_at, updated_at`,
      params
    );

    return result.rows[0] || null;
  }

  /**
   * Delete user by ID
   * @param {number} id
   * @returns {Promise<boolean>}
   */
  static async delete(id) {
    const result = await query('DELETE FROM users WHERE id = $1', [id]);
    return result.rowCount > 0;
  }

  /**
   * Find users by role
   * @param {string} role - 'student' or 'faculty'
   * @returns {Promise<Array>}
   */
  static async findByRole(role) {
    const result = await query(
      'SELECT id, username, role, first_name, last_name, email, created_at FROM users WHERE role = $1',
      [role]
    );
    return result.rows;
  }

  /**
   * Store refresh token
   * @param {number} userId
   * @param {string} refreshToken
   * @param {Date} expiresAt
   * @returns {Promise<Object>}
   */
  static async storeRefreshToken(userId, refreshToken, expiresAt) {
    // Hash the refresh token before storing
    const token_hash = await bcrypt.hash(refreshToken, 10);

    const result = await query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)
       RETURNING id, user_id, expires_at, created_at`,
      [userId, token_hash, expiresAt]
    );

    return result.rows[0];
  }

  /**
   * Validate refresh token
   * @param {number} userId
   * @param {string} refreshToken
   * @returns {Promise<boolean>}
   */
  static async validateRefreshToken(userId, refreshToken) {
    const result = await query(
      `SELECT token_hash FROM refresh_tokens
       WHERE user_id = $1
       AND expires_at > NOW()
       AND revoked = FALSE
       ORDER BY created_at DESC`,
      [userId]
    );

    for (const row of result.rows) {
      const isValid = await bcrypt.compare(refreshToken, row.token_hash);
      if (isValid) {
        return true;
      }
    }

    return false;
  }

  /**
   * Revoke refresh token
   * @param {number} userId
   * @param {string} refreshToken
   * @returns {Promise<boolean>}
   */
  static async revokeRefreshToken(userId, refreshToken) {
    const result = await query(
      `SELECT id, token_hash FROM refresh_tokens
       WHERE user_id = $1
       AND revoked = FALSE`,
      [userId]
    );

    for (const row of result.rows) {
      const isValid = await bcrypt.compare(refreshToken, row.token_hash);
      if (isValid) {
        await query(
          `UPDATE refresh_tokens
           SET revoked = TRUE, revoked_at = NOW()
           WHERE id = $1`,
          [row.id]
        );
        return true;
      }
    }

    return false;
  }

  /**
   * Revoke all refresh tokens for a user
   * @param {number} userId
   * @returns {Promise<number>} Number of tokens revoked
   */
  static async revokeAllRefreshTokens(userId) {
    const result = await query(
      `UPDATE refresh_tokens
       SET revoked = TRUE, revoked_at = NOW()
       WHERE user_id = $1 AND revoked = FALSE`,
      [userId]
    );

    return result.rowCount;
  }

  /**
   * Clean up expired refresh tokens
   * @returns {Promise<number>} Number of tokens deleted
   */
  static async cleanupExpiredTokens() {
    const result = await query(
      `DELETE FROM refresh_tokens WHERE expires_at < NOW()`
    );

    return result.rowCount;
  }
}

module.exports = UserRepository;
