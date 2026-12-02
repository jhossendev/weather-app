import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Location as LocationNext,
  LocationProfile,
  LocationScope,
} from "expo-location/next";
import { logger } from "@/services/logger";

export type WeatherLocation = {
  id: string;
  name: string;
  subtitle: string;
  country: string;
  latitude: number;
  longitude: number;
  source: "preferred" | "current";
};

export type LocationMode = "preferred" | "current";

export type SavedPreferences = {
  mode: LocationMode;
  preferred: WeatherLocation;
  lastCurrent: WeatherLocation | null;
  useFahrenheit: boolean;
  useMph: boolean;
};

export const DEFAULT_PREFERRED_LOCATION: WeatherLocation = {
  id: "lebutala-jashore-sadar",
  name: "Lebutala",
  subtitle: "Jashore Sadar, Jashore",
  country: "Bangladesh",
  latitude: 23.27307,
  longitude: 89.23367,
  source: "preferred",
};

const STORAGE_KEY = "weather.preferences.v1";

/**
 * Current-location ids embed GPS coordinates, so they never reach logs.
 */
export function describeLocationRef(location: WeatherLocation): {
  locationId: string;
  locationSource: WeatherLocation["source"];
} {
  return {
    locationId: location.source === "current" ? "current" : location.id,
    locationSource: location.source,
  };
}

export const DEFAULT_PREFERENCES: SavedPreferences = {
  mode: "preferred",
  preferred: DEFAULT_PREFERRED_LOCATION,
  lastCurrent: null,
  useFahrenheit: false,
  useMph: false,
};

export async function loadPreferences(): Promise<SavedPreferences> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<SavedPreferences>;
    return {
      mode: parsed.mode === "current" ? "current" : "preferred",
      preferred: parsed.preferred?.latitude != null
        ? { ...parsed.preferred, source: "preferred" }
        : DEFAULT_PREFERRED_LOCATION,
      lastCurrent: parsed.lastCurrent?.latitude != null
        ? { ...parsed.lastCurrent, source: "current" }
        : null,
      useFahrenheit: Boolean(parsed.useFahrenheit),
      useMph: Boolean(parsed.useMph),
    };
  } catch (error) {
    logger.error("preferences_load_failed", error, { storageKey: STORAGE_KEY });
    return DEFAULT_PREFERENCES;
  }
}

export async function savePreferences(prefs: SavedPreferences): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch (error) {
    logger.error("preferences_save_failed", error, {
      storageKey: STORAGE_KEY,
      mode: prefs.mode,
      preferredLocationId: prefs.preferred.id,
      hasCurrentLocation: prefs.lastCurrent != null,
    });
  }
}

export function distanceKm(
  a: Pick<WeatherLocation, "latitude" | "longitude">,
  b: Pick<WeatherLocation, "latitude" | "longitude">,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
}

async function reverseGeocodeFallback(
  latitude: number,
  longitude: number,
): Promise<{ name: string; subtitle: string; country: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}` +
      "&format=json&zoom=14&accept-language=en";
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "WeatherFarmApp/1.0" },
    });
    if (!res.ok) {
      logger.error("reverse_geocode_failed", new Error("nominatim_http_error"), {
        provider: "nominatim",
        httpStatus: res.status,
        httpStatusText: res.statusText,
      });
      return null;
    }
    const data = (await res.json()) as {
      name?: string;
      address?: Record<string, string | undefined>;
    };
    const addr = data.address ?? {};
    const primary =
      addr.village ||
      addr.town ||
      addr.suburb ||
      addr.city ||
      addr.county ||
      data.name;
    const region = addr.state_district || addr.state || addr.region;
    const country = addr.country || "";
    if (!primary) return null;
    const subtitle = [region, country].filter(Boolean).join(", ");
    return {
      name: primary,
      subtitle: subtitle || "Current GPS area",
      country: country || "",
    };
  } catch (error) {
    logger.error("reverse_geocode_failed", error, { provider: "nominatim" });
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolvePlaceName(
  latitude: number,
  longitude: number,
): Promise<{ name: string; subtitle: string; country: string }> {
  try {
    const places = await LocationNext.reverseGeocode({ latitude, longitude });
    const first = places[0];
    if (first) {
      const name = first.city || first.name;
      const fallbackText = first.formattedAddress ?? "";
      const country = first.country ?? "";
      if (name) {
        return {
          name,
          subtitle:
            (fallbackText && fallbackText !== name
              ? fallbackText
              : country) || "Current location",
          country,
        };
      }
    }
  } catch (error) {
    // Devices without Play Services use the Nominatim fallback
    logger.error("reverse_geocode_failed", error, { provider: "expo_location" });
  }

  const osm = await reverseGeocodeFallback(latitude, longitude);
  if (osm) return osm;

  logger.error("reverse_geocode_failed", new Error("no_place_name_resolved"), {
    provider: "none",
    outcome: "coordinate_label",
  });

  return {
    name: "Current Location",
    subtitle: `${latitude.toFixed(3)}°N, ${longitude.toFixed(3)}°E`,
    country: "",
  };
}

export type DetectLocationResult =
  | { ok: true; location: WeatherLocation }
  | {
      ok: false;
      reason: "permission_denied" | "services_disabled" | "unavailable";
      message: string;
    };

export async function hasLocationPermissionGranted(): Promise<boolean> {
  try {
    const perm = await LocationNext.getForegroundPermissions();
    return perm.granted || perm.scope !== LocationScope.NOT_GRANTED;
  } catch (error) {
    logger.error("location_permission_check_failed", error);
    return false;
  }
}

export async function detectCurrentLocation(): Promise<DetectLocationResult> {
  try {
    const perm = await LocationNext.requestForegroundPermissions();
    if (!perm.granted && perm.scope === LocationScope.NOT_GRANTED) {
      logger.info("location_detect_failed", {
        reason: "permission_denied",
        scope: perm.scope,
      });
      return {
        ok: false,
        reason: "permission_denied",
        message:
          "Location access is off. Allow location permission to use your current area.",
      };
    }

    const enabled = LocationNext.hasLocationServicesEnabled();
    let position = await LocationNext.getPosition({
      maxCachedAge: 300,
      timeout: 6,
      profile: LocationProfile.DEFAULT,
    }).catch((error) => {
      logger.error("location_position_failed", error, { attempt: "fresh_fix" });
      return null;
    });

    if (!position && !enabled) {
      logger.info("location_detect_failed", {
        reason: "services_disabled",
        hasPosition: position != null,
      });
      return {
        ok: false,
        reason: "services_disabled",
        message:
          "Device GPS is turned off. Turn on location services or use your preferred location.",
      };
    }

    if (!position) {
      position = await LocationNext.getPosition({
        maxCachedAge: 60 * 60 * 12,
        timeout: 0,
        profile: LocationProfile.DEFAULT,
      }).catch((error) => {
        logger.error("location_position_failed", error, { attempt: "cached_fix" });
        return null;
      });
    }

    if (!position) {
      logger.info("location_detect_failed", {
        reason: "unavailable",
        servicesEnabled: enabled,
      });
      return {
        ok: false,
        reason: "unavailable",
        message:
          "Could not read a GPS fix right now. Using your preferred location instead.",
      };
    }

    const coords = position.coordinates;
    const place = await resolvePlaceName(coords.latitude, coords.longitude);

    return {
      ok: true,
      location: {
        id: `current-${coords.latitude.toFixed(3)}-${coords.longitude.toFixed(3)}`,
        name: place.name,
        subtitle: place.subtitle,
        country: place.country,
        latitude: coords.latitude,
        longitude: coords.longitude,
        source: "current",
      },
    };
  } catch (error) {
    logger.error("location_detect_failed", error, { reason: "unexpected_error" });
    return {
      ok: false,
      reason: "unavailable",
      message: "Unable to check your current location right now.",
    };
  }
}

export async function searchPreferredLocations(
  query: string,
  signal?: AbortSignal,
): Promise<WeatherLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url =
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}` +
    "&count=6&language=en&format=json";

  const response = await fetch(url, { signal });
  if (!response.ok) {
    logger.error("location_search_failed", new Error("geocoding_http_error"), {
      provider: "open_meteo_geocoding",
      httpStatus: response.status,
      httpStatusText: response.statusText,
      queryLength: trimmed.length,
    });
    return [];
  }

  const data = (await response.json()) as {
    results?: {
      id: number;
      name: string;
      latitude: number;
      longitude: number;
      country?: string;
      admin1?: string;
      admin2?: string;
      admin3?: string;
      admin4?: string;
    }[];
  };

  return (data.results ?? []).map((item) => {
    const subtitleParts = [item.admin3, item.admin2, item.admin1, item.country]
      .filter(Boolean)
      .filter((part, idx, arr) => part !== item.name && arr.indexOf(part) === idx);
    return {
      id: `geo-${item.id}`,
      name: item.name,
      subtitle: subtitleParts.slice(0, 2).join(", ") || item.country || "Saved place",
      country: item.country ?? "",
      latitude: item.latitude,
      longitude: item.longitude,
      source: "preferred",
    };
  });
}
