import { forwardRef, createElement, type PropsWithChildren } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Region } from '@/components/map/mapKit';
import { colors } from '@/theme/tokens';

/**
 * Browser version of GoogleMap (used by GoogleMap.tsx on the web): an embedded Google Map (maps.google.com embed) centred on
 * the delivery point. Tapping is not possible inside the embed, so on web the pin is set
 * with "Use my location" or the "Pin map centre" button below the map.
 */
type Props = PropsWithChildren<{
  initialRegion: Region;
  height?: number;
  onPress?: (coords: { latitude: number; longitude: number }) => void;
  focus?: { latitude: number; longitude: number };
  /** Web only: draw driving directions between two points (native draws a Polyline child). */
  route?: { from: { latitude: number; longitude: number }; to: { latitude: number; longitude: number } };
  testID?: string;
}>;

function zoomFor(delta: number) {
  return Math.max(3, Math.min(17, Math.round(Math.log2(360 / Math.max(delta, 0.001)))));
}

export const GoogleMapWeb = forwardRef<unknown, Props>(function GoogleMapWeb({ initialRegion, height = 260, onPress, focus, route, testID }, _ref) {
  const center = focus ?? { latitude: initialRegion.latitude, longitude: initialRegion.longitude };
  const zoom = focus ? 15 : zoomFor(initialRegion.latitudeDelta);
  const src = route
    ? `https://maps.google.com/maps?saddr=${route.from.latitude},${route.from.longitude}&daddr=${route.to.latitude},${route.to.longitude}&output=embed`
    : `https://maps.google.com/maps?q=${center.latitude},${center.longitude}&z=${zoom}&output=embed`;

  return (
    <View testID={testID} className="gap-2">
      <View style={{ height }} className="overflow-hidden rounded-3xl bg-sand">
        {createElement('iframe', {
          src,
          title: 'Google Map',
          credentialless: '',
          loading: 'lazy',
          style: { border: 0, width: '100%', height: '100%' },
        })}
      </View>
      {onPress ? (
        <Pressable
          onPress={() => onPress(center)}
          accessibilityRole="button"
          className="flex-row items-center gap-2 self-start rounded-full border border-ink/20 bg-surface px-4 py-2 active:opacity-70"
        >
          <Ionicons name="pin-outline" size={16} color={colors.ink} />
          <Text className="font-semibold text-ink">Pin map centre</Text>
        </Pressable>
      ) : null}
    </View>
  );
});
