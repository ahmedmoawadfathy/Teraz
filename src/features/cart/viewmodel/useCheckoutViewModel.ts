import { useState } from 'react';
import { reportError } from '@/core/errors/AppError';
import { addressFromCoordinates, getCurrentCoordinates, type Coordinates } from '@/core/device/locationService';
import { collectErrors, hasErrors, validateAddress, validateEgyptianMobile } from '@/core/validation/validators';
import { useCart } from '@/features/cart/viewmodel/useCart';
import { useOrders } from '@/features/orders/viewmodel/useOrders';
import { useProfile } from '@/features/profile/viewmodel/useProfile';

type Errors = { address?: string; phone?: string; location?: string };

export function useCheckoutViewModel() {
  const { items, total, clearCart } = useCart();
  const { placeOrder } = useOrders();
  const { user } = useProfile();

  const [address, setAddressState] = useState(user.address);
  const [phone, setPhoneState] = useState(user.phone);
  const [pin, setPinState] = useState<Coordinates | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function setAddress(value: string) {
    setAddressState(value);
    if (errors.address) setErrors((e) => ({ ...e, address: undefined }));
  }
  function setPhone(value: string) {
    setPhoneState(value.replace(/[^0-9]/g, ''));
    if (errors.phone) setErrors((e) => ({ ...e, phone: undefined }));
  }

  /** Called when the user taps or drags the pin on the Google Map. */
  async function setPin(coords: Coordinates, fillAddress = true) {
    setPinState(coords);
    setErrors((e) => ({ ...e, location: undefined }));
    if (!fillAddress) return;
    const found = await addressFromCoordinates(coords);
    if (found) setAddress(found);
  }

  /** Device feature: GPS → pin on the map → street address. */
  async function locateMe() {
    if (locating) return;
    setLocating(true);
    setLocationMessage(null);
    try {
      const coords = await getCurrentCoordinates();
      await setPin(coords);
      setLocationMessage('Location found. Check the address and adjust the pin if needed.');
    } catch (error) {
      setLocationMessage(reportError('locateMe', error));
    } finally {
      setLocating(false);
    }
  }

  async function confirmOrder(): Promise<string | null> {
    if (placing) return null;
    const next: Errors = collectErrors({
      address: validateAddress(address),
      phone: validateEgyptianMobile(phone),
      location: pin ? null : 'Pin your delivery location on the map or tap "Use my location".',
    });
    setErrors(next);
    if (hasErrors(next) || !pin) return null;
    if (items.length === 0) {
      setFormError('Your cart is empty.');
      return null;
    }

    setPlacing(true);
    setFormError(null);
    try {
      const order = await placeOrder({
        items,
        deliveryAddress: address.trim(),
        phone: phone.trim(),
        latitude: pin.latitude,
        longitude: pin.longitude,
      });
      clearCart();
      return order.id;
    } catch (error) {
      setFormError(reportError('placeOrder', error, 'Your order could not be placed. Nothing was charged — please try again.'));
      return null;
    } finally {
      setPlacing(false);
    }
  }

  return {
    items,
    total,
    address,
    setAddress,
    phone,
    setPhone,
    pin,
    setPin,
    locateMe,
    locating,
    locationMessage,
    errors,
    placing,
    formError,
    confirmOrder,
  };
}
