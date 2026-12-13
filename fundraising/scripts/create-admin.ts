import { pool } from "../src/lib/db";
import { hashPassword } from "../src/lib/auth";

// usage: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='long passphrase' npm run admin:create
async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (>= 12 chars)");
  await pool.query("insert into admin_users (email, password_hash, role) values ($1,$2,'owner') on conflict (email) do update set password_hash = excluded.password_hash, token_version = admin_users.token_version + 1, failed_attempts = 0, locked_until = null", [email, await hashPassword(password)]);
  console.log("owner account ready");
  await pool.end();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
