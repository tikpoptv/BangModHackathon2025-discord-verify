-- Migration: Create students table
-- Description: Table for storing basic student information for Bangmod Hackathon
-- Created: 2025-09-14

CREATE TABLE IF NOT EXISTS students (
    id SERIAL PRIMARY KEY,
    user_id INTEGER,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
    school_id INTEGER REFERENCES schools(id) ON DELETE RESTRICT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_students_user_id ON students(user_id);
CREATE INDEX IF NOT EXISTS idx_students_team_id ON students(team_id);
CREATE INDEX IF NOT EXISTS idx_students_school_id ON students(school_id);

-- Add comment to table
COMMENT ON TABLE students IS 'Basic student information for Bangmod Hackathon';
COMMENT ON COLUMN students.first_name IS 'Student first name';
COMMENT ON COLUMN students.last_name IS 'Student last name';
COMMENT ON COLUMN students.team_id IS 'Foreign key to teams table (optional)';
COMMENT ON COLUMN students.school_id IS 'Foreign key to schools table';
