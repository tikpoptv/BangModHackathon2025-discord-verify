-- Migration: Add foreign key constraints
-- Description: Add foreign key constraints between users and students tables
-- Created: 2025-09-14

-- Add foreign key constraint from users to students
ALTER TABLE users 
ADD CONSTRAINT fk_users_student_profile_id 
FOREIGN KEY (student_profile_id) REFERENCES students(id) ON DELETE SET NULL;

-- Add foreign key constraint from students to users
ALTER TABLE students 
ADD CONSTRAINT fk_students_user_id 
FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

-- Add comments
COMMENT ON CONSTRAINT fk_users_student_profile_id ON users IS 'Foreign key to students table';
COMMENT ON CONSTRAINT fk_students_user_id ON students IS 'Foreign key to users table';
