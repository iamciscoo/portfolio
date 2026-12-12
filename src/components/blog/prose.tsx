import Markdown from "react-markdown";
export function Prose({ body }: { body: string }) {
  return (
    <div className="journal-prose">
      <Markdown
        skipHtml
        disallowedElements={["img"]}
        components={{
          h1: ({ children }) => <h2>{children}</h2>,
        }}
      >
        {body}
      </Markdown>
    </div>
  );
}
