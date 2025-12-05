const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const coursesRoutes = require('./routes/courses');
const gradesRoutes = require('./routes/grades');

const PORT = process.env.PORT || 4000;

/**
 * Create Express app
 */
const app = express();

/**
 * Middleware
 */

// Enable CORS for all origins (configure as needed for production)
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));

// Parse JSON bodies
app.use(express.json());

// Parse URL-encoded bodies
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`[Gateway] ${req.method} ${req.path}`);
  next();
});

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'api-gateway',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

/**
 * Service status endpoint - checks all backend services
 */
app.get('/api/status', async (req, res) => {
  try {
    const { healthChecks } = require('./grpc-clients');
    const status = await healthChecks.checkAll();

    // Determine overall health
    const allUp = status.auth.status === 'up' &&
                  status.course.status === 'up' &&
                  status.grade.status === 'up';

    res.json({
      success: true,
      healthy: allUp,
      services: status,
    });
  } catch (error) {
    console.error('[Gateway] Status check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check service status',
    });
  }
});

/**
 * API Routes
 */
app.use('/api/auth', authRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api', gradesRoutes); // Handles /api/enrollments and /api/grades

/**
 * 404 Handler
 */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.path,
  });
});

/**
 * Error Handler
 */
app.use((error, req, res, next) => {
  console.error('[Gateway] Error:', error);

  res.status(error.status || 500).json({
    success: false,
    error: error.message || 'Internal server error',
  });
});

/**
 * Start server
 */
function start() {
  const server = app.listen(PORT, () => {
    console.log('🚀 API Gateway starting...\n');
    console.log(`✅ Gateway listening on port ${PORT}`);
    console.log(`📡 HTTP REST API ready\n`);
    console.log('Service Details:');
    console.log(`  - Protocol: HTTP/REST`);
    console.log(`  - Port: ${PORT}`);
    console.log(`  - Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`  - CORS: ${process.env.CORS_ORIGIN || 'enabled for all origins'}`);
    console.log('');
    console.log('Connected Services:');
    console.log(`  - Auth Service: ${process.env.AUTH_SERVICE_URL || 'localhost:5001'}`);
    console.log(`  - Course Service: ${process.env.COURSE_SERVICE_URL || 'localhost:5002'}`);
    console.log(`  - Grade Service: ${process.env.GRADE_SERVICE_URL || 'localhost:5003'}`);
    console.log('');
    console.log('Available Endpoints:');
    console.log('  Authentication:');
    console.log('    POST   /api/auth/login');
    console.log('    POST   /api/auth/logout');
    console.log('    POST   /api/auth/refresh');
    console.log('    GET    /api/auth/verify');
    console.log('    GET    /api/auth/me');
    console.log('');
    console.log('  Courses:');
    console.log('    GET    /api/courses');
    console.log('    GET    /api/courses/available');
    console.log('    GET    /api/courses/:id');
    console.log('    POST   /api/courses (faculty only)');
    console.log('    PUT    /api/courses/:id (faculty only)');
    console.log('');
    console.log('  Enrollments & Grades:');
    console.log('    POST   /api/enrollments (student only)');
    console.log('    DELETE /api/enrollments/:id (student only)');
    console.log('    GET    /api/enrollments/student/:studentId');
    console.log('    POST   /api/grades/:enrollmentId (faculty only)');
    console.log('    GET    /api/grades/student/:studentId');
    console.log('    GET    /api/grades/course/:courseId (faculty only)');
    console.log('');
  });

  // Graceful shutdown
  const shutdown = () => {
    console.log('\n📴 Shutting down API Gateway...');

    server.close(() => {
      console.log('✅ API Gateway shut down successfully');
      process.exit(0);
    });

    // Force close after 10 seconds
    setTimeout(() => {
      console.error('⚠️  Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  // Handle shutdown signals
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  // Handle uncaught errors
  process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
    shutdown();
  });

  process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
    shutdown();
  });
}

// Start the gateway
start();

module.exports = app;
