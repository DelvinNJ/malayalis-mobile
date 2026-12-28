import { Linking, PermissionsAndroid, Platform } from 'react-native';
import Geolocation, {
  GeolocationError,
  GeolocationResponse,
} from '@react-native-community/geolocation';

export interface Coordinates {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
}

export interface GeocodedAddress {
  addressLine1: string;
  addressLine2: string;
  city: string;
  postalCode: string;
  country: string;
  displayName: string;
}

export interface PlaceSearchResult {
  id: string;
  title: string;
  subtitle: string;
  displayName: string;
  latitude: number;
  longitude: number;
  parsed: GeocodedAddress;
}

export type LocationPermissionStatus = 'granted' | 'denied' | 'blocked';

const NOMINATIM_HEADERS = {
  Accept: 'application/json',
  'Accept-Language': 'en',
  'User-Agent': 'iUMAMiMobile/1.0 (https://iumami.mt)',
};

let geolocationConfigured = false;

function ensureGeolocationConfigured() {
  if (geolocationConfigured) return;
  geolocationConfigured = true;
  try {
    Geolocation.setRNConfiguration({
      skipPermissionRequests: false,
      authorizationLevel: 'whenInUse',
      enableBackgroundLocationUpdates: false,
      locationProvider: 'auto',
    });
  } catch {
    // Safe fallback if native configuration is unavailable in tests
  }
}

export async function requestLocationPermission(): Promise<LocationPermissionStatus> {
  ensureGeolocationConfigured();

  if (Platform.OS === 'android') {
    const fineAlready = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
    );
    const coarseAlready = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION
    );
    if (fineAlready || coarseAlready) {
      return 'granted';
    }

    const result = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    ]);

    const fine = result[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
    const coarse = result[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION];

    if (
      fine === PermissionsAndroid.RESULTS.GRANTED ||
      coarse === PermissionsAndroid.RESULTS.GRANTED
    ) {
      return 'granted';
    }

    if (
      fine === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN &&
      coarse === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
    ) {
      return 'blocked';
    }

    return 'denied';
  }

  return new Promise<LocationPermissionStatus>((resolve) => {
    try {
      Geolocation.requestAuthorization(
        () => resolve('granted'),
        (err) => {
          resolve(err?.code === 1 ? 'blocked' : 'denied');
        }
      );
    } catch {
      resolve('granted');
    }
  });
}

function readPositionOnce(options: {
  enableHighAccuracy: boolean;
  timeout: number;
  maximumAge: number;
}): Promise<Coordinates> {
  return new Promise<Coordinates>((resolve, reject) => {
    Geolocation.getCurrentPosition(
      (position: GeolocationResponse) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error: GeolocationError) => {
        reject(error);
      },
      options
    );
  });
}

export async function getCurrentDeviceLocation(): Promise<Coordinates> {
  const permission = await requestLocationPermission();
  if (permission === 'blocked') {
    const err = new Error(
      'Location permission is disabled. Please enable Location access for iUMAMi in your device Settings.'
    );
    (err as Error & { code?: string }).code = 'PERMISSION_BLOCKED';
    throw err;
  }
  if (permission !== 'granted') {
    const err = new Error(
      'Location permission was denied. Allow location access to detect your current address.'
    );
    (err as Error & { code?: string }).code = 'PERMISSION_DENIED';
    throw err;
  }

  try {
    return await readPositionOnce({
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 10000,
    });
  } catch (firstErr: any) {
    // Permission denied error should not retry
    if (firstErr?.code === 1) {
      throw new Error(
        'Location access was denied. Enable GPS permission in Settings to use current location.'
      );
    }

    // Fallback to balanced/network location (works reliably indoors & on emulators)
    try {
      return await readPositionOnce({
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 60000,
      });
    } catch (secondErr: any) {
      if (secondErr?.code === 2) {
        throw new Error(
          'Location services appear to be turned off. Enable GPS / Location on your phone and try again.'
        );
      }
      if (secondErr?.code === 3) {
        throw new Error(
          'Timed out getting GPS signal. Move near a window or tap directly on the map to place your pin.'
        );
      }
      throw new Error(
        secondErr?.message ||
          'Unable to detect current location. You can tap anywhere on the map to pin your address.'
      );
    }
  }
}

export function openAppLocationSettings(): void {
  Linking.openSettings().catch(() => {});
}

interface NominatimAddress {
  house_number?: string;
  road?: string;
  pedestrian?: string;
  footway?: string;
  residential?: string;
  building?: string;
  amenity?: string;
  shop?: string;
  neighbourhood?: string;
  quarter?: string;
  suburb?: string;
  city_district?: string;
  village?: string;
  town?: string;
  city?: string;
  municipality?: string;
  county?: string;
  state_district?: string;
  state?: string;
  postcode?: string;
  country?: string;
}

export function parseNominatimAddress(
  addr: NominatimAddress | undefined,
  displayName = ''
): GeocodedAddress {
  const a = addr || {};
  const streetCore =
    a.road ||
    a.pedestrian ||
    a.footway ||
    a.residential ||
    a.building ||
    a.amenity ||
    a.shop ||
    '';

  let addressLine1 = '';
  if (a.house_number && streetCore) {
    addressLine1 = `${a.house_number} ${streetCore}`;
  } else if (a.building && streetCore && a.building !== streetCore) {
    addressLine1 = `${a.building}, ${streetCore}`;
  } else if (streetCore) {
    addressLine1 = streetCore;
  } else if (a.neighbourhood || a.suburb) {
    addressLine1 = a.neighbourhood || a.suburb || '';
  } else if (displayName) {
    addressLine1 = displayName
      .split(',')
      .slice(0, 2)
      .map((s) => s.trim())
      .filter(Boolean)
      .join(', ');
  }

  const city =
    a.town ||
    a.city ||
    a.village ||
    a.municipality ||
    a.suburb ||
    a.city_district ||
    a.county ||
    a.state_district ||
    a.state ||
    '';

  const areaCandidate = a.neighbourhood || a.quarter || a.suburb || '';
  const addressLine2 =
    areaCandidate &&
    areaCandidate.toLowerCase() !== city.toLowerCase() &&
    !addressLine1.toLowerCase().includes(areaCandidate.toLowerCase())
      ? areaCandidate
      : '';

  const postalCode = (a.postcode || '').trim();
  const country = (a.country || '').trim();

  const summaryParts = [addressLine1, addressLine2, city, postalCode].filter(
    Boolean
  );

  return {
    addressLine1: addressLine1.trim(),
    addressLine2: addressLine2.trim(),
    city: city.trim(),
    postalCode,
    country,
    displayName: summaryParts.join(', ') || displayName.trim(),
  };
}

async function fetchWithTimeout(
  url: string,
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function reverseGeocodeLocation(
  latitude: number,
  longitude: number
): Promise<GeocodedAddress | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&lat=${encodeURIComponent(
      latitude.toFixed(6)
    )}&lon=${encodeURIComponent(longitude.toFixed(6))}`;

    const response = await fetchWithTimeout(url, 8000);
    if (!response.ok) {
      return null;
    }

    const json = (await response.json()) as {
      display_name?: string;
      address?: NominatimAddress;
    };

    return parseNominatimAddress(json.address, json.display_name || '');
  } catch {
    return null;
  }
}

export async function searchPlaces(query: string): Promise<PlaceSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return [];
  }

  try {
    // Softly bias search toward Malta without restricting global results
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&viewbox=14.15,36.10,14.65,35.78&q=${encodeURIComponent(
      trimmed
    )}`;

    const response = await fetchWithTimeout(url, 8000);
    if (!response.ok) {
      return [];
    }

    const items = (await response.json()) as Array<{
      place_id: number | string;
      display_name?: string;
      name?: string;
      lat: string;
      lon: string;
      address?: NominatimAddress;
    }>;

    return items
      .map((item) => {
        const lat = Number.parseFloat(item.lat);
        const lon = Number.parseFloat(item.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
          return null;
        }
        const parsed = parseNominatimAddress(
          item.address,
          item.display_name || ''
        );
        const segments = (item.display_name || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const title = item.name || parsed.addressLine1 || segments[0] || trimmed;
        const subtitle =
          segments.slice(1, 4).join(', ') ||
          [parsed.city, parsed.country].filter(Boolean).join(', ');

        return {
          id: String(item.place_id),
          title,
          subtitle,
          displayName: item.display_name || parsed.displayName,
          latitude: lat,
          longitude: lon,
          parsed,
        };
      })
      .filter((x): x is PlaceSearchResult => x !== null);
  } catch {
    return [];
  }
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
