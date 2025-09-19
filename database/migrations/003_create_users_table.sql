-- Migration: Create users table
-- Description: Table for storing Discord user verification data
-- Created: 2025-09-14

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    discord_id VARCHAR(20) UNIQUE NOT NULL,
    discord_username VARCHAR(100) NOT NULL,
    discord_display_name VARCHAR(100),
    verification_status VARCHAR(20) DEFAULT 'pending' CHECK (verification_status IN ('pending', 'submitted', 'under_review', 'verified', 'rejected')),
    verification_token VARCHAR(255),
    verified_at TIMESTAMP,
    approved_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    student_profile_id INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_discord_id ON users(discord_id);
CREATE INDEX IF NOT EXISTS idx_users_verification_status ON users(verification_status);
CREATE INDEX IF NOT EXISTS idx_users_verification_token ON users(verification_token);
CREATE INDEX IF NOT EXISTS idx_users_approved_by ON users(approved_by);
CREATE INDEX IF NOT EXISTS idx_users_student_profile_id ON users(student_profile_id);

-- Add comment to table
COMMENT ON TABLE users IS 'Discord user verification data for Bangmod Hackathon';
COMMENT ON COLUMN users.discord_id IS 'Discord user ID (snowflake)';
COMMENT ON COLUMN users.verification_status IS 'Status: pending, submitted, under_review, verified, rejected';
COMMENT ON COLUMN users.verification_token IS 'Unique token for email verification';
COMMENT ON COLUMN users.approved_by IS 'Admin user ID who approved this verification';
COMMENT ON COLUMN users.student_profile_id IS 'Foreign key to students table';
