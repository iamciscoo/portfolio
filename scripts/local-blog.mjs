import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";

// Run after the isolated CLI stack starts. Never accept a remote URL or key.
const path = ".env.blog.local";
const credentials = ".env.blog-test.local";
const config = JSON.parse(readFileSync("supabase/config.jsonc", "utf8"));
const docker = (...args) =>
  execFileSync("docker", args, { encoding: "utf8" }).trim();
const gateway = "supabase_kong_" + config.project_id;
const settings = JSON.parse(readFileSync(0, "utf8"));
const api = "http://127.0.0.1:" + config.api.port;
const key = settings.PUBLISHABLE_KEY;
const adminKey = settings.SERVICE_ROLE_KEY;
if (
  settings.API_URL !== api ||
  !key ||
  !adminKey ||
  !docker("port", gateway, "8000/tcp").includes(":" + config.api.port)
)
  throw Error("Check local Supabase gateway and port.");
const secret = () => randomBytes(32).toString("hex");
if (!existsSync(path))
  writeFileSync(
    path,
    "SUPABASE_URL=" +
      api +
      "\nSUPABASE_PUBLISHABLE_KEY=" +
      key +
      "\nBLOG_SECRET=" +
      secret() +
      "\n",
    { flag: "wx", mode: 0o600 },
  );
const local = parseEnv(readFileSync(path, "utf8"));
if (
  local.SUPABASE_URL !== api ||
  local.SUPABASE_PUBLISHABLE_KEY !== key ||
  !local.BLOG_SECRET
)
  throw Error("Existing local config does not match the isolated stack.");
if (!existsSync(credentials))
  writeFileSync(
    credentials,
    "BLOG_TEST_EMAIL=editor@example.test\nBLOG_TEST_PASSWORD=" +
      secret() +
      "Aa1!\n",
    { flag: "wx", mode: 0o600 },
  );
const { BLOG_TEST_EMAIL: email, BLOG_TEST_PASSWORD: password } = parseEnv(
  readFileSync(credentials, "utf8"),
);
const db = createClient(api, adminKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const users = await db.auth.admin.listUsers();
if (users.error) throw users.error;
let owner = users.data.users.find((user) => user.email === email);
if (!owner) {
  const result = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (result.error) throw result.error;
  owner = result.data.user;
}
const hash = createHash("sha256").update(local.BLOG_SECRET).digest("hex");
if (!/^[a-f0-9-]{36}$/.test(owner.id)) throw Error("Invalid user ID");
docker(
  "exec",
  "supabase_db_" + config.project_id,
  "psql",
  "-U",
  "postgres",
  "-v",
  "ON_ERROR_STOP=1",
  "-c",
  "insert into portfolio_private.settings(owner_id,key_hash) values ('" +
    owner.id +
    "','" +
    hash +
    "') on conflict(singleton) do update set key_hash=excluded.key_hash where settings.owner_id=excluded.owner_id",
);
console.log(
  "Local editor credentials are in .env.blog-test.local. No hosted database was used.",
);
