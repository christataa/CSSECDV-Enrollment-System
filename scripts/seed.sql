-- Seed Data Script for Enrollment System
-- Generated on: 2025-12-06T15:48:02.043Z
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

-- =====================================================
-- USERS
-- =====================================================
TRUNCATE TABLE refresh_tokens CASCADE;
TRUNCATE TABLE users CASCADE;
ALTER SEQUENCE users_id_seq RESTART WITH 1;

INSERT INTO users (id, username, password_hash, role, first_name, last_name, email) VALUES
(1, 'student1', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'student', 'Student', '1', 'student1@university.edu'),
(2, 'student2', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'student', 'Student', '2', 'student2@university.edu'),
(3, 'student3', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'student', 'Student', '3', 'student3@university.edu'),
(4, 'student4', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'student', 'Student', '4', 'student4@university.edu'),
(5, 'student5', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'student', 'Student', '5', 'student5@university.edu'),
(6, 'student6', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'student', 'Student', '6', 'student6@university.edu'),
(7, 'student7', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'student', 'Student', '7', 'student7@university.edu'),
(8, 'student8', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'student', 'Student', '8', 'student8@university.edu'),
(9, 'student9', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'student', 'Student', '9', 'student9@university.edu'),
(10, 'student10', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'student', 'Student', '10', 'student10@university.edu'),
(11, 'faculty1', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'faculty', 'Prof. Robert', 'Smith', 'robert.smith@university.edu'),
(12, 'faculty2', '$2a$10$pp0T5EeelJeHt6d43HSIfewPlJK9zq48QE4VjTp.5.N5kHhWD0oru', 'faculty', 'Prof. Emily', 'Johnson', 'emily.johnson@university.edu');

SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

-- Professor IDs for sections:
-- faculty1 = 11
-- faculty2 = 12


-- =====================================================
-- COURSES (20 courses - abstract definitions)
-- =====================================================
INSERT INTO courses (id, code, name, description) VALUES
(1, 'CCPROG1', 'Logic Formulation and Introductory Programming', 'Introduction to programming logic and Python basics'),
(2, 'CCPROG2', 'Programming with Structured Data Types', 'Arrays, structs, and file handling'),
(3, 'CCPROG3', 'Object-Oriented Programming', 'OOP concepts with Java'),
(4, 'CCDSTRU', 'Discrete Structures', 'Mathematical foundations for computing'),
(5, 'CCDSALG', 'Data Structures and Algorithms', 'Common data structures and algorithm design'),
(6, 'CSOPESY', 'Operating Systems', 'OS concepts and system programming'),
(7, 'CSARCH1', 'Introduction to Computer Organization', 'Computer architecture basics'),
(8, 'CSARCH2', 'Computer Organization and Architecture', 'Advanced architecture concepts'),
(9, 'CSNETWK', 'Introduction to Computer Networks', 'Networking fundamentals'),
(10, 'CSSWENG', 'Software Engineering', 'Software development methodologies'),
(11, 'CSINTSY', 'Intelligent Systems', 'Introduction to AI and machine learning'),
(12, 'CSMODEL', 'Modeling and Simulation', 'Simulation techniques and modeling'),
(13, 'CSWEB01', 'Web Application Development', 'Frontend and backend web development'),
(14, 'CSMOBIL', 'Mobile Application Development', 'iOS and Android development'),
(15, 'CSSECDV', 'Secure Software Development', 'Security in software engineering'),
(16, 'CSTHEOF', 'Theory of Computation', 'Automata theory and formal languages'),
(17, 'CSGRAPH', 'Computer Graphics', '2D and 3D graphics programming'),
(18, 'CSBIGDT', 'Big Data Analytics', 'Large-scale data processing'),
(19, 'CSCLOUD', 'Cloud Computing', 'Cloud services and deployment'),
(20, 'CSBLOCK', 'Blockchain Technology', 'Distributed ledger technology');

SELECT setval('courses_id_seq', (SELECT MAX(id) FROM courses));


-- =====================================================
-- SECTIONS (30 sections - first 15 courses × 2 sections each)
-- Last 5 courses have no sections
-- =====================================================
INSERT INTO sections (id, course_id, section_name, professor_id, capacity, enrolled_count, schedule) VALUES
(1, 1, 'A', 11, 5, 0, 'MWF 9:00-10:00'),
(2, 1, 'B', 12, 5, 0, 'TTh 10:30-12:00'),
(3, 2, 'A', 12, 5, 0, 'MWF 9:00-10:00'),
(4, 2, 'B', 11, 5, 0, 'TTh 10:30-12:00'),
(5, 3, 'A', 11, 5, 0, 'MWF 9:00-10:00'),
(6, 3, 'B', 12, 5, 0, 'TTh 10:30-12:00'),
(7, 4, 'A', 12, 5, 0, 'MWF 9:00-10:00'),
(8, 4, 'B', 11, 5, 0, 'TTh 10:30-12:00'),
(9, 5, 'A', 11, 5, 0, 'MWF 9:00-10:00'),
(10, 5, 'B', 12, 5, 0, 'TTh 10:30-12:00'),
(11, 6, 'A', 12, 5, 0, 'MWF 9:00-10:00'),
(12, 6, 'B', 11, 5, 0, 'TTh 10:30-12:00'),
(13, 7, 'A', 11, 5, 0, 'MWF 9:00-10:00'),
(14, 7, 'B', 12, 5, 0, 'TTh 10:30-12:00'),
(15, 8, 'A', 12, 5, 0, 'MWF 9:00-10:00'),
(16, 8, 'B', 11, 5, 0, 'TTh 10:30-12:00'),
(17, 9, 'A', 11, 5, 0, 'MWF 9:00-10:00'),
(18, 9, 'B', 12, 5, 0, 'TTh 10:30-12:00'),
(19, 10, 'A', 12, 5, 0, 'MWF 9:00-10:00'),
(20, 10, 'B', 11, 5, 0, 'TTh 10:30-12:00'),
(21, 11, 'A', 11, 5, 0, 'MWF 9:00-10:00'),
(22, 11, 'B', 12, 5, 0, 'TTh 10:30-12:00'),
(23, 12, 'A', 12, 5, 0, 'MWF 9:00-10:00'),
(24, 12, 'B', 11, 5, 0, 'TTh 10:30-12:00'),
(25, 13, 'A', 11, 5, 0, 'MWF 9:00-10:00'),
(26, 13, 'B', 12, 5, 0, 'TTh 10:30-12:00'),
(27, 14, 'A', 12, 5, 0, 'MWF 9:00-10:00'),
(28, 14, 'B', 11, 5, 0, 'TTh 10:30-12:00'),
(29, 15, 'A', 11, 5, 0, 'MWF 9:00-10:00'),
(30, 15, 'B', 12, 5, 0, 'TTh 10:30-12:00');

SELECT setval('sections_id_seq', (SELECT MAX(id) FROM sections));


-- =====================================================
-- ENROLLMENTS
-- Stress test: CCPROG1-A (section 1) = FULL, CCPROG1-B (section 2) = 3/5
-- Each student has 2 random graded history courses (NOT CCPROG1)
-- =====================================================

INSERT INTO enrollments (id, student_id, section_id, grade, enrolled_at) VALUES
(1, 1, 1, NULL, NOW() - INTERVAL '11 days'),
(2, 2, 1, NULL, NOW() - INTERVAL '12 days'),
(3, 3, 1, NULL, NOW() - INTERVAL '13 days'),
(4, 4, 1, NULL, NOW() - INTERVAL '14 days'),
(5, 5, 1, NULL, NOW() - INTERVAL '15 days'),
(6, 6, 2, NULL, NOW() - INTERVAL '11 days'),
(7, 7, 2, NULL, NOW() - INTERVAL '12 days'),
(8, 8, 2, NULL, NOW() - INTERVAL '13 days'),
(9, 1, 16, 3.5, NOW() - INTERVAL '67 days'),
(10, 1, 25, 1.5, NOW() - INTERVAL '81 days'),
(11, 2, 30, 2.5, NOW() - INTERVAL '81 days'),
(12, 2, 7, 2.0, NOW() - INTERVAL '70 days'),
(13, 3, 15, 2.0, NOW() - INTERVAL '60 days'),
(14, 3, 28, 1.0, NOW() - INTERVAL '68 days'),
(15, 4, 14, 1.0, NOW() - INTERVAL '68 days'),
(16, 4, 11, 3.5, NOW() - INTERVAL '70 days'),
(17, 5, 27, 2.0, NOW() - INTERVAL '65 days'),
(18, 5, 24, 1.5, NOW() - INTERVAL '65 days'),
(19, 6, 14, 4.0, NOW() - INTERVAL '71 days'),
(20, 6, 23, 3.0, NOW() - INTERVAL '77 days'),
(21, 7, 24, 3.0, NOW() - INTERVAL '73 days'),
(22, 7, 11, 3.0, NOW() - INTERVAL '63 days'),
(23, 8, 22, 4.0, NOW() - INTERVAL '80 days'),
(24, 8, 28, 3.5, NOW() - INTERVAL '62 days'),
(25, 9, 17, 2.0, NOW() - INTERVAL '66 days'),
(26, 9, 16, 3.0, NOW() - INTERVAL '84 days'),
(27, 10, 26, 1.0, NOW() - INTERVAL '74 days'),
(28, 10, 14, 4.0, NOW() - INTERVAL '89 days');

SELECT setval('enrollments_id_seq', (SELECT MAX(id) FROM enrollments));

-- Update enrolled_count for all sections
UPDATE sections s
SET enrolled_count = (
  SELECT COUNT(*) FROM enrollments e WHERE e.section_id = s.id
);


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
