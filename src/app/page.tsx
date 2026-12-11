import PopButton from "@/components/PopButton";
import AsciiVideo from "@/components/AsciiVideo";
import Description from "@/components/landing/Description";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-8 text-center sm:px-6 md:flex-row md:gap-6 md:px-10">
      <div aria-hidden className="fixed inset-0 -z-10 bg-[#050505]">
        <AsciiVideo name="bg" opacity={0.95} className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(5,5,5,0.7)_0%,rgba(5,5,5,0.25)_35%,transparent_60%)]" />
      </div>

      <h1 className="sr-only">Spectra</h1>
      <div className="flex flex-col items-center gap-6 md:flex-1">
        <div className="inline-flex w-max max-w-full flex-col items-stretch gap-4">
          <p className="w-0 min-w-full text-left text-sm text-[#ffffff] opacity-100">
            Search the Enron emails by vibes, then analyze the vibes and change them.
          </p>
          <PopButton href="/library" className="px-8 py-4 text-lg !border-white !bg-white !text-black">
            Enter Enron library
          </PopButton>
        </div>
      </div>
      <div className="w-full md:order-first md:w-[40%] md:shrink-0">
        <Description />
      </div>
    </main>
  );
}
