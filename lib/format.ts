export function formatINR(n: number | string | undefined | null): string {
  const v = Number(n || 0);
  return "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

/** Deterministic pseudo-rating from a string (3.6-4.6). */
export function ratingFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return (3.6 + (h % 11) / 10).toFixed(1);
}
