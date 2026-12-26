const UTC_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Formats an ISO date or Postgres `generate_series` timestamp (`YYYY-MM-DD...`)
 * into a short UTC calendar label (e.g., `"Dec 22"`).
 */
export function formatUtcDay(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) {
    return isoDate;
  }
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const month = UTC_MONTH_NAMES[monthIdx];
  if (!month || !Number.isInteger(day) || day < 1 || day > 31) {
    return isoDate;
  }
  return `${month} ${day}`;
}