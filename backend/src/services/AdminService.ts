import { DatabaseService } from './DatabaseService';
import bcrypt from 'bcrypt';

export interface CreateAdminData {
  username: string;
  email?: string | null;
  password: string;
  role?: 'admin' | 'super_admin';
  is_active?: boolean;
}

export interface AdminUser {
  id: number;
  username: string;
  email: string | null;
  password_hash: string;
  role: 'admin' | 'super_admin';
  is_active: boolean;
  last_login: Date | null;
  created_at: Date;
  updated_at: Date;
}

export class AdminService {
  private readonly SALT_ROUNDS = 12;

  async create(data: CreateAdminData): Promise<AdminUser> {
    const { username, email, password, role = 'admin', is_active = false } = data;

    // Hash password
    const password_hash = await bcrypt.hash(password, this.SALT_ROUNDS);

    const query = `
      INSERT INTO admin_users (username, email, password_hash, role, is_active)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const result = await DatabaseService.getOne(query, [
      username,
      email,
      password_hash,
      role,
      is_active
    ]);

    return result;
  }

  async findByUsername(username: string): Promise<AdminUser | null> {
    const query = 'SELECT * FROM admin_users WHERE username = $1';
    return await DatabaseService.getOne(query, [username]);
  }

  async findByEmail(email: string): Promise<AdminUser | null> {
    const query = 'SELECT * FROM admin_users WHERE email = $1';
    return await DatabaseService.getOne(query, [email]);
  }

  async verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  async authenticate(username: string, password: string): Promise<AdminUser | null> {
    const admin = await this.findByUsername(username);
    
    if (!admin) {
      return null;
    }

    const isPasswordValid = await this.verifyPassword(password, admin.password_hash);
    
    if (!isPasswordValid) {
      return null;
    }

    // Update last login
    await this.updateLastLogin(admin.id);

    return admin;
  }

  async updateLastLogin(id: number): Promise<void> {
    const query = `
      UPDATE admin_users 
      SET last_login = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `;

    await DatabaseService.execute(query, [id]);
  }

  async findAll(): Promise<AdminUser[]> {
    const query = 'SELECT * FROM admin_users ORDER BY created_at DESC';
    return await DatabaseService.getMany(query);
  }
}
