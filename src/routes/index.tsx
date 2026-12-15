import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Site Simples" },
      {
        name: "description",
        content: "Uma página minimalista, sem nada além do essencial.",
      },
      { property: "og:title", content: "Site Simples" },
      {
        property: "og:description",
        content: "Uma página minimalista, sem nada além do essencial.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 text-center">
      <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-6xl">
        Site Simples
      </h1>
      <p className="max-w-md text-base text-muted-foreground sm:text-lg">
        Uma página em branco, do jeito que você pediu. Nada além do essencial.
      </p>
    </main>
  );
}
