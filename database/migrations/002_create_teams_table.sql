-- Migration: Create teams table
-- Description: Table for storing team information
-- Created: 2025-09-14

CREATE TABLE IF NOT EXISTS teams (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    team_number VARCHAR(20),
    description TEXT,
    school_id INTEGER REFERENCES schools(id) ON DELETE RESTRICT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT teams_school_name_unique UNIQUE (school_id, name)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_teams_name ON teams(name);
CREATE INDEX IF NOT EXISTS idx_teams_team_number ON teams(team_number);
CREATE INDEX IF NOT EXISTS idx_teams_school_id ON teams(school_id);

-- Add comment to table
COMMENT ON TABLE teams IS 'Team information for Bangmod Hackathon';
COMMENT ON COLUMN teams.name IS 'Team name (unique within each school)';
COMMENT ON COLUMN teams.team_number IS 'Team number (optional identifier)';
COMMENT ON CONSTRAINT teams_school_name_unique ON teams IS 'Team name must be unique within each school';
COMMENT ON COLUMN teams.description IS 'Team description (optional)';
COMMENT ON COLUMN teams.school_id IS 'Foreign key to schools table';
