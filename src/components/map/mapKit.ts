import { Platform } from 'react-native';

/**
 * react-native-maps only exists on Android / iOS: just loading it in a browser crashes the app.
 * So it is required only when we are NOT on the web; on the web these become empty stand-ins
 * and GoogleMap.tsx shows an embedded Google Map instead (GoogleMapWeb.tsx).
 */
const maps = Platform.OS === 'web' ? null : require('react-native-maps');

const Empty = (_props: Record<string, unknown>) => null;

export const MapView = maps ? maps.default : Empty;
export const Marker = maps ? maps.Marker : Empty;
export const Polyline = maps ? maps.Polyline : Empty;
export const PROVIDER_GOOGLE = maps ? maps.PROVIDER_GOOGLE : 'google';
export type { MapPressEvent, Region } from 'react-native-maps';
