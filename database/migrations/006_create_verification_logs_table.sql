-- Migration: Create verification_logs table
-- Description: Table for storing verification activity logs
-- Created: 2025-09-14

CREATE TABLE IF NOT EXISTS verification_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL CHECK (action IN ('register', 'verify', 'reject', 'resend_token', 'update_profile', 'pending_admin_review')),
    approved_by INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
    details JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_verification_logs_user_id ON verification_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_verification_logs_action ON verification_logs(action);
CREATE INDEX IF NOT EXISTS idx_verification_logs_approved_by ON verification_logs(approved_by);
CREATE INDEX IF NOT EXISTS idx_verification_logs_created_at ON verification_logs(created_at);

-- Add comment to table
COMMENT ON TABLE verification_logs IS 'Log of all verification activities';
COMMENT ON COLUMN verification_logs.action IS 'Action: register, verify, reject, resend_token, update_profile, pending_admin_review';
COMMENT ON COLUMN verification_logs.approved_by IS 'Admin user who approved this action (NULL for user actions)';
COMMENT ON COLUMN verification_logs.details IS 'Additional details in JSON format';
