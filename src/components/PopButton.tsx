import Link from "next/link";
import type { ComponentProps } from "react";

type Props =
  | ComponentProps<typeof Link>
  | (ComponentProps<"button"> & { href?: undefined });

export default function PopButton(props: Props) {
  const className = `btn-pop ${props.className ?? ""}`;

  if (props.href !== undefined) {
    return <Link {...props} className={className} />;
  }
  return <button type="button" {...props} className={className} />;
}
