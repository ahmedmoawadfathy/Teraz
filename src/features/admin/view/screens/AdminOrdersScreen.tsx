import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { Chip } from '@/components/ui/Chip';
import { StateMessage } from '@/components/ui/StateMessage';
import type { RootStackScreenProps } from '@/app/navigation/types';
import { formatPrice } from '@/features/catalogue/model/catalogueRepository';
import { formatOrderDate } from '@/features/orders/model/orderRepository';
import { nextStatus } from '@/features/orders/model/orderTracking';
import { StatusBadge } from '@/features/orders/view/components/StatusBadge';
import { useAdminOrdersViewModel } from '@/features/admin/viewmodel/useAdminOrdersViewModel';
import { colors } from '@/theme/tokens';

export default function AdminOrdersScreen({ navigation }: RootStackScreenProps<'AdminOrders'>) {
  const vm = useAdminOrdersViewModel();
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-cream" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-5 pb-3 pt-4">
        <View>
          <Text className="text-xs font-bold uppercase tracking-widest text-gold">Admin panel</Text>
          <Text className="font-display text-3xl text-ink">Orders</Text>
        </View>
        <Pressable
          onPress={vm.confirmSignOut}
          accessibilityRole="button"
          accessibilityLabel="Log out"
          className="h-11 w-11 items-center justify-center rounded-full bg-ink active:opacity-70"
        >
          <Ionicons name="log-out-outline" size={20} color={colors.goldLight} />
        </Pressable>
      </View>

      <View className="mx-5 mb-3 flex-row rounded-3xl bg-ink p-4">
        <View className="flex-1">
          <Text className="text-xs uppercase tracking-widest text-slate-400">Orders</Text>
          <Text className="font-display text-2xl text-white">{vm.counts.All}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-xs uppercase tracking-widest text-slate-400">To deliver</Text>
          <Text className="font-display text-2xl text-white">{vm.counts.All - vm.counts.Delivered}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-xs uppercase tracking-widest text-slate-400">Revenue</Text>
          <Text className="font-display text-lg text-goldLight">{formatPrice(vm.revenue)}</Text>
        </View>
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-5 pb-3">
          {vm.filters.map((f) => (
            <Chip key={f} label={`${f} (${vm.counts[f]})`} selected={vm.filter === f} onPress={() => vm.setFilter(f)} />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={vm.orders}
        keyExtractor={(o) => o.id}
        refreshing={vm.loading}
        onRefresh={vm.refresh}
        contentContainerClassName="flex-grow gap-3 px-5 pb-10"
        ListEmptyComponent={
          vm.error ? (
            <StateMessage type="error" title="Orders unavailable" message={vm.error} actionLabel="Try again" onAction={vm.refresh} />
          ) : (
            <StateMessage type="empty" icon="receipt-outline" title="No orders here" message="Orders in this status will appear here." />
          )
        }
        renderItem={({ item }) => {
          const next = nextStatus(item.status);
          return (
            <View className="gap-3 rounded-3xl bg-surface p-5 shadow-sm">
              <Pressable
                onPress={() => navigation.navigate('TrackOrder', { orderId: item.id })}
                accessibilityRole="button"
                className="flex-row items-start justify-between active:opacity-70"
              >
                <View className="flex-1 gap-0.5">
                  <Text className="font-bold text-ink">{item.id}</Text>
                  <Text className="text-sm text-muted">
                    {item.customerName ?? 'Customer'} · {formatOrderDate(item.orderDate)}
                  </Text>
                  <Text numberOfLines={1} className="text-sm text-muted">{item.deliveryAddress}</Text>
                </View>
                <StatusBadge status={item.status} />
              </Pressable>
              <View className="h-px bg-line" />
              <View className="flex-row items-center justify-between gap-3">
                <Text className="font-display text-xl text-ink">{formatPrice(item.totalPrice)}</Text>
                {next ? (
                  <View className="flex-1">
                    <AppButton
                      label={vm.updatingId === item.id ? 'Updating…' : `→ ${next}`}
                      variant="dark"
                      onPress={() => vm.advance(item.id, item.status)}
                      disabled={vm.updatingId !== null}
                    />
                  </View>
                ) : (
                  <Text className="font-semibold text-success">Completed</Text>
                )}
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}
