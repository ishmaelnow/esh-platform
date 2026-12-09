import type { SchoolRouteStop } from "@esh-platform/supabase";

// A bounded exact search within overlapping windows keeps large routes usable without
// factorial permutations or a new student-count limit. Costs are directed road seconds.
export function suggestWindowOrder(
  stops: SchoolRouteStop[],
  durations: (number | null)[][],
): number[] {
  const n = stops.length;
  if (n < 2 || n > 12 || durations.length !== n || durations.some((row) => row.length !== n))
    throw Error("Invalid stop-order window");
  if (durations.some((row) => row.some((v) => v !== null && (!Number.isFinite(v) || v < 0))))
    throw Error("Invalid road durations");
  const predecessor = stops.map((s) =>
    s.kind === "dropoff"
      ? stops.findIndex((p) => p.studentId === s.studentId && p.kind === "pickup")
      : -1,
  );
  const size = (1 << n) * n;
  const cost = new Float64Array(size).fill(Infinity);
  const previous = new Int16Array(size).fill(-1);
  for (let i = 0; i < n; i++) if (predecessor[i] === -1) cost[(1 << i) * n + i] = 0;
  for (let mask = 1; mask < 1 << n; mask++) {
    for (let last = 0; last < n; last++) {
      const current = cost[mask * n + last]!;
      if (!Number.isFinite(current)) continue;
      for (let next = 0; next < n; next++) {
        if (mask & (1 << next)) continue;
        const required = predecessor[next]!;
        if (required !== -1 && !(mask & (1 << required))) continue;
        const leg = durations[last]![next];
        if (leg === null || leg === undefined) continue;
        const index = (mask | (1 << next)) * n + next;
        if (current + leg < cost[index]!) {
          cost[index] = current + leg;
          previous[index] = last;
        }
      }
    }
  }
  let mask = (1 << n) - 1;
  let last = -1;
  for (let i = 0; i < n; i++)
    if (
      Number.isFinite(cost[mask * n + i]) &&
      (last === -1 || cost[mask * n + i]! < cost[mask * n + last]!)
    )
      last = i;
  if (last === -1) throw Error("No reachable stop order");
  const original = stops.map((_, i) => i);
  const originalCost = original
    .slice(1)
    .reduce((total, i) => total + (durations[i - 1]![i] ?? Infinity), 0);
  if (cost[mask * n + last]! >= originalCost) return original;
  const order: number[] = [];
  while (last !== -1) {
    order.push(last);
    const prior = previous[mask * n + last]!;
    mask ^= 1 << last;
    last = prior;
  }
  return order.reverse();
}
