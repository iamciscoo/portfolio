import "@/components/blog/journal.css";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="journal">{children}</div>;
}
