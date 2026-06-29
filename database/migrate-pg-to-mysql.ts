// @ts-nocheck
import 'dotenv/config';
import mysql from 'mysql2/promise';

async function runMigration() {
  console.log('🚀 Starting PostgreSQL to MySQL data migration...');

  const pgUrl = process.env.PG_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/whatsapp_crm';
  const mysqlUrl = process.env.DATABASE_URL || 'mysql://root:mysql123@localhost:3306/whatsapp_crm';

  console.log(`🔌 PostgreSQL Source: ${pgUrl}`);
  console.log(`🔌 MySQL Destination: ${mysqlUrl}`);

  // Dynamic import of pg so it doesn't cause compilation issues when pg is removed from package.json
  let pg;
  try {
    pg = await import('pg');
  } catch (err) {
    console.error('\n❌ ERROR: To run this migration, you must temporarily install "pg" in your environment.');
    console.error('Run: npm install pg --no-save\n');
    process.exit(1);
  }

  const pgClient = new pg.Client({ connectionString: pgUrl });
  let mysqlConn;

  try {
    await pgClient.connect();
    console.log('✅ Connected to PostgreSQL source.');

    mysqlConn = await mysql.createConnection(mysqlUrl);
    console.log('✅ Connected to MySQL destination.');

    // Order of migration to respect foreign key constraints
    const tables = [
      'companies',
      'services',
      'products',
      'menu_options',
      'faqs',
      'users',
      'leads',
      'conversations',
      'messages',
      'activities',
      'customer_orders',
      'customer_requests'
    ];

    // Disable foreign key checks temporarily during migration to make it robust
    await mysqlConn.query('SET FOREIGN_KEY_CHECKS = 0');

    for (const table of tables) {
      console.log(`📦 Migrating table: ${table}...`);
      
      // Fetch from Postgres
      const { rows } = await pgClient.query(`SELECT * FROM ${table}`);
      console.log(`   Fetched ${rows.length} rows from PostgreSQL.`);

      if (rows.length === 0) {
        continue;
      }

      // Truncate MySQL table to prevent duplicates
      await mysqlConn.query(`DELETE FROM ${table}`);

      // Build batch insert query for MySQL
      const columns = Object.keys(rows[0]);
      const placeholders = columns.map(() => '?').join(', ');
      const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;

      for (const row of rows) {
        const values = columns.map(col => {
          const val = row[col];
          // Handle complex types (like JSONB/JSON)
          if (val !== null && typeof val === 'object' && !(val instanceof Date)) {
            return JSON.stringify(val);
          }
          return val;
        });
        await mysqlConn.execute(sql, values);
      }
      
      console.log(`   Successfully imported ${rows.length} rows into MySQL.`);
    }

    // Re-enable foreign key checks
    await mysqlConn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('🎉 Migration completed successfully!');

  } catch (error: any) {
    console.error('❌ Migration failed:', error.message);
  } finally {
    await pgClient.end().catch(() => {});
    if (mysqlConn) {
      await mysqlConn.end().catch(() => {});
    }
  }
}

runMigration();
