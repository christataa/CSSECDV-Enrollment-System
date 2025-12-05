const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

// Load proto files from Docker volume mount path
const AUTH_PROTO_PATH = '/proto/auth.proto';
const COURSE_PROTO_PATH = '/proto/course.proto';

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

const authProto = grpc.loadPackageDefinition(authPackageDef);
const courseProto = grpc.loadPackageDefinition(coursePackageDef);

// Service URLs from environment
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || 'localhost:5001';
const COURSE_SERVICE_URL = process.env.COURSE_SERVICE_URL || 'localhost:5002';

// Create gRPC clients
const authClient = new authProto.AuthService(
  AUTH_SERVICE_URL,
  grpc.credentials.createInsecure()
);

const courseClient = new courseProto.CourseService(
  COURSE_SERVICE_URL,
  grpc.credentials.createInsecure()
);

/**
 * Promisify gRPC client methods
 */

// Auth Service Methods
function getUserById(userId) {
  return new Promise((resolve, reject) => {
    authClient.GetUserById({ user_id: userId }, (error, response) => {
      if (error) {
        return reject(error);
      }
      resolve(response.user);
    });
  });
}

// Course Service Methods
function getCourseById(courseId) {
  return new Promise((resolve, reject) => {
    courseClient.GetCourseById({ course_id: courseId }, (error, response) => {
      if (error) {
        return reject(error);
      }
      resolve(response.course);
    });
  });
}

function getSectionById(sectionId) {
  return new Promise((resolve, reject) => {
    courseClient.GetSectionById({ section_id: sectionId }, (error, response) => {
      if (error) {
        return reject(error);
      }
      resolve(response.section);
    });
  });
}

function getSectionsByCourse(courseId) {
  return new Promise((resolve, reject) => {
    courseClient.GetSectionsByCourse({ course_id: courseId }, (error, response) => {
      if (error) {
        return reject(error);
      }
      resolve(response.sections);
    });
  });
}

function incrementSectionEnrollment(sectionId) {
  return new Promise((resolve, reject) => {
    courseClient.IncrementSectionEnrollment({ section_id: sectionId }, (error, response) => {
      if (error) {
        return reject(error);
      }
      resolve(response.section);
    });
  });
}

function decrementSectionEnrollment(sectionId) {
  return new Promise((resolve, reject) => {
    courseClient.DecrementSectionEnrollment({ section_id: sectionId }, (error, response) => {
      if (error) {
        return reject(error);
      }
      resolve(response.section);
    });
  });
}

module.exports = {
  authClient,
  courseClient,
  getUserById,
  getCourseById,
  getSectionById,
  getSectionsByCourse,
  incrementSectionEnrollment,
  decrementSectionEnrollment,
};
