#!/usr/bin/env node

/**
 * Generate seed data with properly hashed passwords
 * Run this script to create a seed.sql file with bcrypt-hashed passwords
 *
 * Schema:
 * - 20 courses (abstract - no sections for last 5)
 * - 30 sections (2 per course for first 15 courses)
 * - 10 students + 2 faculty
 * - Stress test data for CCPROG1 sections
 * - 2 random history courses per student (graded, NOT CCPROG1)
 */

const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

// Course definitions (20 courses)
const COURSES = [
  { code: 'CCPROG1', name: 'Logic Formulation and Introductory Programming', description: 'Introduction to programming logic and Python basics' },
  { code: 'CCPROG2', name: 'Programming with Structured Data Types', description: 'Arrays, structs, and file handling' },
  { code: 'CCPROG3', name: 'Object-Oriented Programming', description: 'OOP concepts with Java' },
  { code: 'CCDSTRU', name: 'Discrete Structures', description: 'Mathematical foundations for computing' },
  { code: 'CCDSALG', name: 'Data Structures and Algorithms', description: 'Common data structures and algorithm design' },
  { code: 'CSOPESY', name: 'Operating Systems', description: 'OS concepts and system programming' },
  { code: 'CSARCH1', name: 'Introduction to Computer Organization', description: 'Computer architecture basics' },
  { code: 'CSARCH2', name: 'Computer Organization and Architecture', description: 'Advanced architecture concepts' },
  { code: 'CSNETWK', name: 'Introduction to Computer Networks', description: 'Networking fundamentals' },
  { code: 'CSSWENG', name: 'Software Engineering', description: 'Software development methodologies' },
  { code: 'CSINTSY', name: 'Intelligent Systems', description: 'Introduction to AI and machine learning' },
  { code: 'CSMODEL', name: 'Modeling and Simulation', description: 'Simulation techniques and modeling' },
  { code: 'CSWEB01', name: 'Web Application Development', description: 'Frontend and backend web development' },
  { code: 'CSMOBIL', name: 'Mobile Application Development', description: 'iOS and Android development' },
  { code: 'CSSECDV', name: 'Secure Software Development', description: 'Security in software engineering' },
  // Last 5 courses have NO sections
  { code: 'CSTHEOF', name: 'Theory of Computation', description: 'Automata theory and formal languages' },
  { code: 'CSGRAPH', name: 'Computer Graphics', description: '2D and 3D graphics programming' },
  { code: 'CSBIGDT', name: 'Big Data Analytics', description: 'Large-scale data processing' },
  { code: 'CSCLOUD', name: 'Cloud Computing', description: 'Cloud services and deployment' },
  { code: 'CSBLOCK', name: 'Blockchain Technology', description: 'Distributed ledger technology' },
];

// Valid grades
const VALID_GRADES = [1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0];

async function generateSeedData() {
  console.log('🔄 Generating seed data with bcrypt password hashes...\n');

  // Generate password hash for 'pass123'
  const passwordHash = await bcrypt.hash('pass123', 10);
  console.log(`✅ Generated password hash for 'pass123'`);
  console.log(`   Hash: ${passwordHash}\n`);

  // Generate users SQL
  const usersSQL = generateUsersSQL(passwordHash);

  // Generate courses SQL (20 courses)
  const coursesSQL = generateCoursesSQL();

  // Generate sections SQL (2 per course for first 15 courses = 30 sections)
  const sectionsSQL = generateSectionsSQL();

  // Generate enrollments SQL with stress test data
  const enrollmentsSQL = generateEnrollmentsSQL();

  // Create full SQL content
  const sql = `-- Seed Data Script for Enrollment System
-- Generated on: ${new Date().toISOString()}
-- This script populates the database with initial test data
-- Run this after all migrations have been executed
--
-- Schema:
-- - 20 courses (abstract definitions)
-- - 30 sections (first 15 courses × 2 sections each)
-- - 10 students + 2 faculty
-- - CCPROG1-A: Students 1-5 (FULL), CCPROG1-B: Students 6-8 (3/5)
-- - Each student has 2 random graded history courses (NOT CCPROG1)

-- NOTE: All users have the same password: pass123

-- Clear existing data (in order to respect foreign key constraints)
-- Grade service database
TRUNCATE TABLE enrollments CASCADE;

-- Auth service database (run separately if different DB)
-- TRUNCATE TABLE refresh_tokens CASCADE;
-- TRUNCATE TABLE users CASCADE;

-- Course service database
TRUNCATE TABLE sections CASCADE;
TRUNCATE TABLE courses CASCADE;

-- Reset sequences
ALTER SEQUENCE courses_id_seq RESTART WITH 1;
ALTER SEQUENCE sections_id_seq RESTART WITH 1;
ALTER SEQUENCE enrollments_id_seq RESTART WITH 1;

${usersSQL}

${coursesSQL}

${sectionsSQL}

${enrollmentsSQL}

-- Verify data
DO $$
DECLARE
  course_count INTEGER;
  section_count INTEGER;
  enrollment_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO course_count FROM courses;
  SELECT COUNT(*) INTO section_count FROM sections;
  SELECT COUNT(*) INTO enrollment_count FROM enrollments;

  RAISE NOTICE '✅ Seed data inserted successfully:';
  RAISE NOTICE '   - Courses: %', course_count;
  RAISE NOTICE '   - Sections: %', section_count;
  RAISE NOTICE '   - Enrollments: %', enrollment_count;
  RAISE NOTICE '';
  RAISE NOTICE '📋 Test Credentials (all passwords: pass123):';
  RAISE NOTICE '   Students: student1 through student10';
  RAISE NOTICE '   Faculty: faculty1, faculty2';
END $$;

-- Display summary
SELECT 'Courses' as table_name, COUNT(*) as count FROM courses
UNION ALL
SELECT 'Sections', COUNT(*) FROM sections
UNION ALL
SELECT 'Enrollments', COUNT(*) FROM enrollments;

-- Show section enrollment counts
SELECT
  c.code || '-' || s.section_name as section,
  s.enrolled_count || '/' || s.capacity as enrollment
FROM sections s
JOIN courses c ON s.course_id = c.id
ORDER BY c.code, s.section_name;
`;

  // Write to file
  const outputPath = path.join(__dirname, 'seed.sql');
  fs.writeFileSync(outputPath, sql, 'utf8');

  console.log(`✅ Seed data file generated successfully!`);
  console.log(`   Location: ${outputPath}\n`);

  console.log('📋 Data Summary:');
  console.log('   - 20 courses (last 5 have no sections)');
  console.log('   - 30 sections (2 per course for first 15)');
  console.log('   - 10 students + 2 faculty');
  console.log('   - CCPROG1-A: 5 students (FULL)');
  console.log('   - CCPROG1-B: 3 students (3/5)');
  console.log('   - Each student has 2 random graded courses\n');

  console.log('📋 Test Credentials (password: pass123):');
  console.log('   Students: student1 through student10');
  console.log('   Faculty: faculty1, faculty2\n');

  console.log('🚀 To apply seed data:');
  console.log('   1. Run course-service migrations first');
  console.log('   2. Run grade-service migrations');
  console.log('   3. Load auth users (see auth-service seed)');
  console.log('   4. docker exec -i enrollment-db psql -U postgres -d course_db < scripts/seed.sql');
}

function generateUsersSQL(passwordHash) {
  // Users are in the same enrollment_system database
  let sql = `-- =====================================================
-- USERS
-- =====================================================
TRUNCATE TABLE refresh_tokens CASCADE;
TRUNCATE TABLE users CASCADE;
ALTER SEQUENCE users_id_seq RESTART WITH 1;

INSERT INTO users (id, username, password_hash, role, first_name, last_name, email) VALUES
`;

  const users = [];

  // 10 students
  for (let i = 1; i <= 10; i++) {
    users.push(`(${i}, 'student${i}', '${passwordHash}', 'student', 'Student', '${i}', 'student${i}@university.edu')`);
  }

  // 2 faculty
  users.push(`(11, 'faculty1', '${passwordHash}', 'faculty', 'Prof. Robert', 'Smith', 'robert.smith@university.edu')`);
  users.push(`(12, 'faculty2', '${passwordHash}', 'faculty', 'Prof. Emily', 'Johnson', 'emily.johnson@university.edu')`);

  sql += users.join(',\n') + ';\n\n';
  sql += `SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

-- Professor IDs for sections:
-- faculty1 = 11
-- faculty2 = 12
`;

  return sql;
}

function generateCoursesSQL() {
  let sql = `-- =====================================================
-- COURSES (20 courses - abstract definitions)
-- =====================================================
INSERT INTO courses (id, code, name, description) VALUES
`;

  const values = COURSES.map((course, index) => {
    const id = index + 1;
    return `(${id}, '${course.code}', '${course.name}', '${course.description}')`;
  });

  sql += values.join(',\n') + ';\n\n';
  sql += `SELECT setval('courses_id_seq', (SELECT MAX(id) FROM courses));\n`;

  return sql;
}

function generateSectionsSQL() {
  let sql = `-- =====================================================
-- SECTIONS (30 sections - first 15 courses × 2 sections each)
-- Last 5 courses have no sections
-- =====================================================
INSERT INTO sections (id, course_id, section_name, professor_id, capacity, enrolled_count, schedule) VALUES
`;

  const sections = [];
  let sectionId = 1;

  // First 15 courses get 2 sections each (A and B)
  for (let courseId = 1; courseId <= 15; courseId++) {
    const professorId = (courseId % 2 === 0) ? 12 : 11; // Alternate professors

    // Section A
    sections.push(`(${sectionId}, ${courseId}, 'A', ${professorId}, 5, 0, 'MWF 9:00-10:00')`);
    sectionId++;

    // Section B
    sections.push(`(${sectionId}, ${courseId}, 'B', ${professorId === 11 ? 12 : 11}, 5, 0, 'TTh 10:30-12:00')`);
    sectionId++;
  }

  sql += sections.join(',\n') + ';\n\n';
  sql += `SELECT setval('sections_id_seq', (SELECT MAX(id) FROM sections));\n`;

  return sql;
}

function generateEnrollmentsSQL() {
  let sql = `-- =====================================================
-- ENROLLMENTS
-- Stress test: CCPROG1-A (section 1) = FULL, CCPROG1-B (section 2) = 3/5
-- Each student has 2 random graded history courses (NOT CCPROG1)
-- =====================================================

`;

  const enrollments = [];
  let enrollmentId = 1;

  // CCPROG1-A (section_id = 1): Students 1-5 (FULL - 5/5) - all enrolled, no grade
  for (let studentId = 1; studentId <= 5; studentId++) {
    enrollments.push(`(${enrollmentId}, ${studentId}, 1, NULL, NOW() - INTERVAL '${10 + studentId} days')`);
    enrollmentId++;
  }

  // CCPROG1-B (section_id = 2): Students 6-8 (3/5) - all enrolled, no grade
  for (let studentId = 6; studentId <= 8; studentId++) {
    enrollments.push(`(${enrollmentId}, ${studentId}, 2, NULL, NOW() - INTERVAL '${5 + studentId} days')`);
    enrollmentId++;
  }

  // History courses for each student (2 random graded courses, NOT CCPROG1)
  // Use sections from courses 2-15 (section IDs 3-30)
  // Avoid giving same student same course

  const usedCoursesByStudent = {};
  for (let i = 1; i <= 10; i++) {
    usedCoursesByStudent[i] = [1]; // All students already have CCPROG1 (course 1)
  }

  for (let studentId = 1; studentId <= 10; studentId++) {
    let historyCourses = 0;

    while (historyCourses < 2) {
      // Pick random course from 2-15
      const courseId = 2 + Math.floor(Math.random() * 14);

      if (!usedCoursesByStudent[studentId].includes(courseId)) {
        usedCoursesByStudent[studentId].push(courseId);

        // Pick section A or B for this course
        const sectionOffset = Math.random() < 0.5 ? 0 : 1;
        const sectionId = (courseId - 1) * 2 + 1 + sectionOffset;

        // Random grade from valid grades
        const grade = VALID_GRADES[Math.floor(Math.random() * VALID_GRADES.length)];

        // Graded enrollment
        enrollments.push(`(${enrollmentId}, ${studentId}, ${sectionId}, ${grade.toFixed(1)}, NOW() - INTERVAL '${60 + Math.floor(Math.random() * 30)} days')`);
        enrollmentId++;
        historyCourses++;
      }
    }
  }

  sql += `INSERT INTO enrollments (id, student_id, section_id, grade, enrolled_at) VALUES\n`;
  sql += enrollments.join(',\n') + ';\n\n';
  sql += `SELECT setval('enrollments_id_seq', (SELECT MAX(id) FROM enrollments));\n\n`;

  // Update enrolled_count for sections
  sql += `-- Update enrolled_count for all sections
UPDATE sections s
SET enrolled_count = (
  SELECT COUNT(*) FROM enrollments e WHERE e.section_id = s.id
);
`;

  return sql;
}

// Run the generator
generateSeedData()
  .then(() => {
    console.log('\n✨ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error generating seed data:', error);
    process.exit(1);
  });
