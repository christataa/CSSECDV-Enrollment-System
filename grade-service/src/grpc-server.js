const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const EnrollmentRepository = require('./db/repositories/EnrollmentRepository');
const {
  getUserById,
  getSectionById,
  getSectionsByCourse,
  incrementSectionEnrollment,
  decrementSectionEnrollment,
} = require('./grpc-clients');

// Load proto file from Docker volume mount path
const PROTO_PATH = '/proto/grade.proto';
const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const gradeProto = grpc.loadPackageDefinition(packageDefinition);

// Valid grades on 4.0 scale
const VALID_GRADES = [0.0, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0];

/**
 * Helper to format enrollment for gRPC response
 */
async function formatEnrollment(enrollment) {
  try {
    const section = await getSectionById(enrollment.section_id);
    return {
      id: enrollment.id,
      student_id: enrollment.student_id,
      section_id: enrollment.section_id,
      course_id: section.course_id,
      course_code: section.course_code || '',
      course_name: section.course_name || '',
      section_name: section.section_name || '',
      professor_name: section.professor_name || '',
      grade: enrollment.grade !== null ? enrollment.grade : 0,
      enrolled_at: enrollment.enrolled_at?.toISOString() || '',
      graded_at: enrollment.graded_at?.toISOString() || '',
    };
  } catch (error) {
    console.error('[Grade] Error formatting enrollment:', error);
    return {
      id: enrollment.id,
      student_id: enrollment.student_id,
      section_id: enrollment.section_id,
      course_id: 0,
      course_code: '',
      course_name: '',
      section_name: '',
      professor_name: '',
      grade: enrollment.grade !== null ? enrollment.grade : 0,
      enrolled_at: enrollment.enrolled_at?.toISOString() || '',
      graded_at: enrollment.graded_at?.toISOString() || '',
    };
  }
}

/**
 * Helper to format grade with student details
 */
async function formatGrade(enrollment) {
  try {
    const [section, student] = await Promise.all([
      getSectionById(enrollment.section_id),
      getUserById(enrollment.student_id),
    ]);

    return {
      enrollment_id: enrollment.id,
      student_id: enrollment.student_id,
      student_name: student ? `${student.first_name || ''} ${student.last_name || ''}`.trim() || student.username : 'Unknown',
      section_id: enrollment.section_id,
      course_id: section?.course_id || 0,
      course_code: section?.course_code || '',
      course_name: section?.course_name || '',
      section_name: section?.section_name || '',
      grade: enrollment.grade !== null ? enrollment.grade : 0,
      enrolled_at: enrollment.enrolled_at?.toISOString() || '',
      graded_at: enrollment.graded_at?.toISOString() || '',
    };
  } catch (error) {
    console.error('[Grade] Error formatting grade:', error);
    return {
      enrollment_id: enrollment.id,
      student_id: enrollment.student_id,
      student_name: 'Unknown',
      section_id: enrollment.section_id,
      course_id: 0,
      course_code: '',
      course_name: '',
      section_name: '',
      grade: enrollment.grade !== null ? enrollment.grade : 0,
      enrolled_at: enrollment.enrolled_at?.toISOString() || '',
      graded_at: enrollment.graded_at?.toISOString() || '',
    };
  }
}

/**
 * gRPC Service Implementation
 */
const gradeServiceImpl = {
  /**
   * EnrollStudent - Enroll a student in a SECTION
   * Implements:
   * - Capacity check (max 5 per section)
   * - One-record-per-course rule
   */
  async EnrollStudent(call, callback) {
    try {
      const { student_id, section_id } = call.request;

      if (!student_id || !section_id) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Student ID and Section ID are required',
        });
      }

      console.log(`[Grade] EnrollStudent request - Student: ${student_id}, Section: ${section_id}`);

      // Get section info to check course
      let section;
      try {
        section = await getSectionById(section_id);
      } catch (error) {
        if (error.code === grpc.status.NOT_FOUND) {
          return callback({
            code: grpc.status.NOT_FOUND,
            message: 'Section not found',
          });
        }
        throw error;
      }

      // Check one-record-per-course rule
      const history = await EnrollmentRepository.checkStudentCourseHistory(
        student_id,
        section.course_id,
        getSectionsByCourse
      );

      if (history.hasRecord) {
        if (history.isActive) {
          return callback({
            code: grpc.status.ALREADY_EXISTS,
            message: 'Student is already enrolled in a section of this course',
          });
        }
        if (history.isGraded) {
          return callback({
            code: grpc.status.FAILED_PRECONDITION,
            message: 'Student has already completed this course and cannot retake it',
          });
        }
      }

      // Check if enrollment is open for this section
      if (section.is_open === false) {
        return callback({
          code: grpc.status.FAILED_PRECONDITION,
          message: 'Enrollment is closed for this section',
        });
      }

      // Increment section enrollment count (this will fail if section is full)
      try {
        await incrementSectionEnrollment(section_id);
      } catch (error) {
        if (error.code === grpc.status.NOT_FOUND) {
          return callback({
            code: grpc.status.NOT_FOUND,
            message: 'Section not found',
          });
        }
        if (error.code === grpc.status.FAILED_PRECONDITION) {
          return callback({
            code: grpc.status.FAILED_PRECONDITION,
            message: 'Section is full (max 5 students)',
          });
        }
        throw error;
      }

      // Create enrollment
      const enrollment = await EnrollmentRepository.create(student_id, section_id);

      console.log(`[Grade] Student ${student_id} enrolled in section ${section_id} (${section.course_code}-${section.section_name})`);

      const formatted = await formatEnrollment(enrollment);
      callback(null, { enrollment: formatted });
    } catch (error) {
      console.error('[Grade] EnrollStudent error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  /**
   * UnenrollStudent - Drop a student from a section
   * Only allowed if grade is NULL (deletes the row entirely)
   */
  async UnenrollStudent(call, callback) {
    try {
      const { enrollment_id } = call.request;

      if (!enrollment_id) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Enrollment ID is required',
        });
      }

      console.log(`[Grade] UnenrollStudent request for enrollment ID: ${enrollment_id}`);

      // Get enrollment first to get section_id
      const enrollment = await EnrollmentRepository.findById(enrollment_id);

      if (!enrollment) {
        return callback({
          code: grpc.status.NOT_FOUND,
          message: 'Enrollment not found',
        });
      }

      // Try to delete (will fail if grade is set)
      const result = await EnrollmentRepository.delete(enrollment_id);

      if (!result.success) {
        if (result.message === 'Enrollment not found') {
          return callback({
            code: grpc.status.NOT_FOUND,
            message: 'Enrollment not found',
          });
        }
        if (result.message === 'Cannot unenroll from a graded course') {
          return callback({
            code: grpc.status.FAILED_PRECONDITION,
            message: 'Cannot drop a course that has already been graded',
          });
        }
        return callback({
          code: grpc.status.FAILED_PRECONDITION,
          message: result.message,
        });
      }

      // Decrement section enrollment count
      try {
        await decrementSectionEnrollment(enrollment.section_id);
      } catch (error) {
        console.error('[Grade] Failed to decrement section enrollment:', error);
        // Continue even if decrement fails
      }

      console.log(`[Grade] Student ${enrollment.student_id} unenrolled from section ${enrollment.section_id}`);

      callback(null, { success: true, message: 'Successfully dropped course' });
    } catch (error) {
      console.error('[Grade] UnenrollStudent error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  /**
   * GetStudentEnrollments - Get all enrollments for a student
   */
  async GetStudentEnrollments(call, callback) {
    try {
      const { student_id } = call.request;

      if (!student_id) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Student ID is required',
        });
      }

      console.log(`[Grade] GetStudentEnrollments request for student: ${student_id}`);

      const enrollments = await EnrollmentRepository.findByStudentId(student_id);
      const formatted = await Promise.all(enrollments.map(formatEnrollment));

      callback(null, { enrollments: formatted });
    } catch (error) {
      console.error('[Grade] GetStudentEnrollments error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  /**
   * CheckStudentCourseHistory - Check if student has any record for a course
   * Used by gateway to show appropriate UI
   */
  async CheckStudentCourseHistory(call, callback) {
    try {
      const { student_id, course_id } = call.request;

      if (!student_id || !course_id) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Student ID and Course ID are required',
        });
      }

      console.log(`[Grade] CheckStudentCourseHistory request - Student: ${student_id}, Course: ${course_id}`);

      const history = await EnrollmentRepository.checkStudentCourseHistory(
        student_id,
        course_id,
        getSectionsByCourse
      );

      const response = {
        has_record: history.hasRecord,
        is_active: history.isActive,
        is_graded: history.isGraded,
        enrollment: null,
      };

      if (history.enrollment) {
        response.enrollment = await formatEnrollment(history.enrollment);
      }

      callback(null, response);
    } catch (error) {
      console.error('[Grade] CheckStudentCourseHistory error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  /**
   * UploadGrade - Upload/update grade for an enrollment
   * Valid grades: 0.0, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0
   */
  async UploadGrade(call, callback) {
    try {
      const { enrollment_id, grade } = call.request;

      if (!enrollment_id) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Enrollment ID is required',
        });
      }

      if (grade === undefined || grade === null) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Grade is required',
        });
      }

      // Validate grade value
      const gradeValue = parseFloat(grade);
      if (!VALID_GRADES.includes(gradeValue)) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Grade must be one of: 0.0, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0',
        });
      }

      console.log(`[Grade] UploadGrade request for enrollment ${enrollment_id}: ${gradeValue}`);

      const enrollment = await EnrollmentRepository.updateGrade(enrollment_id, gradeValue);

      if (!enrollment) {
        return callback({
          code: grpc.status.NOT_FOUND,
          message: 'Enrollment not found',
        });
      }

      console.log(`[Grade] Grade uploaded for enrollment ${enrollment_id}: ${gradeValue}`);

      const formatted = await formatEnrollment(enrollment);
      callback(null, { enrollment: formatted });
    } catch (error) {
      console.error('[Grade] UploadGrade error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  /**
   * RemoveGrade - Set grade back to NULL (ungrade)
   * Allows professor to reset a grade
   */
  async RemoveGrade(call, callback) {
    try {
      const { enrollment_id } = call.request;

      if (!enrollment_id) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Enrollment ID is required',
        });
      }

      console.log(`[Grade] RemoveGrade request for enrollment ${enrollment_id}`);

      const enrollment = await EnrollmentRepository.removeGrade(enrollment_id);

      if (!enrollment) {
        return callback({
          code: grpc.status.NOT_FOUND,
          message: 'Enrollment not found',
        });
      }

      console.log(`[Grade] Grade removed for enrollment ${enrollment_id}`);

      const formatted = await formatEnrollment(enrollment);
      callback(null, { enrollment: formatted });
    } catch (error) {
      console.error('[Grade] RemoveGrade error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  /**
   * GetStudentGrades - Get all grades for a student with course details
   */
  async GetStudentGrades(call, callback) {
    try {
      const { student_id } = call.request;

      if (!student_id) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Student ID is required',
        });
      }

      console.log(`[Grade] GetStudentGrades request for student: ${student_id}`);

      const enrollments = await EnrollmentRepository.getStudentGrades(student_id);
      const grades = await Promise.all(enrollments.map(formatGrade));

      callback(null, { grades });
    } catch (error) {
      console.error('[Grade] GetStudentGrades error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },

  /**
   * GetSectionGrades - Get all grades for a section with student details
   */
  async GetSectionGrades(call, callback) {
    try {
      const { section_id } = call.request;

      if (!section_id) {
        return callback({
          code: grpc.status.INVALID_ARGUMENT,
          message: 'Section ID is required',
        });
      }

      console.log(`[Grade] GetSectionGrades request for section: ${section_id}`);

      const enrollments = await EnrollmentRepository.getSectionGrades(section_id);
      const grades = await Promise.all(enrollments.map(formatGrade));

      callback(null, { grades });
    } catch (error) {
      console.error('[Grade] GetSectionGrades error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  },
};

/**
 * Create and return gRPC server
 */
function createServer() {
  const server = new grpc.Server();

  server.addService(gradeProto.GradeService.service, gradeServiceImpl);

  return server;
}

module.exports = { createServer, gradeServiceImpl };
