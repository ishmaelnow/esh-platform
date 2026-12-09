import { resolveStudentStop, validCoordinates, type StudentStop } from "@esh-platform/maps";

export class SchoolGeographyFailure extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function resolveSchoolAddresses(
  addresses: string[],
  token: string,
  signal: AbortSignal,
  origin: string,
): Promise<StudentStop[]> {
  const cache = new Map<string, StudentStop>();
  const stops: StudentStop[] = [];
  for (const [index, address] of addresses.entries()) {
    signal.throwIfAborted();
    let point = cache.get(address);
    if (!point) {
      const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
      Object.entries({
        q: address,
        access_token: token,
        country: "us",
        types: "address",
        autocomplete: "false",
        limit: "1",
        permanent: "true",
      }).forEach(([k, v]) => url.searchParams.set(k, v));
      let response: Response;
      try {
        response = await fetch(url, { cache: "no-store", signal, headers: { Referer: origin } });
      } catch {
        throw new SchoolGeographyFailure(
          `Address lookup unavailable for stop ${index + 1}. Try again.`,
          503,
        );
      }
      if (!response.ok)
        throw new SchoolGeographyFailure(
          `Address lookup unavailable for stop ${index + 1}. Try again.`,
          503,
        );
      const data = (await response.json()) as {
        features?: { geometry?: { coordinates?: number[] } }[];
      };
      const [longitude, latitude] = data.features?.[0]?.geometry?.coordinates ?? [];
      if (!validCoordinates(latitude, longitude))
        throw new SchoolGeographyFailure(
          `No precise street address was found for stop ${index + 1}. Edit that address and select a suggestion.`,
          422,
        );
      try {
        point = await resolveStudentStop(
          address,
          { latitude, longitude: longitude! },
          "",
          token,
          signal,
          origin,
          "booking_preview",
        );
      } catch (error) {
        if (
          error instanceof Error &&
          error.message ===
            "Select a precise street address; broad or uncertain locations cannot be used"
        )
          throw new SchoolGeographyFailure(
            `No precise street address was found for stop ${index + 1}. Edit that address and select a suggestion.`,
            422,
          );
        throw new SchoolGeographyFailure(
          `Address lookup unavailable for stop ${index + 1}. Try again.`,
          503,
        );
      }
      cache.set(address, point);
    }
    stops.push(point);
  }
  return stops;
}
