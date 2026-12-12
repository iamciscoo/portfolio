import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { randomUUID, createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const {
  SUPABASE_URL: url,
  SUPABASE_PUBLISHABLE_KEY: key,
  BLOG_SECRET: secret,
  BLOG_TEST_EMAIL: email,
  BLOG_TEST_PASSWORD: password,
} = process.env;
assert.equal(url, "http://127.0.0.1:55421", "Run only against local Supabase");
const guest = createClient(url, key),
  owner = createClient(url, key);
const { error } = await owner.auth.signInWithPassword({ email, password });
assert.ifError(error);
assert.equal((await owner.rpc("blog_owner")).data, true);
const id = randomUUID(),
  path = id + ".webp",
  bucket = "portfolio-journal";
const post = {
  id,
  slug: id,
  title: "Access test",
  body: "Temporary",
  images: [{ path }],
};
const posts = () => owner.from("blog_posts");
const check = async (request) => {
  const { data, error } = await request;
  assert.ifError(error);
  return data;
};
const network = createHash("sha256").update(id).digest("hex");
const send = (args = {}) =>
  check(
    guest.rpc("blog_submit", {
      secret,
      network,
      reader: network,
      target: id,
      action: "add",
      reaction: "like",
      ...args,
    }),
  );
const visible = async () =>
  check(guest.from("blog_posts").select("id").eq("id", id));
const media = () => guest.storage.from(bucket).download(path);
assert.ok((await guest.from("blog_posts").insert(post)).error);
try {
  await check(posts().insert(post));
  await check(
    owner.storage
      .from(bucket)
      .upload(
        path,
        readFileSync("public/images/profile/cisco-boat-smile.webp"),
        { contentType: "image/webp" },
      ),
  );
  assert.deepEqual(await visible(), []);
  assert.ok((await media()).error);
  assert.equal(await send(), "missing");
  const token = randomUUID();
  const track = (event, params = {}) =>
    check(
      guest.rpc("blog_track", {
        secret,
        network,
        event,
        target: id,
        token,
        ...params,
      }),
    );
  assert.equal(await track("view"), false);
  assert.ok((await guest.rpc("blog_insights", { ids: [id] })).error);
  await check(
    posts()
      .update({ published_at: new Date(Date.now() + 3600000).toISOString() })
      .eq("id", id),
  );
  assert.deepEqual(await visible(), []);
  assert.ok((await media()).error);
  await check(
    posts()
      .update({ published_at: new Date(Date.now() - 10000).toISOString() })
      .eq("id", id),
  );
  assert.deepEqual(await visible(), [{ id }]);
  assert.ok((await media()).data);
  assert.equal(await track("view", { secret: "invalid" }), false);
  assert.equal(await track("view"), true);
  assert.equal(await track("view"), false);
  assert.equal(await track("read"), false);
  assert.equal(await track("share", { token: randomUUID() }), true);
  const report = await check(
    owner.rpc("blog_insights", { ids: [id], days: 7 }),
  );
  assert.equal(report.posts[id].views, 1);
  assert.equal(report.posts[id].reads, 0);
  assert.equal(report.posts[id].shares, 1);
  assert.equal(await send({ secret: "wrong" }), "denied");
  assert.equal(await send(), "ok");
  assert.equal(await send(), "ok");
  assert.equal(
    (await check(guest.rpc("blog_counts", { ids: [id] })))[0].total,
    1,
  );
  assert.ok((await guest.from("blog_reactions").select()).error);
  assert.ok(
    (
      await guest
        .from("blog_comments")
        .insert({ post_id: id, name: "test", message: "test", approved: true })
    ).error,
  );
  for (let i = 0; i < 6; i++)
    assert.equal(
      await send({ action: "comment", author: "Visitor", content: "Hello" }),
      i < 5 ? "ok" : "limited",
    );
  const replies = () =>
    check(guest.from("blog_comments").select().eq("post_id", id));
  assert.equal((await replies()).length, 0);
  await check(
    owner.from("blog_comments").update({ approved: true }).eq("post_id", id),
  );
  assert.equal((await replies()).length, 5);
  await check(posts().update({ published_at: null }).eq("id", id));
  assert.equal((await replies()).length, 0);
  assert.ok((await media()).error);
  console.log("Local Supabase access checks passed.");
} finally {
  await check(posts().delete().eq("id", id));
  await check(owner.storage.from(bucket).remove([path]));
}
