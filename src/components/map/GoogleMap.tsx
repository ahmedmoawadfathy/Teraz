import { forwardRef, useState, type PropsWithChildren } from 'react';
import { Platform, Text, View } from 'react-native';
import { MapView, PROVIDER_GOOGLE, type MapPressEvent, type Region } from '@/components/map/mapKit';
import { Ionicons } from '@expo/vector-icons';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { GoogleMapWeb } from '@/components/map/GoogleMapWeb';
import { colors } from '@/theme/tokens';

/**
 * Google Maps (Google Maps SDK through react-native-maps).
 * Android always renders Google Maps. iOS renders Google Maps in a development/production build
 * that has the API key; inside Expo Go on iOS the Google provider is not available, so it falls back.
 */
type Props = PropsWithChildren<{
  initialRegion: Region;
  height?: number;
  onPress?: (coords: { latitude: number; longitude: number }) => void;
  /** Point the web version centres on (native shows markers instead). */
  focus?: { latitude: number; longitude: number };
  /** Web only: draw driving directions between two points (native draws a Polyline child). */
  route?: { from: { latitude: number; longitude: number }; to: { latitude: number; longitude: number } };
  testID?: string;
}>;

export const GoogleMap = forwardRef<any, Props>(function GoogleMap(props, ref) {
  // Browser: embedded Google Map (react-native-maps cannot run on the web).
  if (Platform.OS === 'web') return <GoogleMapWeb {...props} />;
  return <NativeGoogleMap {...props} mapRef={ref} />;
});

function NativeGoogleMap({ initialRegion, height = 260, onPress, children, testID, mapRef }: Props & { mapRef: unknown }) {
  const [ready, setReady] = useState(false);

  const fallback = (message: string) => (
    <View style={{ height }} className="items-center justify-center gap-2 rounded-3xl bg-sand px-6">
      <Ionicons name="map-outline" size={32} color={colors.muted} />
      <Text className="text-center text-muted">{message}</Text>
    </View>
  );

  return (
    <ErrorBoundary context="GoogleMap" fallback={() => fallback('The map could not be loaded. Check your connection and try again.')}>
    <View style={{ height }} className="overflow-hidden rounded-3xl bg-sand">
      <MapView
        ref={mapRef as never}
        testID={testID}
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={initialRegion}
        onMapReady={() => setReady(true)}
        onPress={onPress ? (event: MapPressEvent) => onPress(event.nativeEvent.coordinate) : undefined}
        showsCompass
        toolbarEnabled={false}
      >
        {children}
      </MapView>
      {!ready ? (
        <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
          <Text className="text-muted">Loading map…</Text>
        </View>
      ) : null}
    </View>
    </ErrorBoundary>
  );
}
