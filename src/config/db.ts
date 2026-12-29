
import { Pool } from "pg";
import config from "./env";

if (!config.databaseUrl) {
  throw new Error("DATABASE_URL is missing");
}

const pool = new Pool({
  connectionString: config.databaseUrl,
});

const connectDB = async (): Promise<void> => {
  await pool.query("SELECT 1");
  console.log("PostgreSQL connected successfully");
};

export { pool, connectDB };
