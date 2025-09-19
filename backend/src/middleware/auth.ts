import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { jwt as jwtConfig } from '../config/env';
import { DatabaseService } from '../services/DatabaseService';

// Extend Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        username: string;
        role: string;
        isActive: boolean;
      };
    }
  }
}

export interface JWTPayload {
  id: string;
  username: string;
  role: string;
  isActive: boolean;
}

export const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      error: 'Access token required' 
    });
  }

  try {
    const decoded = jwt.verify(token, jwtConfig.secret) as JWTPayload;
    
    // Verify user still exists and is active
    const userQuery = 'SELECT id, username, role, is_active FROM admin_users WHERE id = $1';
    const userResult = await DatabaseService.query(userQuery, [decoded.id]);

    if (userResult.rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        error: 'User not found' 
      });
    }

    const user = userResult.rows[0];
    if (!user.is_active) {
      return res.status(401).json({ 
        success: false, 
        error: 'Account is not active' 
      });
    }

    // Attach user info to request
    req.user = {
      id: user.id.toString(),
      username: user.username,
      role: user.role,
      isActive: user.is_active
    };

    next();
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(403).json({ 
      success: false, 
      error: 'Invalid or expired token' 
    });
  }
};

export const requireRole = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        error: 'Authentication required' 
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        error: 'Insufficient permissions' 
      });
    }

    next();
  };
};

export const requireAdmin = requireRole(['admin', 'super_admin']);
export const requireSuperAdmin = requireRole(['super_admin']);
