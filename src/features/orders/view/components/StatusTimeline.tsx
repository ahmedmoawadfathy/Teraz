import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ORDER_FLOW } from '@/features/orders/model/orderTracking';
import type { OrderStatus } from '@/features/orders/model/types';
import { colors } from '@/theme/tokens';

const ICONS: Record<OrderStatus, keyof typeof Ionicons.glyphMap> = {
  Processing: 'receipt-outline',
  Shipped: 'cube-outline',
  'Out for delivery': 'car-outline',
  Delivered: 'home-outline',
};

export function StatusTimeline({ status }: { status: OrderStatus }) {
  const current = ORDER_FLOW.indexOf(status);
  return (
    <View className="flex-row items-start" accessibilityLabel={`Order status: ${status}`}>
      {ORDER_FLOW.map((step, index) => {
        const reached = index <= current;
        return (
          <View key={step} className="flex-1 items-center gap-2">
            <View className="w-full flex-row items-center">
              <View className={`h-0.5 flex-1 ${index === 0 ? 'bg-transparent' : reached ? 'bg-gold' : 'bg-line'}`} />
              <View className={`h-10 w-10 items-center justify-center rounded-full ${reached ? 'bg-ink' : 'bg-cream'}`}>
                <Ionicons name={ICONS[step]} size={17} color={reached ? colors.goldLight : colors.muted} />
              </View>
              <View
                className={`h-0.5 flex-1 ${index === ORDER_FLOW.length - 1 ? 'bg-transparent' : index < current ? 'bg-gold' : 'bg-line'}`}
              />
            </View>
            <Text className={`text-center text-[11px] ${reached ? 'font-bold text-ink' : 'text-muted'}`}>{step}</Text>
          </View>
        );
      })}
    </View>
  );
}
