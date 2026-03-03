import { Pool } from "pg";

const pool = new Pool({
  host: process.env.DB_HOST ?? "localhost",
  port: Number(process.env.DB_PORT ?? 5432),
  user: process.env.DB_USER ?? process.env.POSTGRES_USER ?? "postgres",
  password: process.env.DB_PASSWORD ?? process.env.POSTGRES_PASSWORD ?? "postgres",
  database: process.env.DB_NAME ?? process.env.POSTGRES_DB ?? "mcp_lab",
});

export default pool;
