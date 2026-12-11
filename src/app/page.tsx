import PopButton from "@/components/PopButton";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 pb-20 text-center">
      <div aria-hidden className="fixed inset-0 -z-10 bg-[#050505]">
        <video
          autoPlay
          muted
          loop
          playsInline
          className="size-full object-cover opacity-35 motion-reduce:hidden"
        >
          <source src="/ascii/bg.webm" type="video/webm" />
          <source src="/ascii/bg.mp4" type="video/mp4" />
        </video>
        <div className="ascii-overlay absolute inset-0" />
      </div>

      <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">Spectra</h1>
      <p className="max-w-md text-white/70">
        Spectra gives meaning a steering wheel.
      </p>
      <PopButton href="/library" className="btn-reveal mt-4 px-6">
        Enter Enron library
      </PopButton>
    </main>
  );
}
