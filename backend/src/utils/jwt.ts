import jwt from 'jsonwebtoken';
import { jwt as jwtConfig } from '../config/env';

export interface JWTPayload {
  id: string;
  username: string;
  role: string;
  isActive: boolean;
}

export const generateToken = (payload: JWTPayload): string => {
  return jwt.sign(payload, jwtConfig.secret, { 
    expiresIn: jwtConfig.expiresIn
  } as jwt.SignOptions);
};
