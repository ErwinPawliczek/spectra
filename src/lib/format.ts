const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

/** "MMM d yyyy", in UTC. */
export function formatDate(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()} ${d.getUTCFullYear()}`;
}

/** Direction names are stored with underscores. */
export const label = (name: string) => name.replaceAll("_", " ");
