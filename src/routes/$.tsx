import { createFileRoute, notFound } from "@tanstack/react-router";

export const Route = createFileRoute("/$")({
  beforeLoad: () => {
    throw notFound();
  },
  notFoundComponent: MissingPage,
});

function MissingPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-3 px-6">
      <p className="text-xs tracking-[0.18em] uppercase text-muted">404</p>
      <h1 className="font-display text-4xl">That page isn't here</h1>
      <p className="text-sm text-muted">This address isn't part of Dribble.</p>
      <a href="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent">
        Back to the gym
      </a>
    </main>
  );
}
