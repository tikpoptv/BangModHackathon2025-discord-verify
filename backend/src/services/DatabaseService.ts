import pool from '../config/database';

export class DatabaseService {
  static async query(text: string, params?: any[]): Promise<any> {
    try {
      const result = await pool.query(text, params);
      return result;
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    }
  }

  static async getOne(text: string, params?: any[]): Promise<any> {
    const result = await this.query(text, params);
    return result.rows[0] || null;
  }

  static async getMany(text: string, params?: any[]): Promise<any[]> {
    const result = await this.query(text, params);
    return result.rows;
  }

  static async execute(text: string, params?: any[]): Promise<any> {
    return await this.query(text, params);
  }

  static async transaction(callback: (client: any) => Promise<any>): Promise<any> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async testConnection(): Promise<boolean> {
    try {
      await this.query('SELECT 1');
      return true;
    } catch (error) {
      console.error('Database connection test failed:', error);
      return false;
    }
  }
}
