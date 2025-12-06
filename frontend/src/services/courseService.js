/**
 * Course Service
 * Handles course and section operations via API Gateway
 */

import api from '../lib/api';

class CourseService {
  // ==================== COURSE OPERATIONS (Abstract) ====================

  /**
   * Get all courses
   */
  async getAllCourses() {
    try {
      const response = await api.get('/courses');

      if (response.success) {
        return {
          success: true,
          courses: response.courses,
        };
      }

      return {
        success: false,
        courses: [],
        error: 'Failed to fetch courses',
      };
    } catch (error) {
      return {
        success: false,
        courses: [],
        error: error.message,
      };
    }
  }

  /**
   * Get course by ID
   */
  async getCourseById(courseId) {
    try {
      const response = await api.get(`/courses/${courseId}`);

      if (response.success) {
        return {
          success: true,
          course: response.course,
        };
      }

      return {
        success: false,
        error: 'Course not found',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get all sections for a course
   */
  async getCourseSections(courseId) {
    try {
      const response = await api.get(`/courses/${courseId}/sections`);

      if (response.success) {
        return {
          success: true,
          sections: response.sections,
        };
      }

      return {
        success: false,
        sections: [],
        error: 'Failed to fetch course sections',
      };
    } catch (error) {
      return {
        success: false,
        sections: [],
        error: error.message,
      };
    }
  }

  // ==================== SECTION OPERATIONS (Concrete) ====================

  /**
   * Get all sections
   */
  async getAllSections() {
    try {
      const response = await api.get('/courses/sections/all');

      if (response.success) {
        return {
          success: true,
          sections: response.sections,
        };
      }

      return {
        success: false,
        sections: [],
        error: 'Failed to fetch sections',
      };
    } catch (error) {
      return {
        success: false,
        sections: [],
        error: error.message,
      };
    }
  }

  /**
   * Get available sections (with available capacity)
   */
  async getAvailableSections() {
    try {
      const response = await api.get('/courses/sections/available');

      if (response.success) {
        return {
          success: true,
          sections: response.sections,
        };
      }

      return {
        success: false,
        sections: [],
        error: 'Failed to fetch available sections',
      };
    } catch (error) {
      return {
        success: false,
        sections: [],
        error: error.message,
      };
    }
  }

  /**
   * Get section by ID
   */
  async getSectionById(sectionId) {
    try {
      const response = await api.get(`/courses/sections/${sectionId}`);

      if (response.success) {
        return {
          success: true,
          section: response.section,
        };
      }

      return {
        success: false,
        error: 'Section not found',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get sections taught by a professor
   */
  async getSectionsByProfessor(professorId) {
    try {
      const response = await api.get(`/courses/sections/professor/${professorId}`);

      if (response.success) {
        return {
          success: true,
          sections: response.sections,
        };
      }

      return {
        success: false,
        sections: [],
        error: 'Failed to fetch professor sections',
      };
    } catch (error) {
      return {
        success: false,
        sections: [],
        error: error.message,
      };
    }
  }

  /**
   * Toggle enrollment status for a section (faculty only)
   */
  async toggleSectionEnrollment(sectionId, isOpen) {
    try {
      const response = await api.put(`/courses/sections/${sectionId}/toggle-enrollment`, {
        is_open: isOpen,
      });

      if (response.success) {
        return {
          success: true,
          section: response.section,
          message: response.message,
        };
      }

      return {
        success: false,
        error: response.error || 'Failed to toggle enrollment status',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export default new CourseService();
