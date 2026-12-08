import { ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '@/components/ui/AppButton';
import { StateMessage } from '@/components/ui/StateMessage';
import type { RootStackScreenProps } from '@/app/navigation/types';
import { formatPrice } from '@/features/catalogue/model/catalogueRepository';
import { colors } from '@/theme/tokens';
import { formatOrderDate } from '@/features/orders/model/orderRepository';
import { StatusBadge } from '@/features/orders/view/components/StatusBadge';
import { useOrders } from '@/features/orders/viewmodel/useOrders';
import { StatusTimeline } from '@/features/orders/view/components/StatusTimeline';

export default function OrderDetailsScreen({ navigation, route }: RootStackScreenProps<'OrderDetails'>) {
  const { orderId, justPlaced } = route.params;
  const { getOrder, loading } = useOrders();
  const order = getOrder(orderId);

  if (!order && loading) return <StateMessage type="loading" message="Loading order…" />;
  if (!order) {
    return (
      <StateMessage
        type="error"
        title="Order not found"
        message={`We could not find order ${orderId}.`}
        actionLabel="Go back"
        onAction={() => navigation.goBack()}
      />
    );
  }

  return (
    <ScrollView className="flex-1 bg-cream" contentContainerClassName="gap-4 px-5 pb-12 pt-2">
      {justPlaced ? (
        <LinearGradient colors={[colors.ink, colors.navy]} style={{ borderRadius: 28, padding: 24, alignItems: 'center', gap: 10 }}>
          <View className="h-16 w-16 items-center justify-center rounded-full bg-goldLight">
            <Ionicons name="checkmark" size={34} color={colors.ink} />
          </View>
          <Text className="font-display text-2xl text-white">Order placed</Text>
          <Text className="text-center text-slate-300">Thank you! Your pieces are being prepared. You can follow your delivery live on the map.</Text>
        </LinearGradient>
      ) : null}

      <View className="gap-5 rounded-[28px] bg-surface p-5 shadow-sm">
        <View className="flex-row items-start justify-between">
          <View>
            <Text className="font-display text-2xl text-ink">{order.id}</Text>
            <Text className="text-muted">Placed on {formatOrderDate(order.orderDate)}</Text>
          </View>
          <StatusBadge status={order.status} />
        </View>

        <StatusTimeline status={order.status} />
        <AppButton
          label="Track order on map"
          testID="order-track"
          variant="dark"
          icon="navigate-outline"
          onPress={() => navigation.navigate('TrackOrder', { orderId: order.id })}
        />
      </View>

      <View className="gap-4 rounded-[28px] bg-surface p-5 shadow-sm">
        <Text className="font-display text-xl text-ink">Items</Text>
        {order.items.map((line) => (
          <View key={`${line.productId}-${line.size ?? ''}`} className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="font-semibold text-ink">{line.name}</Text>
              <Text className="text-sm text-muted">
                {line.quantity} × {formatPrice(line.unitPrice)}
                {line.size ? ` · Size ${line.size}` : ''}
              </Text>
            </View>
            <Text className="font-semibold text-ink">{formatPrice(line.quantity * line.unitPrice)}</Text>
          </View>
        ))}
        <View className="h-px bg-line" />
        <View className="flex-row items-end justify-between">
          <Text className="font-display text-xl text-ink">Total</Text>
          <Text className="font-display text-3xl text-ink">{formatPrice(order.totalPrice)}</Text>
        </View>
      </View>

      <View className="flex-row gap-4 rounded-[28px] bg-surface p-5 shadow-sm">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-gold/15">
          <Ionicons name="location-outline" size={18} color={colors.gold} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-xs font-bold uppercase tracking-widest text-muted">Delivering to</Text>
          <Text className="text-ink">{order.deliveryAddress}</Text>
          <Text className="text-muted">{order.phone}</Text>
        </View>
      </View>

      {justPlaced ? (
        <AppButton label="Continue shopping" icon="arrow-forward" onPress={() => navigation.navigate('Main', { screen: 'Home' })} />
      ) : null}
    </ScrollView>
  );
}
