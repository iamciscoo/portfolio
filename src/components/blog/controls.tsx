"use client";
import { useActionState, useState, useTransition } from "react";
import { login, moderate, deleteMedia } from "@/lib/blog/admin";
export function Login() {
  const [error, action, pending] = useActionState(login, "");
  return (
    <form className="editor-login" action={action}>
      <h1>Journal sign in</h1>
      <label>
        Email
        <input type="email" name="email" autoComplete="username" required />
      </label>
      <label>
        Password
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="button" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
export function Control({
  action,
  id,
}: {
  action: Parameters<typeof moderate>[0] | "image";
  id: string;
}) {
  const [pending, start] = useTransition(),
    [error, setError] = useState(false);
  const label =
    action === "approve" ? "Approve" : action === "hide" ? "Hide" : "Delete";
  function click() {
    if (
      label === "Delete" &&
      !confirm(
        action === "post"
          ? "Delete this post and all its comments and reactions? Images will stay in the library."
          : "Delete this item permanently?",
      )
    )
      return;
    start(async () => {
      try {
        setError(
          !(await (action === "image"
            ? deleteMedia(id)
            : moderate(action, id))),
        );
      } catch {
        setError(true);
      }
    });
  }
  return (
    <>
      <button disabled={pending} onClick={click}>
        {label}
      </button>
      {error && (
        <span role="alert">
          {action === "image"
            ? "Remove this image from saved posts first."
            : "Action failed. Refresh to check your session."}
        </span>
      )}
    </>
  );
}
