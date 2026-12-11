import PopButton from "@/components/PopButton";
import AsciiVideo from "@/components/AsciiVideo";
import Description from "@/components/landing/Description";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-8 text-center sm:px-6">
      <div aria-hidden className="fixed inset-0 -z-10 bg-[#050505]">
        <AsciiVideo name="bg" opacity={0.95} className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(5,5,5,0.7)_0%,rgba(5,5,5,0.25)_35%,transparent_60%)]" />
      </div>

      <h1 className="sr-only">Spectra</h1>
      <p className="max-w-md text-sm text-white/60">
        Search the Enron emails by meaning, then reshape them with vectors.
      </p>
      <PopButton href="/library" className="btn-reveal px-8 py-4 text-lg">
        Enter Enron library
      </PopButton>
      <Description />
    </main>
  );
}
