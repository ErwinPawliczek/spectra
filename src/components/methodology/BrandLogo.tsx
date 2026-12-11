// Brand marks from simple-icons (CC0 path data), used unmodified as
// monochrome "built with" attribution. Rendered as a CSS mask so the
// shape is exactly the source SVG, painted white.
export type Brand =
  | "supabase"
  | "postgresql"
  | "anthropic"
  | "vercel"
  | "nextdotjs"
  | "huggingface"
  | "typescript"
  | "tailwindcss"
  | "threedotjs";

export const brandNames: Record<Brand, string> = {
  supabase: "Supabase",
  postgresql: "PostgreSQL",
  anthropic: "Anthropic",
  vercel: "Vercel",
  nextdotjs: "Next.js",
  huggingface: "Hugging Face",
  typescript: "TypeScript",
  tailwindcss: "Tailwind CSS",
  threedotjs: "Three.js",
};

export default function BrandLogo({
  brand,
  size = 20,
  label,
}: {
  brand: Brand;
  size?: number;
  label?: boolean;
}) {
  const url = `url(/brands/${brand}.svg)`;
  const name = brandNames[brand];
  return (
    <span className="inline-flex items-center gap-1.5" title={name}>
      <span
        role="img"
        aria-label={name}
        className="inline-block shrink-0 bg-white"
        style={{
          width: size,
          height: size,
          WebkitMaskImage: url,
          maskImage: url,
          WebkitMaskRepeat: "no-repeat",
          maskRepeat: "no-repeat",
          WebkitMaskPosition: "center",
          maskPosition: "center",
          WebkitMaskSize: "contain",
          maskSize: "contain",
        }}
      />
      {label && <span className="text-xs text-white/80">{name}</span>}
    </span>
  );
}
