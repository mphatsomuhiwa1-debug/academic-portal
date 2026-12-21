
import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import net from "node:net";
import dns from "node:dns";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured");
}

// Create a TCP socket that resolves Neon to an IPv4 address.
function createIPv4Socket() {
  const socket = new net.Socket();

  // Keep a reference to Node's original connect method.
  const originalConnect = socket.connect.bind(socket);

  // Override connect so DNS resolution happens before TCP connection.
  socket.connect = ((port: number, host: string) => {
    dns.resolve4(host, (error, addresses) => {
      if (error || !addresses.length) {
        socket.destroy(
          error ?? new Error(`No IPv4 addresses found for ${host}`)
        );
        return;
      }

      // Connect using the resolved IPv4 address.
      originalConnect({
        port,
        host: addresses[0],
        family: 4,
      });
    });

    return socket;
  }) as typeof socket.connect;

  return socket;
}

export const pool = new Pool({
  connectionString,
  stream: createIPv4Socket,
  ssl: {
    rejectUnauthorized: true,
  },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

export const db = drizzle({ client: pool });

export async function testDatabaseConnection() {
  try {
    const result = await pool.query("SELECT NOW()");

    console.log("Connected to Neon successfully!");
    console.log("Database time:", result.rows[0]?.now);
  } catch (error) {
    console.error("Database connection failed:", error);
    throw error;
  }
}
