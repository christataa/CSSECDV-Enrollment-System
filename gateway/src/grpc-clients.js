const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

// Load proto files from Docker volume mount path
const AUTH_PROTO_PATH = '/proto/auth.proto';
const COURSE_PROTO_PATH = '/proto/course.proto';
const GRADE_PROTO_PATH = '/proto/grade.proto';

const authPackageDef = protoLoader.loadSync(AUTH_PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const coursePackageDef = protoLoader.loadSync(COURSE_PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const gradePackageDef = protoLoader.loadSync(GRADE_PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const authProto = grpc.loadPackageDefinition(authPackageDef);
const courseProto = grpc.loadPackageDefinition(coursePackageDef);
const gradeProto = grpc.loadPackageDefinition(gradePackageDef);

// Service URLs from environment
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'localhost:5001';
const COURSE_SERVICE_URL = process.env.COURSE_SERVICE_URL || 'localhost:5002';
const GRADE_SERVICE_URL = process.env.GRADE_SERVICE_URL || 'localhost:5003';

// Create gRPC clients
const authClient = new authProto.AuthService(
  AUTH_SERVICE_URL,
  grpc.credentials.createInsecure()
);

const courseClient = new courseProto.CourseService(
  COURSE_SERVICE_URL,
  grpc.credentials.createInsecure()
);

const gradeClient = new gradeProto.GradeService(
  GRADE_SERVICE_URL,
  grpc.credentials.createInsecure()
);

/**
 * Promisify gRPC client methods for easier async/await usage
 */

// Auth Service
const authService = {
  login: (username, password) => {
    return new Promise((resolve, reject) => {
      authClient.Login({ username, password }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  validateToken: (token) => {
    return new Promise((resolve, reject) => {
      authClient.ValidateToken({ token }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  refreshToken: (refreshToken) => {
    return new Promise((resolve, reject) => {
      authClient.RefreshToken({ refresh_token: refreshToken }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  logout: (refreshToken) => {
    return new Promise((resolve, reject) => {
      authClient.Logout({ refresh_token: refreshToken }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  getUserById: (userId) => {
    return new Promise((resolve, reject) => {
      authClient.GetUserById({ user_id: userId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },
};

// Course Service - Now includes Section operations
const courseService = {
  // Course operations (abstract)
  getAllCourses: () => {
    return new Promise((resolve, reject) => {
      courseClient.GetAllCourses({}, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  getCourseById: (courseId) => {
    return new Promise((resolve, reject) => {
      courseClient.GetCourseById({ course_id: courseId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  getCourseByCode: (code) => {
    return new Promise((resolve, reject) => {
      courseClient.GetCourseByCode({ code }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  // Section operations (concrete)
  getAllSections: () => {
    return new Promise((resolve, reject) => {
      courseClient.GetAllSections({}, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  getSectionById: (sectionId) => {
    return new Promise((resolve, reject) => {
      courseClient.GetSectionById({ section_id: sectionId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  getSectionsByCourse: (courseId) => {
    return new Promise((resolve, reject) => {
      courseClient.GetSectionsByCourse({ course_id: courseId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  getSectionsByProfessor: (professorId) => {
    return new Promise((resolve, reject) => {
      courseClient.GetSectionsByProfessor({ professor_id: professorId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  getAvailableSections: () => {
    return new Promise((resolve, reject) => {
      courseClient.GetAvailableSections({}, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  toggleSectionEnrollment: (sectionId, isOpen) => {
    return new Promise((resolve, reject) => {
      courseClient.ToggleSectionEnrollment({ section_id: sectionId, is_open: isOpen }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },
};

// Grade Service - Updated for section-based enrollment
const gradeService = {
  // Enrollment now uses section_id
  enrollStudent: (studentId, sectionId) => {
    return new Promise((resolve, reject) => {
      gradeClient.EnrollStudent({ student_id: studentId, section_id: sectionId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  unenrollStudent: (enrollmentId) => {
    return new Promise((resolve, reject) => {
      gradeClient.UnenrollStudent({ enrollment_id: enrollmentId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  getStudentEnrollments: (studentId) => {
    return new Promise((resolve, reject) => {
      gradeClient.GetStudentEnrollments({ student_id: studentId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  checkStudentCourseHistory: (studentId, courseId) => {
    return new Promise((resolve, reject) => {
      gradeClient.CheckStudentCourseHistory({ student_id: studentId, course_id: courseId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  uploadGrade: (enrollmentId, grade) => {
    return new Promise((resolve, reject) => {
      gradeClient.UploadGrade({ enrollment_id: enrollmentId, grade }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  removeGrade: (enrollmentId) => {
    return new Promise((resolve, reject) => {
      gradeClient.RemoveGrade({ enrollment_id: enrollmentId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  getStudentGrades: (studentId) => {
    return new Promise((resolve, reject) => {
      gradeClient.GetStudentGrades({ student_id: studentId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },

  getSectionGrades: (sectionId) => {
    return new Promise((resolve, reject) => {
      gradeClient.GetSectionGrades({ section_id: sectionId }, (error, response) => {
        if (error) return reject(error);
        resolve(response);
      });
    });
  },
};

/**
 * Health check functions for each service
 * Uses gRPC channel state to check connectivity
 */
const checkServiceHealth = (client, serviceName) => {
  return new Promise((resolve) => {
    const deadline = new Date();
    deadline.setSeconds(deadline.getSeconds() + 2); // 2 second timeout

    client.waitForReady(deadline, (error) => {
      if (error) {
        resolve({ service: serviceName, status: 'down', error: error.message });
      } else {
        resolve({ service: serviceName, status: 'up' });
      }
    });
  });
};

const healthChecks = {
  checkAuth: () => checkServiceHealth(authClient, 'auth-service'),
  checkCourse: () => checkServiceHealth(courseClient, 'course-service'),
  checkGrade: () => checkServiceHealth(gradeClient, 'grade-service'),

  checkAll: async () => {
    const [auth, course, grade] = await Promise.all([
      checkServiceHealth(authClient, 'auth-service'),
      checkServiceHealth(courseClient, 'course-service'),
      checkServiceHealth(gradeClient, 'grade-service'),
    ]);

    return {
      gateway: { service: 'gateway', status: 'up' },
      auth,
      course,
      grade,
      timestamp: new Date().toISOString(),
    };
  },
};

module.exports = {
  authService,
  courseService,
  gradeService,
  healthChecks,
};
