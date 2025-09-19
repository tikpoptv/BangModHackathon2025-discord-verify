-- Migration: Create schools table
-- Description: Table for storing school information
-- Created: 2025-09-14

CREATE TABLE IF NOT EXISTS schools (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    type VARCHAR(50) CHECK (type IN ('high_school', 'university', 'vocational', 'other')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_schools_name ON schools(name);
CREATE INDEX IF NOT EXISTS idx_schools_type ON schools(type);

-- Add comment to table
COMMENT ON TABLE schools IS 'School information for Bangmod Hackathon';
COMMENT ON COLUMN schools.name IS 'School name';
COMMENT ON COLUMN schools.type IS 'School type: high_school, university, vocational, other';
