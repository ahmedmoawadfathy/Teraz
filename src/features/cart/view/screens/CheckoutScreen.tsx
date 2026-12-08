import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Marker } from '@/components/map/mapKit';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '@/components/ui/AppButton';
import { AppTextInput } from '@/components/ui/AppTextInput';
import { StateMessage } from '@/components/ui/StateMessage';
import { GoogleMap } from '@/components/map/GoogleMap';
import { regionFor, STORE_LOCATION } from '@/features/orders/model/orderTracking';
import type { RootStackScreenProps } from '@/app/navigation/types';
import { formatPrice } from '@/features/catalogue/model/catalogueRepository';
import { ProductImage } from '@/features/catalogue/view/components/ProductImage';
import { colors } from '@/theme/tokens';
import { useCheckoutViewModel } from '@/features/cart/viewmodel/useCheckoutViewModel';

export default function CheckoutScreen({ navigation }: RootStackScreenProps<'Checkout'>) {
  const checkout = useCheckoutViewModel();

  if (checkout.items.length === 0) {
    return (
      <StateMessage
        type="empty"
        icon="bag-handle-outline"
        title="Nothing to check out"
        message="Your cart is empty."
        actionLabel="Back to shop"
        onAction={() => navigation.navigate('Main', { screen: 'Home' })}
      />
    );
  }

  async function handlePlaceOrder() {
    const orderId = await checkout.confirmOrder();
    if (orderId) navigation.replace('OrderDetails', { orderId, justPlaced: true });
  }

  return (
    <KeyboardAvoidingView className="flex-1 bg-cream" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="gap-5 px-5 pb-12 pt-2" keyboardShouldPersistTaps="handled">
        <View className="gap-4 rounded-[28px] bg-surface p-5 shadow-sm">
          <View className="flex-row items-center gap-3">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-gold/15">
              <Ionicons name="location-outline" size={18} color={colors.gold} />
            </View>
            <Text className="font-display text-xl text-ink">Delivery details</Text>
          </View>

          <View className="gap-2">
            <Text className="text-xs font-bold uppercase tracking-widest text-muted">Delivery location</Text>
            <GoogleMap
              testID="checkout-map"
              height={220}
              initialRegion={regionFor(STORE_LOCATION, { latitude: 30.0444, longitude: 31.2357 })}
              onPress={(coords) => checkout.setPin(coords)}
              focus={checkout.pin ?? undefined}
            >
              {checkout.pin ? (
                <Marker
                  coordinate={checkout.pin}
                  draggable
                  onDragEnd={(event) => checkout.setPin(event.nativeEvent.coordinate)}
                  title="Deliver here"
                  pinColor={colors.gold}
                />
              ) : null}
            </GoogleMap>
            <Text className={`text-sm ${checkout.errors.location ? 'text-danger' : 'text-muted'}`}>
              {checkout.errors.location ?? (checkout.pin ? 'Drag the pin to adjust it.' : 'Tap the map to drop a pin, or use your location.')}
            </Text>
            <Pressable
              onPress={checkout.locateMe}
              disabled={checkout.locating}
              accessibilityRole="button"
              accessibilityLabel="Use my current location"
              className="flex-row items-center justify-center gap-2 self-start rounded-full border border-gold/50 bg-gold/10 px-4 py-2.5 active:opacity-70"
            >
              {checkout.locating ? (
                <ActivityIndicator size="small" color={colors.gold} />
              ) : (
                <Ionicons name="navigate" size={16} color={colors.gold} />
              )}
              <Text className="font-semibold text-ink">{checkout.locating ? 'Finding you…' : 'Use my location'}</Text>
            </Pressable>
            {checkout.locationMessage ? <Text className="text-sm text-muted">{checkout.locationMessage}</Text> : null}
          </View>

          <AppTextInput
            label="Delivery address"
            icon="home-outline"
            value={checkout.address}
            onChangeText={checkout.setAddress}
            placeholder="Street, area, city"
            multiline
            error={checkout.errors.address}
          />
          <AppTextInput
            label="Mobile number"
            icon="call-outline"
            value={checkout.phone}
            onChangeText={checkout.setPhone}
            placeholder="01XXXXXXXXX"
            keyboardType="phone-pad"
            maxLength={11}
            error={checkout.errors.phone}
          />
        </View>

        <View className="gap-4 rounded-[28px] bg-surface p-5 shadow-sm">
          <View className="flex-row items-center gap-3">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-gold/15">
              <Ionicons name="receipt-outline" size={18} color={colors.gold} />
            </View>
            <Text className="font-display text-xl text-ink">Order summary</Text>
          </View>
          {checkout.items.map((item) => (
            <View key={item.lineId} className="flex-row items-center gap-3">
              <ProductImage product={item.product} size="thumb" />
              <View className="flex-1">
                <Text numberOfLines={1} className="font-semibold text-ink">
                  {item.product.name}
                </Text>
                <Text className="text-sm text-muted">
                  Qty {item.quantity}
                  {item.size ? ` · Size ${item.size}` : ''}
                </Text>
              </View>
              <Text className="font-semibold text-ink">{formatPrice(item.product.price * item.quantity)}</Text>
            </View>
          ))}
          <View className="h-px bg-line" />
          <View className="flex-row items-end justify-between">
            <Text className="font-display text-xl text-ink">Total</Text>
            <Text className="font-display text-3xl text-ink">{formatPrice(checkout.total)}</Text>
          </View>
        </View>

        {checkout.formError ? (
          <View accessibilityRole="alert" className="flex-row items-center gap-2 rounded-2xl bg-danger/10 px-4 py-3">
            <Ionicons name="alert-circle" size={20} color={colors.danger} />
            <Text className="flex-1 text-sm text-danger">{checkout.formError}</Text>
          </View>
        ) : null}
        <AppButton
          label={checkout.placing ? 'Placing order…' : `Place order · ${formatPrice(checkout.total)}`}
          icon="checkmark-circle-outline"
          onPress={handlePlaceOrder}
          testID="checkout-place-order"
          disabled={checkout.placing}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
