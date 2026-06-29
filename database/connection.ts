import dotenv from 'dotenv';
dotenv.config({ override: true });
import mysql from 'mysql2/promise';
import { queryMemory, seedMemoryStore } from './memoryStore';

let connectionString = process.env.DATABASE_URL || 'mysql://root:mysql123@localhost:3306/whatsapp_crm';
if (connectionString.startsWith('DATABASE_URL=')) {
  connectionString = connectionString.substring('DATABASE_URL='.length);
}

// Create MySQL connection pool
export const pool = mysql.createPool(connectionString);

let isConnected = false;
let useMemoryFallback = false;
let memorySeeded = false;

export async function testConnection(): Promise<boolean> {
  const isProd = process.env.NODE_ENV === 'production';
  const fallbackEnabled = process.env.ENABLE_FALLBACK === 'true';

  if (process.env.FORCE_MEMORY_FALLBACK === 'true') {
    useMemoryFallback = true;
    if (!memorySeeded) {
      console.log('[DEV MODE]');
      console.log('Forced in-memory fallback mode.');
      seedMemoryStore();
      memorySeeded = true;
    }
    return false;
  }

  try {
    const [rows] = await pool.query('SELECT 1');
    isConnected = true;
    useMemoryFallback = false;
    
    if (isProd) {
      console.log('Database Mode : MySQL');
      console.log('Environment : Production');
      console.log('Fallback : Disabled');
    } else {
      console.log('Database Mode : MySQL');
      console.log('Environment : Development');
      console.log('Fallback : Disabled (MySQL Connected)');
    }
    return true;
  } catch (err: any) {
    isConnected = false;
    
    if (fallbackEnabled) {
      useMemoryFallback = true;
      if (!memorySeeded) {
        console.log('[DEV MODE]');
        console.log('MySQL unavailable.');
        console.log('Using in-memory fallback.');
        seedMemoryStore();
        memorySeeded = true;
      }
      console.log('Database Mode : Memory Fallback');
      console.log('Environment :', isProd ? 'Production' : 'Development');
      console.log('Fallback : Enabled');
      console.log('Reason : MySQL unavailable');
      return false;
    } else {
      console.error('[ERROR]');
      console.error('Unable to connect to MySQL.\n');
      console.error('Application startup aborted.');
      console.error('MySQL connection failed.');
      console.error('Shutting down server.');
      process.exit(1);
    }
  }
}

export async function getDbStatus(): Promise<{ database: 'mysql' | 'fallback'; connected: boolean }> {
  try {
    const [rows] = await pool.query('SELECT 1');
    isConnected = true;
    return { database: useMemoryFallback ? 'fallback' : 'mysql', connected: true };
  } catch (err) {
    isConnected = false;
    return { database: useMemoryFallback ? 'fallback' : 'mysql', connected: false };
  }
}

export async function query(text: string, params?: any[]) {
  const start = Date.now();
  
  if (process.env.FORCE_MEMORY_FALLBACK === 'true') {
    useMemoryFallback = true;
  }

  if (useMemoryFallback) {
    console.log(`[MEMORY]\n${text}`);
    const res = await queryMemory(text, params);
    return res;
  }

  console.log(`[MYSQL]\n${text}`);

  try {
    const [rawRows] = await pool.query(text, params);
    const duration = Date.now() - start;
    isConnected = true;
    
    let rows: any[] = [];
    let rowCount = 0;

    if (Array.isArray(rawRows)) {
      rows = rawRows;
      rowCount = rows.length;
    } else if (rawRows) {
      const header = rawRows as any;
      rows = [];
      rowCount = header.affectedRows || 0;
    }

    return { rows, rowCount };
  } catch (err: any) {
    // If MySQL connection is lost / fails during execution, fallback if enabled
    if (
      err.message.includes('ECONNREFUSED') || 
      err.message.includes('getaddrinfo') || 
      err.message.includes('connection timeout') ||
      err.message.includes('timeout') ||
      err.code === 'ECONNREFUSED'
    ) {
      isConnected = false;
      const isProd = process.env.NODE_ENV === 'production';
      const fallbackEnabled = process.env.ENABLE_FALLBACK === 'true';

      if (fallbackEnabled) {
        useMemoryFallback = true;
        if (!memorySeeded) {
          console.log('[DEV MODE]');
          console.log('MySQL unavailable.');
          console.log('Using in-memory fallback.');
          seedMemoryStore();
          memorySeeded = true;
        }
        console.log(`[MEMORY]\n${text}`);
        const res = await queryMemory(text, params);
        return res;
      }
    }
    throw err;
  }
}
