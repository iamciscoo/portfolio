import { Reveal } from "./reveal";

export function PageHeading({
  label,
  title,
  description,
  children,
}: {
  label: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      className={
        children ? "page-heading wrap illustrated" : "page-heading wrap"
      }
    >
      <div>
        <div className="eyebrow">
          <span className="blue-dot" />
          {label}
        </div>
        <Reveal>
          <h1>{title}</h1>
          <p>{description}</p>
        </Reveal>
      </div>
      {children}
    </section>
  );
}
