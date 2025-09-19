import { Pool } from 'pg';
import { database } from './env';

const pool = new Pool({
  user: database.user,
  host: database.host,
  database: database.name,
  password: database.password,
  port: database.port,
});

export default pool;
