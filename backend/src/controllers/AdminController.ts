import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AdminService, AdminUser } from '../services/AdminService';
import { generateToken } from '../utils/jwt';

export class AdminController {
  private adminService: AdminService;

  constructor() {
    this.adminService = new AdminService();
  }

  async register(req: Request, res: Response) {
    try {
      if (!req.body) {
        return res.status(400).json({
          error: 'Request body is missing. Please ensure Content-Type is application/json'
        });
      }

      const { username, email, password, role = 'admin' } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          error: 'Username and password are required'
        });
      }

      if (role && !['admin', 'super_admin'].includes(role)) {
        return res.status(400).json({
          error: 'Role must be either "admin" or "super_admin"'
        });
      }

      const existingUser = await this.adminService.findByUsername(username);
      if (existingUser) {
        return res.status(409).json({
          error: 'Username already exists'
        });
      }

      if (email) {
        const existingEmail = await this.adminService.findByEmail(email);
        if (existingEmail) {
          return res.status(409).json({
            error: 'Email already exists'
          });
        }
      }

      const adminUser = await this.adminService.create({
        username,
        email: email || null,
        password: password,
        role,
        is_active: true
      });

      const { password_hash, ...userWithoutPassword } = adminUser;
      
      res.status(201).json({
        message: 'Admin user created successfully',
        user: userWithoutPassword
      });

    } catch (error) {
      console.error('Admin registration error:', error);
      res.status(500).json({
        error: 'Internal server error'
      });
    }
  }

  async login(req: Request, res: Response) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          error: 'Username and password are required'
        });
      }

      const admin = await this.adminService.findByUsername(username);

      if (!admin) {
        return res.status(401).json({
          success: false,
          error: 'Invalid username or password'
        });
      }

      if (!admin.is_active) {
        return res.status(403).json({
          success: false,
          error: 'Admin account is not active'
        });
      }

      const isPasswordValid = await bcrypt.compare(password, admin.password_hash);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: 'Invalid username or password'
        });
      }

      const tokenPayload = {
        id: admin.id.toString(),
        username: admin.username,
        role: admin.role,
        isActive: admin.is_active
      };

      const token = generateToken(tokenPayload);

      const { password_hash, ...adminWithoutPassword } = admin;

      res.json({
        success: true,
        message: 'Login successful',
        data: {
          admin: adminWithoutPassword,
          token
        }
      });

    } catch (error) {
      console.error('Admin login error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  async getAdmins(req: Request, res: Response) {
    try {
      const admins = await this.adminService.findAll();

      const adminsWithoutPasswords = admins.map((admin: AdminUser) => {
        const { password_hash, ...adminWithoutPassword } = admin;
        return adminWithoutPassword;
      });

      res.json({
        success: true,
        data: {
          admins: adminsWithoutPasswords,
          count: adminsWithoutPasswords.length
        }
      });

    } catch (error) {
      console.error('Get admins error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

}
