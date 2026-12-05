/**
 * Creates the first super admin (there's no public sign-up for /admin).
 * Run it yourself, once, from the project folder:
 *
 *   npm run admin:create-super
 *
 * It asks for a name, email and password (the password isn't shown or
 * stored anywhere but Neon Auth), creates the account in Neon Auth, gives it
 * the "admin" role and adds it to the staff table as a super admin. After
 * that, add everyone else from the Team page in the dashboard.
 *
 * If an account with that email already exists, it's promoted instead.
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import pg from "pg";

const base = process.env.NEON_AUTH_BASE_URL ?? "";
const dbUrl = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!base || !dbUrl) throw new Error("NEON_AUTH_BASE_URL and DATABASE_URL must be set (.env.local).");

let muted = false;
const out = new Writable({ write: (chunk, _enc, cb) => (muted ? cb() : process.stdout.write(chunk, cb)) });
const rl = createInterface({ input: process.stdin, output: out, terminal: true });
const ask = (q: string, hidden = false) =>
  new Promise<string>((resolve) => {
    process.stdout.write(q);
    muted = hidden;
    rl.question("", (a) => {
      muted = false;
      if (hidden) process.stdout.write("\n");
      resolve(a.trim());
    });
  });

const client = new pg.Client({ connectionString: dbUrl });

async function main() {
  await client.connect();
  const email = (await ask("Email: ")).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("That doesn't look like an email address.");

  let { rows } = await client.query<{ id: string }>(`select id::text from neon_auth."user" where lower(email) = $1`, [email]);
  if (rows.length) {
    console.log("An account with this email exists; promoting it to super admin.");
  } else {
    const name = await ask("Name: ");
    const password = await ask("Password (min 8 characters, hidden): ", true);
    if (password.length < 8) throw new Error("The password needs at least 8 characters.");
    if (password !== (await ask("Repeat password: ", true))) throw new Error("The passwords don't match.");
    const res = await fetch(`${base.replace(/\/$/, "")}/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ email, password, name: name || email }),
    });
    if (!res.ok) throw new Error(`Neon Auth refused the account (${res.status}): ${(await res.text()).slice(0, 300)}`);
    ({ rows } = await client.query<{ id: string }>(`select id::text from neon_auth."user" where lower(email) = $1`, [email]));
    if (!rows.length) throw new Error("The account was created but couldn't be found in neon_auth.user.");
  }

  const id = rows[0].id;
  await client.query("begin");
  await client.query(`update neon_auth."user" set role = 'admin', banned = false where id::text = $1`, [id]);
  await client.query(
    `insert into staff (user_id, level) values ($1, 'super') on conflict (user_id) do update set level = 'super'`,
    [id],
  );
  await client.query("commit");
  console.log(`Done. ${email} is a super admin. Sign in at /admin/sign-in.`);
}

main()
  .catch((e) => {
    console.error(`\n${e instanceof Error ? e.message : e}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await client.end().catch(() => {});
  });
