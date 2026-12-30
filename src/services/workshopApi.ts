import type { VehicleType, Workshop } from "../types/workshop";

export const DEFAULT_WORKSHOP_SEARCH_RADIUS_METERS = 10_000;
export const MAX_WORKSHOP_SEARCH_RADIUS_METERS = 20_000;
export const MALANG_SEARCH_ORIGIN = {
  latitude: -7.9666,
  longitude: 112.6326,
} as const;

const OVERPASS_API_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
] as const;
const REQUEST_TIMEOUT_MS = 30_000;
const EARTH_RADIUS_METERS = 6_371_000;
const AFFIRMATIVE_VALUES = new Set(["yes", "true", "1", "designated", "only"]);

export type WorkshopSearchErrorCode =
  | "INVALID_COORDINATES"
  | "INVALID_RADIUS"
  | "NETWORK"
  | "TIMEOUT"
  | "HTTP"
  | "API"
  | "INVALID_RESPONSE";

export class WorkshopSearchError extends Error {
  constructor(
    public readonly code: WorkshopSearchErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "WorkshopSearchError";
  }
}

interface OverpassElement {
  type?: unknown;
  id?: unknown;
  lat?: unknown;
  lon?: unknown;
  center?: {
    lat?: unknown;
    lon?: unknown;
  };
  tags?: unknown;
}

interface OverpassResponse {
  elements?: unknown;
  remark?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidCoordinatePair(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

function getElementCoordinates(
  element: OverpassElement,
): { latitude: number; longitude: number } | null {
  const latitude = element.lat ?? element.center?.lat;
  const longitude = element.lon ?? element.center?.lon;

  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !isValidCoordinatePair(latitude, longitude)
  ) {
    return null;
  }

  return { latitude, longitude };
}

export function calculateDistanceMeters(
  latitude1: number,
  longitude1: number,
  latitude2: number,
  longitude2: number,
): number {
  if (
    !isValidCoordinatePair(latitude1, longitude1) ||
    !isValidCoordinatePair(latitude2, longitude2)
  ) {
    throw new WorkshopSearchError(
      "INVALID_COORDINATES",
      "Koordinat latitude dan longitude harus valid.",
    );
  }

  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(latitude2 - latitude1);
  const longitudeDelta = toRadians(longitude2 - longitude1);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(latitude1)) *
      Math.cos(toRadians(latitude2)) *
      Math.sin(longitudeDelta / 2) ** 2;
  const clampedHaversine = Math.min(1, Math.max(0, haversine));

  return (
    2 *
    EARTH_RADIUS_METERS *
    Math.atan2(
      Math.sqrt(clampedHaversine),
      Math.sqrt(1 - clampedHaversine),
    )
  );
}

export function formatWorkshopDistance(distanceMeters: number): string {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) {
    throw new WorkshopSearchError(
      "INVALID_COORDINATES",
      "Jarak bengkel harus berupa angka non-negatif.",
    );
  }

  if (distanceMeters < 1_000) {
    return `${Math.floor(distanceMeters)} m`;
  }

  return `${(distanceMeters / 1_000).toFixed(1)} km`;
}

function getTextTag(tags: Record<string, unknown>, key: string): string | undefined {
  const value = tags[key];
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function isAffirmative(value: string | undefined): boolean {
  return value !== undefined && AFFIRMATIVE_VALUES.has(value.trim().toLowerCase());
}

function getSupportedVehicleTypes(
  tags: Record<string, unknown>,
  type: string,
): VehicleType[] {
  const supported = new Set<VehicleType>();

  if (
    tags.shop === "car_repair" ||
    tags.amenity === "car_repair" ||
    tags.craft === "car_repair"
  ) {
    supported.add("mobil");
  }

  if (isAffirmative(getTextTag(tags, "service:vehicle:car"))) {
    supported.add("mobil");
  }

  if (isAffirmative(getTextTag(tags, "service:vehicle:motorcycle"))) {
    supported.add("motor");
  }

  const vehicleServices = getTextTag(tags, "service:vehicle");
  if (vehicleServices) {
    const listedServices = vehicleServices
      .toLowerCase()
      .split(/[;,]/)
      .map((service) => service.trim());

    if (listedServices.includes("car")) supported.add("mobil");
    if (listedServices.includes("motorcycle")) supported.add("motor");
  }

  if (type === "shop=car_repair") {
    supported.add("mobil");
  }

  return [...supported];
}

function getWorkshopType(tags: Record<string, unknown>): string | null {
  if (tags.shop === "car_repair") return "shop=car_repair";
  if (tags.amenity === "car_repair") return "amenity=car_repair";
  if (tags.craft === "car_repair") return "craft=car_repair";

  if (
    getTextTag(tags, "service:vehicle:car") ||
    getTextTag(tags, "service:vehicle:motorcycle") ||
    getTextTag(tags, "service:vehicle")
  ) {
    return "service:vehicle";
  }

  return null;
}

function getAddress(tags: Record<string, unknown>): string {
  const fullAddress = getTextTag(tags, "addr:full");
  if (fullAddress) return fullAddress;

  const streetAddress = [
    getTextTag(tags, "addr:housenumber"),
    getTextTag(tags, "addr:street"),
  ]
    .filter(Boolean)
    .join(" ");

  const locality =
    getTextTag(tags, "addr:city") ??
    getTextTag(tags, "addr:town") ??
    getTextTag(tags, "addr:village");
  const postcode = getTextTag(tags, "addr:postcode");
  const parts = [streetAddress, locality, postcode].filter(Boolean);

  return parts.length > 0 ? parts.join(", ") : "Alamat tidak tersedia";
}

function parseWorkshop(
  element: OverpassElement,
  latitude: number,
  longitude: number,
  requestedVehicleType: VehicleType,
): Workshop | null {
  if (
    (element.type !== "node" &&
      element.type !== "way" &&
      element.type !== "relation") ||
    (typeof element.id !== "number" && typeof element.id !== "string")
  ) {
    return null;
  }

  const coordinates = getElementCoordinates(element);
  if (!coordinates || !isRecord(element.tags)) return null;

  const type = getWorkshopType(element.tags);
  if (!type) return null;

  const supportedVehicleTypes = getSupportedVehicleTypes(element.tags, type);
  const name =
    getTextTag(element.tags, "name") ??
    getTextTag(element.tags, "brand") ??
    "Bengkel tanpa nama";
  const distance = calculateDistanceMeters(
    latitude,
    longitude,
    coordinates.latitude,
    coordinates.longitude,
  );

  return {
    id: `${element.type}/${element.id}`,
    name,
    address: getAddress(element.tags),
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    distance,
    distanceLabel: formatWorkshopDistance(distance),
    type,
    supportedVehicleTypes,
    serviceTypeConfirmationRequired:
      !supportedVehicleTypes.includes(requestedVehicleType),
    serviceTypeMessage: supportedVehicleTypes.includes(requestedVehicleType)
      ? "Informasi OSM mencatat dukungan untuk jenis kendaraan ini."
      : "Jenis layanan perlu dikonfirmasi langsung kepada bengkel.",
    openingHours: getTextTag(element.tags, "opening_hours"),
    phone:
      getTextTag(element.tags, "phone") ??
      getTextTag(element.tags, "contact:phone"),
    website:
      getTextTag(element.tags, "website") ??
      getTextTag(element.tags, "contact:website"),
  };
}

function createOverpassQuery(
  latitude: number,
  longitude: number,
  radiusMeters: number,
): string {
  return `
[out:json][timeout:25];
(
  nwr(around:${radiusMeters},${latitude},${longitude})["shop"="car_repair"];
  nwr(around:${radiusMeters},${latitude},${longitude})["amenity"="car_repair"];
  nwr(around:${radiusMeters},${latitude},${longitude})["craft"="car_repair"];
  nwr(around:${radiusMeters},${latitude},${longitude})["service:vehicle:car"~"^(yes|true|1|designated|only)$",i];
  nwr(around:${radiusMeters},${latitude},${longitude})["service:vehicle:motorcycle"~"^(yes|true|1|designated|only)$",i];
);
out center tags;
`.trim();
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function toErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Kesalahan tidak diketahui.";
}

function parseOverpassResponse(
  payload: unknown,
  latitude: number,
  longitude: number,
  vehicleType: VehicleType,
): Workshop[] {
  if (!isRecord(payload)) {
    throw new WorkshopSearchError(
      "INVALID_RESPONSE",
      "Format response Overpass API tidak valid.",
    );
  }

  const response = payload as OverpassResponse;
  if (typeof response.remark === "string" && response.remark.trim()) {
    const isTimeout = /timed?\s*out|timeout/i.test(response.remark);
    throw new WorkshopSearchError(
      isTimeout ? "TIMEOUT" : "API",
      response.remark,
    );
  }

  if (!Array.isArray(response.elements)) {
    throw new WorkshopSearchError(
      "INVALID_RESPONSE",
      "Overpass API tidak mengembalikan daftar objek yang valid.",
    );
  }

  const uniqueWorkshops = new Map<string, Workshop>();

  for (const rawElement of response.elements) {
    if (!isRecord(rawElement)) continue;

    const workshop = parseWorkshop(
      rawElement as OverpassElement,
      latitude,
      longitude,
      vehicleType,
    );
    if (workshop && !uniqueWorkshops.has(workshop.id)) {
      uniqueWorkshops.set(workshop.id, workshop);
    }
  }

  return [...uniqueWorkshops.values()].sort(
    (first, second) => first.distance - second.distance,
  );
}

export async function searchNearbyWorkshops(
  latitude: number,
  longitude: number,
  vehicleType: VehicleType,
  radiusMeters = DEFAULT_WORKSHOP_SEARCH_RADIUS_METERS,
): Promise<Workshop[]> {
  if (!isValidCoordinatePair(latitude, longitude)) {
    throw new WorkshopSearchError(
      "INVALID_COORDINATES",
      "Koordinat GPS tidak valid. Pastikan latitude dan longitude berada dalam rentang yang benar.",
    );
  }

  if (
    !Number.isFinite(radiusMeters) ||
    radiusMeters <= 0 ||
    radiusMeters > MAX_WORKSHOP_SEARCH_RADIUS_METERS
  ) {
    throw new WorkshopSearchError(
      "INVALID_RADIUS",
      "Radius pencarian harus lebih dari 0 dan tidak boleh melebihi 20.000 meter.",
    );
  }

  if (vehicleType !== "motor" && vehicleType !== "mobil") {
    throw new WorkshopSearchError(
      "INVALID_RESPONSE",
      "Jenis kendaraan harus berupa motor atau mobil.",
    );
  }

  const failures: string[] = [];
  let lastErrorCode: WorkshopSearchErrorCode = "NETWORK";

  for (const endpoint of OVERPASS_API_URLS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const endpointName = endpoint.split("/")[2];
    try {
      let response: Response;
      try {
        response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json",
          },
          body: `data=${encodeURIComponent(
            createOverpassQuery(latitude, longitude, radiusMeters),
          )}`,
          signal: controller.signal,
        });
      } catch (error) {
        lastErrorCode = isAbortError(error) ? "TIMEOUT" : "NETWORK";
        failures.push(
          `${endpointName}: ${
            isAbortError(error)
              ? "timeout"
              : `tidak dapat terhubung (${toErrorMessage(error)})`
          }`,
        );
        continue;
      }

      if (!response.ok) {
        lastErrorCode = response.status === 504 ? "TIMEOUT" : "HTTP";
        failures.push(`${endpointName}: HTTP ${response.status}`);
        continue;
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch (error) {
        lastErrorCode = "INVALID_RESPONSE";
        failures.push(
          `${endpointName}: response bukan JSON yang valid (${toErrorMessage(error)})`,
        );
        continue;
      }

      try {
        return parseOverpassResponse(payload, latitude, longitude, vehicleType);
      } catch (error) {
        if (!(error instanceof WorkshopSearchError)) throw error;

        lastErrorCode = error.code;
        failures.push(`${endpointName}: ${error.message}`);
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  throw new WorkshopSearchError(
    lastErrorCode,
    `Semua endpoint Overpass gagal. ${failures.join(" | ")}`,
  );
}

export function searchMalangWorkshops(
  vehicleType: VehicleType,
  radiusMeters = DEFAULT_WORKSHOP_SEARCH_RADIUS_METERS,
): Promise<Workshop[]> {
  return searchNearbyWorkshops(
    MALANG_SEARCH_ORIGIN.latitude,
    MALANG_SEARCH_ORIGIN.longitude,
    vehicleType,
    radiusMeters,
  );
}
