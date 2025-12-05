/**
 * Grade Service
 * Handles grade operations via API Gateway
 * Valid grades: 0.0, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0 (or NULL)
 */

import api from '../lib/api';

class GradeService {
  /**
   * Upload/update grade for enrollment (faculty only)
   */
  async uploadGrade(enrollmentId, grade) {
    try {
      const response = await api.post(`/grades/${enrollmentId}`, { grade });

      if (response.success) {
        return {
          success: true,
          enrollment: response.enrollment,
          message: response.message,
        };
      }

      return {
        success: false,
        error: 'Failed to upload grade',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Remove grade (set back to NULL) - faculty only
   * Allows professor to "ungrade" a student
   */
  async removeGrade(enrollmentId) {
    try {
      const response = await api.delete(`/grades/${enrollmentId}`);

      if (response.success) {
        return {
          success: true,
          enrollment: response.enrollment,
          message: response.message,
        };
      }

      return {
        success: false,
        error: 'Failed to remove grade',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get grades for a student
   */
  async getStudentGrades(studentId) {
    try {
      const response = await api.get(`/grades/student/${studentId}`);

      if (response.success) {
        return {
          success: true,
          grades: response.grades,
        };
      }

      return {
        success: false,
        grades: [],
        error: 'Failed to fetch grades',
      };
    } catch (error) {
      return {
        success: false,
        grades: [],
        error: error.message,
      };
    }
  }

  /**
   * Get all grades for a section (faculty only)
   */
  async getSectionGrades(sectionId) {
    try {
      const response = await api.get(`/grades/section/${sectionId}`);

      if (response.success) {
        return {
          success: true,
          grades: response.grades,
        };
      }

      return {
        success: false,
        grades: [],
        error: 'Failed to fetch section grades',
      };
    } catch (error) {
      return {
        success: false,
        grades: [],
        error: error.message,
      };
    }
  }
}

export default new GradeService();
