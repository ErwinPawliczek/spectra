import Link from "next/link";
import PopButton from "./PopButton";

export default function Header() {
  return (
    <header className="flex items-center justify-between gap-4 p-4 sm:px-6">
      <Link href="/" className="flex min-h-11 items-center gap-3 font-bold">
        <span
          aria-hidden
          className="flex size-8 items-center justify-center border border-white"
        >
          S
        </span>
        Spectra
      </Link>
      <PopButton href="/methodology" className="text-sm">
        Methodology
      </PopButton>
    </header>
  );
}
