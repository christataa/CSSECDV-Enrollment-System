const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const path = require('path');
const CourseRepository = require('./db/repositories/CourseRepository');
const SectionRepository = require('./db/repositories/SectionRepository');

// Load proto file
const PROTO_PATH = '/proto/course.proto';
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const courseProto = grpc.loadPackageDefinition(packageDefinition);

/**
 * Helper to format course for gRPC response
 */
function formatCourse(course) {
  return {
    id: course.id,
    code: course.code,
    name: course.name,
    description: course.description || '',
  };
}

/**
 * Helper to format section for gRPC response
 */
function formatSection(section) {
  return {
    id: section.id,
    course_id: section.course_id,
    course_code: section.course_code || '',
    course_name: section.course_name || '',
    section_name: section.section_name,
    professor_id: section.professor_id,
    professor_name: section.professor_name || '',
    capacity: section.capacity,
    enrolled_count: section.enrolled_count,
    schedule: section.schedule || '',
    is_open: section.is_open !== false, // Default to true if not set
  };
}

/**
 * gRPC Service Implementation
 */
const courseServiceImpl = {
  // ==================== COURSE OPERATIONS (Abstract) ====================

  /**
   * GetAllCourses - Retrieve all courses
   */
  async GetAllCourses(call, callback) {
    try {
      console.log('[Course] GetAllCourses request');
      const courses = await CourseRepository.findAll();
      callback(null, { courses: courses.map(formatCourse) });
    } catch (error) {
      console.error('[Course] GetAllCourses error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  /**
   * GetCourseById - Get course by ID
   */
  async GetCourseById(call, callback) {
    try {
      const { course_id } = call.request;

      if (!course_id) {
        return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'Course ID is required' });
      }

      console.log(`[Course] GetCourseById request for ID: ${course_id}`);
      const course = await CourseRepository.findById(course_id);

      if (!course) {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Course not found' });
      }

      callback(null, { course: formatCourse(course) });
    } catch (error) {
      console.error('[Course] GetCourseById error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  /**
   * GetCourseByCode - Get course by code
   */
  async GetCourseByCode(call, callback) {
    try {
      const { code } = call.request;

      if (!code) {
        return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'Course code is required' });
      }

      console.log(`[Course] GetCourseByCode request for code: ${code}`);
      const course = await CourseRepository.findByCode(code);

      if (!course) {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Course not found' });
      }

      callback(null, { course: formatCourse(course) });
    } catch (error) {
      console.error('[Course] GetCourseByCode error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  // ==================== SECTION OPERATIONS (Concrete) ====================

  /**
   * GetAllSections - Retrieve all sections with course info
   */
  async GetAllSections(call, callback) {
    try {
      console.log('[Course] GetAllSections request');
      const sections = await SectionRepository.findAll();
      callback(null, { sections: sections.map(formatSection) });
    } catch (error) {
      console.error('[Course] GetAllSections error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  /**
   * GetSectionById - Get section by ID
   */
  async GetSectionById(call, callback) {
    try {
      const { section_id } = call.request;

      if (!section_id) {
        return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'Section ID is required' });
      }

      console.log(`[Course] GetSectionById request for ID: ${section_id}`);
      const section = await SectionRepository.findById(section_id);

      if (!section) {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Section not found' });
      }

      callback(null, { section: formatSection(section) });
    } catch (error) {
      console.error('[Course] GetSectionById error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  /**
   * GetSectionsByCourse - Get all sections for a course
   */
  async GetSectionsByCourse(call, callback) {
    try {
      const { course_id } = call.request;

      if (!course_id) {
        return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'Course ID is required' });
      }

      console.log(`[Course] GetSectionsByCourse request for course ID: ${course_id}`);
      const sections = await SectionRepository.findByCourseId(course_id);
      callback(null, { sections: sections.map(formatSection) });
    } catch (error) {
      console.error('[Course] GetSectionsByCourse error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  /**
   * GetSectionsByProfessor - Get all sections taught by a professor
   */
  async GetSectionsByProfessor(call, callback) {
    try {
      const { professor_id } = call.request;

      if (!professor_id) {
        return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'Professor ID is required' });
      }

      console.log(`[Course] GetSectionsByProfessor request for professor ID: ${professor_id}`);
      const sections = await SectionRepository.findByProfessorId(professor_id);
      callback(null, { sections: sections.map(formatSection) });
    } catch (error) {
      console.error('[Course] GetSectionsByProfessor error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  /**
   * GetAvailableSections - Get sections with available capacity
   */
  async GetAvailableSections(call, callback) {
    try {
      console.log('[Course] GetAvailableSections request');
      const sections = await SectionRepository.findAvailable();
      callback(null, { sections: sections.map(formatSection) });
    } catch (error) {
      console.error('[Course] GetAvailableSections error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  // ==================== ENROLLMENT COUNT MANAGEMENT ====================

  /**
   * IncrementSectionEnrollment - Increment enrollment count for a section
   */
  async IncrementSectionEnrollment(call, callback) {
    try {
      const { section_id } = call.request;

      if (!section_id) {
        return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'Section ID is required' });
      }

      console.log(`[Course] IncrementSectionEnrollment request for section ID: ${section_id}`);
      const section = await SectionRepository.incrementEnrollment(section_id);

      // Get full section info with course details
      const fullSection = await SectionRepository.findById(section_id);

      console.log(`[Course] Enrollment incremented: ${fullSection.course_code}-${fullSection.section_name}: ${fullSection.enrolled_count}/${fullSection.capacity}`);

      callback(null, { section: formatSection(fullSection) });
    } catch (error) {
      if (error.message === 'Section not found') {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Section not found' });
      }

      if (error.message === 'Section is full') {
        return callback({ code: grpc.status.FAILED_PRECONDITION, message: 'Section is full (max 5 students)' });
      }

      console.error('[Course] IncrementSectionEnrollment error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  /**
   * DecrementSectionEnrollment - Decrement enrollment count for a section
   */
  async DecrementSectionEnrollment(call, callback) {
    try {
      const { section_id } = call.request;

      if (!section_id) {
        return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'Section ID is required' });
      }

      console.log(`[Course] DecrementSectionEnrollment request for section ID: ${section_id}`);
      const section = await SectionRepository.decrementEnrollment(section_id);

      if (!section) {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Section not found' });
      }

      // Get full section info with course details
      const fullSection = await SectionRepository.findById(section_id);

      console.log(`[Course] Enrollment decremented: ${fullSection.course_code}-${fullSection.section_name}: ${fullSection.enrolled_count}/${fullSection.capacity}`);

      callback(null, { section: formatSection(fullSection) });
    } catch (error) {
      console.error('[Course] DecrementSectionEnrollment error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },

  /**
   * ToggleSectionEnrollment - Open or close enrollment for a section
   */
  async ToggleSectionEnrollment(call, callback) {
    try {
      const { section_id, is_open } = call.request;

      if (!section_id) {
        return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'Section ID is required' });
      }

      console.log(`[Course] ToggleSectionEnrollment request for section ID: ${section_id}, is_open: ${is_open}`);
      const section = await SectionRepository.toggleEnrollmentStatus(section_id, is_open);

      if (!section) {
        return callback({ code: grpc.status.NOT_FOUND, message: 'Section not found' });
      }

      // Get full section info with course details
      const fullSection = await SectionRepository.findById(section_id);

      console.log(`[Course] Enrollment status updated: ${fullSection.course_code}-${fullSection.section_name}: ${fullSection.is_open ? 'OPEN' : 'CLOSED'}`);

      callback(null, { section: formatSection(fullSection) });
    } catch (error) {
      console.error('[Course] ToggleSectionEnrollment error:', error);
      callback({ code: grpc.status.INTERNAL, message: 'Internal server error' });
    }
  },
};

/**
 * Create and return gRPC server
 */
function createServer() {
  const server = new grpc.Server();
  server.addService(courseProto.CourseService.service, courseServiceImpl);
  return server;
}

module.exports = { createServer, courseServiceImpl };
