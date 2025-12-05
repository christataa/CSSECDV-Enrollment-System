const express = require('express');
const { gradeService } = require('../grpc-clients');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// Valid grades on 4.0 scale
const VALID_GRADES = [0.0, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0];

// ==================== ENROLLMENT ROUTES ====================

/**
 * POST /api/enrollments
 * Enroll student in a SECTION (not course)
 */
router.post('/enrollments', authenticate, requireRole('student'), async (req, res) => {
  try {
    const { sectionId } = req.body;
    const studentId = req.user.id;

    if (!sectionId) {
      return res.status(400).json({
        success: false,
        error: 'Section ID is required',
      });
    }

    console.log(`[Gateway] Enroll student ${studentId} in section ${sectionId}`);

    const response = await gradeService.enrollStudent(studentId, parseInt(sectionId));

    res.status(201).json({
      success: true,
      enrollment: response.enrollment,
      message: 'Successfully enrolled in section',
    });
  } catch (error) {
    console.error('[Gateway] Enroll student error:', error);

    if (error.code === 6) { // gRPC ALREADY_EXISTS
      return res.status(409).json({
        success: false,
        error: 'Already enrolled in a section of this course',
      });
    }

    if (error.code === 5) { // gRPC NOT_FOUND
      return res.status(404).json({
        success: false,
        error: 'Section not found',
      });
    }

    if (error.code === 9) { // gRPC FAILED_PRECONDITION
      return res.status(400).json({
        success: false,
        error: error.details || 'Cannot enroll in this section',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to enroll in section',
    });
  }
});

/**
 * DELETE /api/enrollments/:id
 * Drop a course (unenroll student)
 * Only allowed if grade is NULL
 */
router.delete('/enrollments/:id', authenticate, requireRole('student'), async (req, res) => {
  try {
    const enrollmentId = parseInt(req.params.id);

    if (isNaN(enrollmentId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid enrollment ID',
      });
    }

    console.log(`[Gateway] Unenroll student from enrollment ${enrollmentId}`);

    const response = await gradeService.unenrollStudent(enrollmentId);

    res.json({
      success: true,
      message: response.message || 'Successfully dropped course',
    });
  } catch (error) {
    console.error('[Gateway] Unenroll student error:', error);

    if (error.code === 5) { // gRPC NOT_FOUND
      return res.status(404).json({
        success: false,
        error: 'Enrollment not found',
      });
    }

    if (error.code === 9) { // gRPC FAILED_PRECONDITION
      return res.status(400).json({
        success: false,
        error: error.details || 'Cannot drop a graded course',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to drop course',
    });
  }
});

/**
 * GET /api/enrollments/student/:studentId
 * Get all enrollments for a student
 */
router.get('/enrollments/student/:studentId', authenticate, async (req, res) => {
  try {
    const studentId = parseInt(req.params.studentId);

    if (isNaN(studentId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid student ID',
      });
    }

    // Students can only view their own enrollments, faculty can view any
    if (req.user.role === 'student' && req.user.id !== studentId) {
      return res.status(403).json({
        success: false,
        error: 'You can only view your own enrollments',
      });
    }

    console.log(`[Gateway] Get enrollments for student ${studentId}`);

    const response = await gradeService.getStudentEnrollments(studentId);

    res.json({
      success: true,
      enrollments: response.enrollments,
    });
  } catch (error) {
    console.error('[Gateway] Get student enrollments error:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to fetch enrollments',
    });
  }
});

/**
 * GET /api/enrollments/check/:courseId
 * Check if current student has history with a course (for UI)
 */
router.get('/enrollments/check/:courseId', authenticate, requireRole('student'), async (req, res) => {
  try {
    const courseId = parseInt(req.params.courseId);
    const studentId = req.user.id;

    if (isNaN(courseId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid course ID',
      });
    }

    console.log(`[Gateway] Check course history - Student: ${studentId}, Course: ${courseId}`);

    const response = await gradeService.checkStudentCourseHistory(studentId, courseId);

    res.json({
      success: true,
      hasRecord: response.has_record,
      isActive: response.is_active,
      isGraded: response.is_graded,
      enrollment: response.enrollment,
    });
  } catch (error) {
    console.error('[Gateway] Check course history error:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to check course history',
    });
  }
});

// ==================== GRADE ROUTES ====================

/**
 * POST /api/grades/:enrollmentId
 * Upload/update grade for an enrollment (Faculty only)
 */
router.post('/grades/:enrollmentId', authenticate, requireRole('faculty'), async (req, res) => {
  try {
    const enrollmentId = parseInt(req.params.enrollmentId);
    const { grade } = req.body;

    if (isNaN(enrollmentId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid enrollment ID',
      });
    }

    if (grade === undefined || grade === null) {
      return res.status(400).json({
        success: false,
        error: 'Grade is required',
      });
    }

    // Validate grade value
    const gradeValue = parseFloat(grade);
    if (!VALID_GRADES.includes(gradeValue)) {
      return res.status(400).json({
        success: false,
        error: 'Grade must be one of: 0.0, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0',
      });
    }

    console.log(`[Gateway] Upload grade ${gradeValue} for enrollment ${enrollmentId}`);

    const response = await gradeService.uploadGrade(enrollmentId, gradeValue);

    res.json({
      success: true,
      enrollment: response.enrollment,
      message: 'Grade uploaded successfully',
    });
  } catch (error) {
    console.error('[Gateway] Upload grade error:', error);

    if (error.code === 5) { // gRPC NOT_FOUND
      return res.status(404).json({
        success: false,
        error: 'Enrollment not found',
      });
    }

    if (error.code === 3) { // gRPC INVALID_ARGUMENT
      return res.status(400).json({
        success: false,
        error: error.details || 'Invalid grade value',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to upload grade',
    });
  }
});

/**
 * DELETE /api/grades/:enrollmentId
 * Remove grade (set back to NULL) - Faculty only
 */
router.delete('/grades/:enrollmentId', authenticate, requireRole('faculty'), async (req, res) => {
  try {
    const enrollmentId = parseInt(req.params.enrollmentId);

    if (isNaN(enrollmentId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid enrollment ID',
      });
    }

    console.log(`[Gateway] Remove grade for enrollment ${enrollmentId}`);

    const response = await gradeService.removeGrade(enrollmentId);

    res.json({
      success: true,
      enrollment: response.enrollment,
      message: 'Grade removed successfully',
    });
  } catch (error) {
    console.error('[Gateway] Remove grade error:', error);

    if (error.code === 5) { // gRPC NOT_FOUND
      return res.status(404).json({
        success: false,
        error: 'Enrollment not found',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to remove grade',
    });
  }
});

/**
 * GET /api/grades/student/:studentId
 * Get all grades for a student
 */
router.get('/grades/student/:studentId', authenticate, async (req, res) => {
  try {
    const studentId = parseInt(req.params.studentId);

    if (isNaN(studentId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid student ID',
      });
    }

    // Students can only view their own grades, faculty can view any
    if (req.user.role === 'student' && req.user.id !== studentId) {
      return res.status(403).json({
        success: false,
        error: 'You can only view your own grades',
      });
    }

    console.log(`[Gateway] Get grades for student ${studentId}`);

    const response = await gradeService.getStudentGrades(studentId);

    res.json({
      success: true,
      grades: response.grades,
    });
  } catch (error) {
    console.error('[Gateway] Get student grades error:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to fetch grades',
    });
  }
});

/**
 * GET /api/grades/section/:sectionId
 * Get all grades for a section (Faculty only)
 */
router.get('/grades/section/:sectionId', authenticate, requireRole('faculty'), async (req, res) => {
  try {
    const sectionId = parseInt(req.params.sectionId);

    if (isNaN(sectionId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid section ID',
      });
    }

    console.log(`[Gateway] Get grades for section ${sectionId}`);

    const response = await gradeService.getSectionGrades(sectionId);

    res.json({
      success: true,
      grades: response.grades,
    });
  } catch (error) {
    console.error('[Gateway] Get section grades error:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to fetch section grades',
    });
  }
});

module.exports = router;
