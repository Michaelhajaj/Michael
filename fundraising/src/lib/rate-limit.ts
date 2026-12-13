import { one } from "./db";

/** Fixed-window limiter stored in Postgres (works on serverless). Returns true when the request is allowed. */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<boolean> {
  const row = await one<{ count: number }>(
    `insert into rate_limits (key, window_start, count) values ($1, now(), 1)
     on conflict (key) do update set
       count = case when rate_limits.window_start < now() - make_interval(secs => $2) then 1 else rate_limits.count + 1 end,
       window_start = case when rate_limits.window_start < now() - make_interval(secs => $2) then now() else rate_limits.window_start end
     returning count`,
    [key, windowSec],
  );
  return (row?.count ?? 1) <= limit;
}
