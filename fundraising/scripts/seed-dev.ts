import { pool } from "../src/lib/db";

// DEV ONLY. Creates clearly-marked demo donations (is_demo = true). Refuses to run in production.
async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed in production");
  if (process.argv.includes("--clean")) {
    await pool.query("delete from donations where is_demo");
    console.log("demo rows removed");
  } else {
    const amounts = [36, 72, 100, 180, 360, 500, 1000, 100, 36, 180, 250, 72];
    for (let i = 0; i < amounts.length; i++) {
      const msg = i % 3 === 0 ? "[DEV-DEMO] הודעת בדיקה — לא תורם אמיתי" : null;
      await pool.query(
        `insert into donations (idempotency_key, amount_agorot, provider, status, paid_at, donor_name, show_name, donor_email, message, show_message, message_status, fee_agorot, is_demo)
         values ($1,$2,'mock','paid', now() - ($3 || ' days')::interval, $4, $5, 'demo@example.invalid', $6, $7, $8, $9, true) on conflict do nothing`,
        ["demo-" + i, amounts[i] * 100, String(i), `[DEV-DEMO] תורם ${i + 1}`, i % 2 === 0, msg, !!msg, msg ? "approved" : "pending", Math.round(amounts[i] * 2.5)],
      );
    }
    await pool.query("update campaign set donations_enabled = true where id = 1");
    console.log("demo donations created (flagged is_demo; hidden automatically in production). Donations enabled for dev.");
  }
  await pool.end();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
