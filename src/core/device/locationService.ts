import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { AppError } from '@/core/errors/AppError';

/**
 * Device-specific feature: GPS location (expo-location).
 * Wraps permission handling and the device geocoder, and converts every failure
 * into an AppError with a clear message for the user.
 */
export type Coordinates = { latitude: number; longitude: number };

export async function getCurrentCoordinates(): Promise<Coordinates> {
  // Browsers have no "GPS off" switch; the permission prompt covers it.
  const servicesOn = Platform.OS === 'web' ? true : await Location.hasServicesEnabledAsync().catch(() => false);
  if (!servicesOn) throw new AppError('LOCATION_SERVICES_OFF');

  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== Location.PermissionStatus.GRANTED) throw new AppError('LOCATION_PERMISSION_DENIED');

  try {
    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  } catch (error) {
    // Fall back to the last known position (works indoors / when GPS is slow).
    const last = await Location.getLastKnownPositionAsync().catch(() => null);
    if (last) return { latitude: last.coords.latitude, longitude: last.coords.longitude };
    throw new AppError('LOCATION_UNAVAILABLE', undefined, error);
  }
}

/** Turns coordinates into a readable street address using the phone's geocoder. */
export async function addressFromCoordinates(coords: Coordinates): Promise<string | null> {
  try {
    const [place] = await Location.reverseGeocodeAsync(coords);
    if (!place) return null;
    if (place.formattedAddress) return place.formattedAddress;
    const parts = [
      [place.streetNumber, place.street].filter(Boolean).join(' '),
      place.district,
      place.city ?? place.subregion,
      place.region,
    ].filter((part) => part && part.trim().length > 0);
    return parts.length > 0 ? parts.join(', ') : null;
  } catch {
    return null; // geocoding is a convenience: the pin itself is still saved
  }
}
