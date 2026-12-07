export function formatTimeLeft(closesAt: Date, now: Date): string {
  const millisecondsLeft = closesAt.getTime() - now.getTime();
  if (millisecondsLeft <= 0) return "closed";
  const totalMinutes = Math.floor(millisecondsLeft / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${Math.max(minutes, 1)}m left`;
}
