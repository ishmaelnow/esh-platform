import type { SchoolRoutePreview } from "../lib/route-map";

export function SchoolRoadPointNotice({ preview }: { preview: SchoolRoutePreview }) {
  const offsets = preview.route.roadPointOffsets ?? [];
  if (!offsets.length) return null;
  return (
    <div role="status" className="notice">
      <p>Approximate road access. Your saved addresses have not changed.</p>
      <ul>
        {offsets.map((offset) => (
          <li key={offset.stopIndex}>
            Stop {offset.stopIndex + 1}: the driving route is {offset.distanceMeters} metres from
            the mapped address point. Confirm the actual pickup or drop-off entrance before service.
          </li>
        ))}
      </ul>
    </div>
  );
}
