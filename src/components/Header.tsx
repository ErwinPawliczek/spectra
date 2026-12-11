import Link from "next/link";
import PopButton from "./PopButton";

export default function Header() {
  return (
    <header className="flex items-center justify-between gap-4 p-4 sm:px-6">
      <Link href="/" className="flex min-h-11 items-center gap-3 text-2xl font-bold sm:text-[28px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="" aria-hidden className="size-10 sm:size-12" />
        Spectra
      </Link>
      <PopButton href="/methodology" className="text-sm">
        Methodology
      </PopButton>
    </header>
  );
}
