"use client";

import { useState } from "react";

/** Looping ASCII background video (public/ascii/<name>.webm|mp4). Hides itself if the files are missing. */
export default function AsciiVideo({
  name,
  className = "",
  opacity = 0.9,
  poster,
}: {
  name: "bg" | "map" | "steer" | "timeline" | "rewrite" | "library";
  poster?: string;
  className?: string;
  opacity?: number;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <video
      key={name}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      poster={poster}
      aria-hidden
      style={{ opacity }}
      className={`pointer-events-none object-cover ${className}`}
      onError={() => setFailed(true)}
    >
      <source src={`/ascii/${name}.webm`} type="video/webm" />
      <source src={`/ascii/${name}.mp4`} type="video/mp4" onError={() => setFailed(true)} />
    </video>
  );
}
