export default function Library() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <p role="status" className="mb-4 text-white/70">
        Library loading…
      </p>
      <div aria-hidden className="shimmer h-64 border border-white/10" />
    </main>
  );
}
