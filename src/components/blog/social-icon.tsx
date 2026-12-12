import { Mail } from "lucide-react";

const marks: Record<string, string> = {
  X: "M2 2h6.6l5.1 6.9L19.6 2h2.1l-7 8.2L22.5 22H16l-5.7-7.7L3.7 22H1.5l7.8-9L2 2Zm3 1.6 12 16.8h2.6L7.5 3.6Z",
  WhatsApp:
    "M12 1a11 11 0 0 0-9.5 16.4L1 23l5.8-1.5A11 11 0 1 0 12 1Zm0 2a9 9 0 1 1-4.9 16.6l-3.3.8.9-3.2A9 9 0 0 1 12 3Zm-4 4c-.5 0-1.5 1-1.5 2.5 0 2.7 4.6 8.1 8.4 8.1 1.2 0 2.7-1 2.7-2.4 0-.4-2.7-1.8-3.1-1.7l-1.3 1.4c-1.2-.3-3.3-2-3.9-3.6l1-1.3L9 7Z",
  LinkedIn:
    "M2 2h20v20H2Zm3 7v10h3V9Zm1.5-4.5a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4ZM10 9v10h3v-5c0-3 3.4-3 3.4-.2V19h3v-6c0-5.4-5-4.9-6.5-2.8V9Z",
  Facebook:
    "M22.8 12A10.8 10.8 0 1 0 10 22.6v-7.5H7.4V12H10V9.7c0-3 1.8-4.5 4.4-4.5l2.5.2v2.9h-1.6c-1.4 0-1.8.7-1.8 1.8V12h3.2l-.5 3.1h-2.7v7.6A10.8 10.8 0 0 0 22.8 12Z",
  Telegram:
    "M2.1 10.9 20.7 3c1.3-.5 1.9.3 1.6 1.9l-3.1 15c-.3 1.2-1 1.5-2 .8l-5.3-4-2.6 2.5c-.4.4-.6.5-.8.5l.4-5.5 10-9-12.4 7.9L2 12.2c-1.2-.4-1.1-.9.1-1.3Z",
};
export function SocialIcon({ name }: { name: string }) {
  return name === "Email" ? (
    <Mail size={21} aria-hidden />
  ) : (
    <svg
      aria-hidden
      width="21"
      height="21"
      fill="currentColor"
      fillRule="evenodd"
      viewBox="0 0 24 24"
    >
      <path d={marks[name]} />
    </svg>
  );
}
