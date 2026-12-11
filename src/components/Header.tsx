"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import PopButton from "./PopButton";

export default function Header() {
  const path = usePathname();
  // The library is a full-screen app: no header there.
  if (path?.startsWith("/library")) return null;
  return (
    <header className="flex items-center justify-between gap-4 px-4 py-2 sm:px-6">
      <Link href="/" className="flex min-h-11 items-center gap-3 text-xl font-bold sm:text-2xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-lockup.svg" alt="Spectra" className="h-10 w-auto sm:h-11" />
      </Link>
      <PopButton href="/methodology" className="text-sm">
        Methodology
      </PopButton>
    </header>
  );
}
