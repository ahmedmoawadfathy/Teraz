import './global.css';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  PlayfairDisplay_400Regular,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import { RootNavigator } from '@/app/navigation/RootNavigator';
import { CartProvider } from '@/features/cart/viewmodel/useCart';
import { FavouritesProvider } from '@/features/favourites/viewmodel/useFavourites';
import { OrdersProvider } from '@/features/orders/viewmodel/useOrders';
import { SessionProvider } from '@/features/auth/viewmodel/useSession';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';

export default function App() {
  const [fontsLoaded] = useFonts({ PlayfairDisplay_400Regular, PlayfairDisplay_600SemiBold, PlayfairDisplay_700Bold });
  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary context="App">
        <SessionProvider>
          <FavouritesProvider>
            <CartProvider>
              <OrdersProvider>
                <RootNavigator />
                <StatusBar style="dark" />
              </OrdersProvider>
            </CartProvider>
          </FavouritesProvider>
        </SessionProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
