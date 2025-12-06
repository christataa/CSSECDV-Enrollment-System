const express = require('express');
const { courseService } = require('../grpc-clients');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ==================== COURSE ROUTES (Abstract) ====================

/**
 * GET /api/courses
 * Get all courses (abstract course definitions)
 */
router.get('/', authenticate, async (req, res) => {
  try {
    console.log(`[Gateway] Get all courses - User: ${req.user.username}`);

    const response = await courseService.getAllCourses();

    res.json({
      success: true,
      courses: response.courses,
    });
  } catch (error) {
    console.error('[Gateway] Get all courses error:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to fetch courses',
    });
  }
});

/**
 * GET /api/courses/:id
 * Get course by ID
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const courseId = parseInt(req.params.id);

    if (isNaN(courseId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid course ID',
      });
    }

    console.log(`[Gateway] Get course ${courseId} - User: ${req.user.username}`);

    const response = await courseService.getCourseById(courseId);

    res.json({
      success: true,
      course: response.course,
    });
  } catch (error) {
    console.error('[Gateway] Get course error:', error);

    if (error.code === 5) { // gRPC NOT_FOUND
      return res.status(404).json({
        success: false,
        error: 'Course not found',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to fetch course',
    });
  }
});

/**
 * GET /api/courses/:id/sections
 * Get all sections for a specific course
 */
router.get('/:id/sections', authenticate, async (req, res) => {
  try {
    const courseId = parseInt(req.params.id);

    if (isNaN(courseId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid course ID',
      });
    }

    console.log(`[Gateway] Get sections for course ${courseId} - User: ${req.user.username}`);

    const response = await courseService.getSectionsByCourse(courseId);

    res.json({
      success: true,
      sections: response.sections,
    });
  } catch (error) {
    console.error('[Gateway] Get course sections error:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to fetch course sections',
    });
  }
});

// ==================== SECTION ROUTES (Concrete) ====================

/**
 * GET /api/sections
 * Get all sections
 */
router.get('/sections/all', authenticate, async (req, res) => {
  try {
    console.log(`[Gateway] Get all sections - User: ${req.user.username}`);

    const response = await courseService.getAllSections();

    res.json({
      success: true,
      sections: response.sections,
    });
  } catch (error) {
    console.error('[Gateway] Get all sections error:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to fetch sections',
    });
  }
});

/**
 * GET /api/sections/available
 * Get sections with available capacity
 */
router.get('/sections/available', authenticate, async (req, res) => {
  try {
    console.log(`[Gateway] Get available sections - User: ${req.user.username}`);

    const response = await courseService.getAvailableSections();

    res.json({
      success: true,
      sections: response.sections,
    });
  } catch (error) {
    console.error('[Gateway] Get available sections error:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to fetch available sections',
    });
  }
});

/**
 * GET /api/sections/professor/:professorId
 * Get all sections taught by a professor
 */
router.get('/sections/professor/:professorId', authenticate, async (req, res) => {
  try {
    const professorId = parseInt(req.params.professorId);

    if (isNaN(professorId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid professor ID',
      });
    }

    console.log(`[Gateway] Get sections for professor ${professorId} - User: ${req.user.username}`);

    const response = await courseService.getSectionsByProfessor(professorId);

    res.json({
      success: true,
      sections: response.sections,
    });
  } catch (error) {
    console.error('[Gateway] Get professor sections error:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to fetch professor sections',
    });
  }
});

/**
 * GET /api/sections/:id
 * Get section by ID
 */
router.get('/sections/:id', authenticate, async (req, res) => {
  try {
    const sectionId = parseInt(req.params.id);

    if (isNaN(sectionId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid section ID',
      });
    }

    console.log(`[Gateway] Get section ${sectionId} - User: ${req.user.username}`);

    const response = await courseService.getSectionById(sectionId);

    res.json({
      success: true,
      section: response.section,
    });
  } catch (error) {
    console.error('[Gateway] Get section error:', error);

    if (error.code === 5) { // gRPC NOT_FOUND
      return res.status(404).json({
        success: false,
        error: 'Section not found',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to fetch section',
    });
  }
});

/**
 * PUT /api/sections/:id/toggle-enrollment
 * Toggle enrollment status (open/close) for a section
 * Faculty only
 */
router.put('/sections/:id/toggle-enrollment', authenticate, async (req, res) => {
  try {
    // Only faculty can toggle enrollment status
    if (req.user.role !== 'faculty') {
      return res.status(403).json({
        success: false,
        error: 'Only faculty can toggle enrollment status',
      });
    }

    const sectionId = parseInt(req.params.id);
    const { is_open } = req.body;

    if (isNaN(sectionId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid section ID',
      });
    }

    if (typeof is_open !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: 'is_open must be a boolean value',
      });
    }

    console.log(`[Gateway] Toggle enrollment for section ${sectionId} to ${is_open} - Faculty: ${req.user.username}`);

    // Verify the faculty teaches this section
    const sectionsResponse = await courseService.getSectionsByProfessor(req.user.id);
    const teachesSection = sectionsResponse.sections.some(s => s.id === sectionId);

    if (!teachesSection) {
      return res.status(403).json({
        success: false,
        error: 'You can only toggle enrollment for sections you teach',
      });
    }

    const response = await courseService.toggleSectionEnrollment(sectionId, is_open);

    res.json({
      success: true,
      section: response.section,
      message: `Enrollment ${is_open ? 'opened' : 'closed'} successfully`,
    });
  } catch (error) {
    console.error('[Gateway] Toggle section enrollment error:', error);

    if (error.code === 5) { // gRPC NOT_FOUND
      return res.status(404).json({
        success: false,
        error: 'Section not found',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to toggle enrollment status',
    });
  }
});

module.exports = router;
