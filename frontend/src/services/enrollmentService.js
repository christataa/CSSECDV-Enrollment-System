/**
 * Enrollment Service
 * Handles enrollment operations via API Gateway
 * Enrollments now link students to SECTIONS (not courses directly)
 */

import api from '../lib/api';

class EnrollmentService {
  /**
   * Enroll student in a SECTION
   */
  async enrollInSection(sectionId) {
    try {
      const response = await api.post('/enrollments', { sectionId });

      if (response.success) {
        return {
          success: true,
          enrollment: response.enrollment,
          message: response.message,
        };
      }

      return {
        success: false,
        error: 'Enrollment failed',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Unenroll student from section (drop)
   * Only allowed if grade is NULL
   */
  async unenrollStudent(enrollmentId) {
    try {
      const response = await api.delete(`/enrollments/${enrollmentId}`);

      if (response.success) {
        return {
          success: true,
          message: response.message,
        };
      }

      return {
        success: false,
        error: 'Failed to drop course',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get enrollments for a student
   */
  async getStudentEnrollments(studentId) {
    try {
      const response = await api.get(`/enrollments/student/${studentId}`);

      if (response.success) {
        return {
          success: true,
          enrollments: response.enrollments,
        };
      }

      return {
        success: false,
        enrollments: [],
        error: 'Failed to fetch enrollments',
      };
    } catch (error) {
      return {
        success: false,
        enrollments: [],
        error: error.message,
      };
    }
  }

  /**
   * Check if student has history with a course (for UI)
   * Returns whether student can enroll in sections of this course
   */
  async checkCourseHistory(courseId) {
    try {
      const response = await api.get(`/enrollments/check/${courseId}`);

      if (response.success) {
        return {
          success: true,
          hasRecord: response.hasRecord,
          isActive: response.isActive,
          isGraded: response.isGraded,
          enrollment: response.enrollment,
        };
      }

      return {
        success: false,
        error: 'Failed to check course history',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export default new EnrollmentService();
