import { ScrollView, Text, View } from 'react-native';
import { Marker, Polyline } from '@/components/map/mapKit';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '@/components/ui/AppButton';
import { StateMessage } from '@/components/ui/StateMessage';
import { GoogleMap } from '@/components/map/GoogleMap';
import type { RootStackScreenProps } from '@/app/navigation/types';
import { formatOrderDate } from '@/features/orders/model/orderRepository';
import { StatusBadge } from '@/features/orders/view/components/StatusBadge';
import { StatusTimeline } from '@/features/orders/view/components/StatusTimeline';
import { useTrackOrderViewModel } from '@/features/orders/viewmodel/useTrackOrderViewModel';
import { colors } from '@/theme/tokens';

const MESSAGES = {
  Processing: 'We are preparing your pieces at the Teraz store.',
  Shipped: 'Your order has left the store and is on its way to the courier hub.',
  'Out for delivery': 'The courier is on the way to you. Keep your phone nearby.',
  Delivered: 'Delivered. Enjoy your new look!',
} as const;

export default function TrackOrderScreen({ navigation, route }: RootStackScreenProps<'TrackOrder'>) {
  const vm = useTrackOrderViewModel(route.params.orderId);

  if (vm.loading && !vm.order) return <StateMessage type="loading" message="Loading tracking…" />;
  if (vm.error || !vm.order || !vm.tracking || !vm.destination) {
    return (
      <StateMessage
        type="error"
        title="Tracking unavailable"
        message={vm.error ?? 'Please try again.'}
        actionLabel="Try again"
        onAction={vm.reload}
      />
    );
  }

  const { order, tracking, store, destination } = vm;

  return (
    <ScrollView className="flex-1 bg-cream" contentContainerClassName="gap-4 px-5 pb-12 pt-2">
      <GoogleMap testID="tracking-map" height={300} initialRegion={tracking.region} focus={destination} route={{ from: order.status === 'Processing' ? store : tracking.courierSnapped, to: destination }}>
        <Marker coordinate={store} title={store.name} description="Dispatched from here" pinColor={colors.ink} />
        <Marker coordinate={destination} title="Delivery address" description={order.deliveryAddress} pinColor={colors.gold} />
        {order.status !== 'Processing' && order.status !== 'Delivered' ? (
          <Marker coordinate={tracking.courier} title="Courier" anchor={{ x: 0.5, y: 0.5 }}>
            <View className="h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-ink">
              <Ionicons name="bicycle" size={18} color={colors.goldLight} />
            </View>
          </Marker>
        ) : null}
        <Polyline coordinates={[store, destination]} strokeColor={colors.gold} strokeWidth={4} lineDashPattern={[10, 8]} />
      </GoogleMap>

      <View className="gap-3 rounded-[28px] bg-ink p-5">
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-full bg-gold/20">
            <Ionicons name={order.status === 'Delivered' ? 'checkmark-done' : 'time-outline'} size={20} color={colors.goldLight} />
          </View>
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="font-display text-xl text-white">{tracking.eta.title}</Text>
              {tracking.moving ? (
                <View className="flex-row items-center gap-1 rounded-full bg-success/25 px-2 py-0.5">
                  <View className="h-1.5 w-1.5 rounded-full bg-success" />
                  <Text className="text-[10px] font-bold uppercase tracking-widest text-white">Live</Text>
                </View>
              ) : null}
            </View>
            <Text className="text-sm text-slate-300">{tracking.eta.detail}</Text>
          </View>
        </View>
        <View className="h-2 overflow-hidden rounded-full bg-white/15" accessibilityLabel={`Delivery progress ${Math.round(tracking.progress * 100)} percent`}>
          <View className="h-2 rounded-full bg-gold" style={{ width: `${Math.max(6, tracking.progress * 100)}%` }} />
        </View>
        <View className="flex-row justify-between">
          <Text className="text-xs text-slate-400">{store.name}</Text>
          <Text className="text-xs text-slate-400">Your address</Text>
        </View>
      </View>

      <View className="gap-5 rounded-[28px] bg-surface p-5 shadow-sm">
        <View className="flex-row items-start justify-between">
          <View>
            <Text className="font-display text-2xl text-ink">{order.id}</Text>
            <Text className="text-muted">
              Placed {formatOrderDate(order.orderDate)} · {tracking.distance.toFixed(1)} km from store
            </Text>
          </View>
          <StatusBadge status={order.status} />
        </View>
        <StatusTimeline status={order.status} />
        <Text className="leading-6 text-ink">{MESSAGES[order.status]}</Text>
        <Text className="text-xs text-muted">Last update: {new Date(order.statusUpdatedAt).toLocaleString('en-GB')}</Text>
      </View>

      <View className="flex-row gap-4 rounded-[28px] bg-surface p-5 shadow-sm">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-gold/15">
          <Ionicons name="location-outline" size={18} color={colors.gold} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-xs font-bold uppercase tracking-widest text-muted">Delivering to</Text>
          {order.customerName ? <Text className="font-semibold text-ink">{order.customerName}</Text> : null}
          <Text className="text-ink">{order.deliveryAddress}</Text>
          <Text className="text-muted">{order.phone}</Text>
        </View>
      </View>

      {vm.actionError ? <Text accessibilityRole="alert" className="text-danger">{vm.actionError}</Text> : null}

      <AppButton label="Open route in Google Maps" variant="ghost" icon="map-outline" onPress={vm.openInGoogleMaps} />

      {vm.isAdmin && tracking.next ? (
        <AppButton
          label={vm.updating ? 'Updating…' : `Mark as "${tracking.next}"`}
          variant="dark"
          icon="arrow-forward-circle-outline"
          onPress={vm.advance}
          disabled={vm.updating}
        />
      ) : null}

      <AppButton label="Order details" variant="ghost" icon="receipt-outline" onPress={() => navigation.navigate('OrderDetails', { orderId: order.id })} />
    </ScrollView>
  );
}
