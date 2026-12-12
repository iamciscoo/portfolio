"use client";
import { useActionState, useState, useTransition } from "react";
import { Eye, EyeOff, ArrowUpRight } from "lucide-react";
import { login, moderate, deleteMedia } from "@/lib/blog/admin";
export function Login() {
  const [visible, toggle] = useState(false);
  const [error, action, pending] = useActionState(login, "");
  return (
    <form className="editor-login" action={action}>
      <div>
        <span className="writer-label">
          <span className="blue-dot" />
          Private editor
        </span>
        <h1>Blog sign in</h1>
      </div>
      <label>
        Email
        <input type="email" name="email" autoComplete="username" required />
      </label>
      <div className="password-field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type={visible ? "text" : "password"}
          name="password"
          autoComplete="current-password"
          required
        />
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => toggle(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="button" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
        <ArrowUpRight size={18} />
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
