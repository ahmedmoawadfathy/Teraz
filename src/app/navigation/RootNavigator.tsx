import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts } from '@/theme/tokens';
import { useCart } from '@/features/cart/viewmodel/useCart';
import { useSession } from '@/features/auth/viewmodel/useSession';
import { StateMessage } from '@/components/ui/StateMessage';
import LoginScreen from '@/features/auth/view/screens/LoginScreen';
import RegisterScreen from '@/features/auth/view/screens/RegisterScreen';
import CatalogueScreen from '@/features/catalogue/view/screens/CatalogueScreen';
import SearchScreen from '@/features/catalogue/view/screens/SearchScreen';
import ProductDetailsScreen from '@/features/catalogue/view/screens/ProductDetailsScreen';
import StylingInputScreen from '@/features/styling/view/screens/StylingInputScreen';
import StylingResultsScreen from '@/features/styling/view/screens/StylingResultsScreen';
import FavouritesScreen from '@/features/favourites/view/screens/FavouritesScreen';
import CartScreen from '@/features/cart/view/screens/CartScreen';
import CheckoutScreen from '@/features/cart/view/screens/CheckoutScreen';
import ProfileScreen from '@/features/profile/view/screens/ProfileScreen';
import EditProfileScreen from '@/features/profile/view/screens/EditProfileScreen';
import OrderHistoryScreen from '@/features/orders/view/screens/OrderHistoryScreen';
import OrderDetailsScreen from '@/features/orders/view/screens/OrderDetailsScreen';
import TrackOrderScreen from '@/features/orders/view/screens/TrackOrderScreen';
import AdminOrdersScreen from '@/features/admin/view/screens/AdminOrdersScreen';
import type { MainTabParamList, RootStackParamList } from '@/app/navigation/types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS = {
  Home: ['home-outline', 'home'],
  Styling: ['sparkles-outline', 'sparkles'],
  Favourites: ['heart-outline', 'heart'],
  Cart: ['bag-handle-outline', 'bag-handle'],
  Profile: ['person-outline', 'person'],
} as const;

const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.cream } };

const headerOptions = {
  headerStyle: { backgroundColor: colors.cream },
  headerTintColor: colors.ink,
  headerShadowVisible: false,
  headerTitleStyle: { fontFamily: fonts.display, fontSize: 20 },
  headerBackButtonDisplayMode: 'minimal' as const,
};

function MainTabs() {
  const { itemCount } = useCart();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...headerOptions,
        tabBarActiveTintColor: colors.goldLight,
        tabBarInactiveTintColor: '#8B93A7',
        tabBarStyle: {
          backgroundColor: colors.ink,
          borderTopWidth: 0,
          height: 68,
          paddingTop: 8,
          paddingBottom: 10,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons name={ICONS[route.name][focused ? 1 : 0]} color={color} size={size} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={CatalogueScreen} options={{ title: 'Shop', headerShown: false }} />
      <Tab.Screen name="Styling" component={StylingInputScreen} options={{ title: 'Stylist', headerShown: false }} />
      <Tab.Screen name="Favourites" component={FavouritesScreen} options={{ title: 'Saved', headerTitle: 'Your favourites' }} />
      <Tab.Screen
        name="Cart"
        component={CartScreen}
        options={{
          title: 'Cart',
          headerTitle: 'Your cart',
          tabBarBadge: itemCount > 0 ? itemCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.goldLight, color: colors.ink, fontWeight: '700' },
        }}
      />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
    </Tab.Navigator>
  );
}

/**
 * Which screens exist depends on the session ViewModel:
 *  - signed out  -> Login / Register
 *  - customer    -> shop tabs + shopping screens
 *  - admin       -> admin order management + tracking
 * Switching the group (e.g. after login or logout) resets the history, so "back" cannot
 * return to a protected screen.
 */
export function RootNavigator() {
  const { status, user, startupError, retry } = useSession();

  if (status === 'loading') return <StateMessage type="loading" message="Opening Teraz…" />;
  if (status === 'error') {
    return (
      <StateMessage
        type="error"
        title="Teraz could not start"
        message={startupError ?? 'The local database could not be opened.'}
        actionLabel="Try again"
        onAction={retry}
      />
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator screenOptions={headerOptions}>
        {!user ? (
          <Stack.Group key="auth">
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ title: '' }} />
          </Stack.Group>
        ) : user.role === 'admin' ? (
          <Stack.Group key="admin">
            <Stack.Screen name="AdminOrders" component={AdminOrdersScreen} options={{ headerShown: false }} />
            <Stack.Screen name="TrackOrder" component={TrackOrderScreen} options={{ title: 'Order tracking' }} />
            <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} options={{ title: 'Order details' }} />
          </Stack.Group>
        ) : (
          <Stack.Group key="customer">
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen name="Search" component={SearchScreen} options={{ title: 'Search' }} />
            <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} options={{ headerShown: false }} />
            <Stack.Screen name="StylingResults" component={StylingResultsScreen} options={{ title: 'Your matches' }} />
            <Stack.Screen name="Checkout" component={CheckoutScreen} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Edit profile' }} />
            <Stack.Screen name="OrderHistory" component={OrderHistoryScreen} options={{ title: 'Your orders' }} />
            <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} options={{ title: 'Order details' }} />
            <Stack.Screen name="TrackOrder" component={TrackOrderScreen} options={{ title: 'Track order' }} />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
