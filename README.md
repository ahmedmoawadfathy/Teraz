# Teraz — Smart Tie & Belt Shopping and Styling App

Mobile Application Development (26CSCI38H) — Group 41 — Phase 2 (final implementation).

## Run it

```bash
npm install
npx expo install --fix        # aligns expo-sqlite / expo-location / expo-crypto / react-native-maps with the Expo SDK
npx expo start                # scan the QR code with Expo Go (use an Android phone for Google Maps)
```

Optional for builds (APK / iOS): copy `.env.example` to `.env` and set `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`
(Google Cloud Console → enable **Maps SDK for Android** and **Maps SDK for iOS**). Expo Go on Android
already ships with a Google Maps key, so the demo works without one.

### Demo accounts (seeded into the local database on first launch)

| Role     | Email               | Password      |
| -------- | ------------------- | ------------- |
| Customer | `ahmed@example.com` | `password123` |
| Admin    | `admin@teraz.com`   | `Admin1234`   |

You can also register a new customer account.

### Unit tests

```bash
npm test             # or: npm run test:verbose
```

| # | Suite | File | What it proves |
|---|-------|------|----------------|
| 1 | Form validation | `src/core/validation/__tests__/validators.test.ts` | email, Egyptian mobile, name, password, profile form |
| 2 | Styling engine (FR4) | `src/features/styling/model/__tests__/stylingRules.test.ts` | colour/occasion rules, stock, shirt-specific rule |
| 3 | Shopping cart (FR6) | `src/features/cart/model/__tests__/cartLogic.test.ts` | merge lines, sizes, caps, totals, immutability |


### End-to-end tests (Maestro)

Four user journeys in `.maestro/` drive the real app in Expo Go on an Android emulator:

| Flow | Journey |
|---|---|
| `01_login_validation.yaml` | empty login form errors, wrong password message |
| `02_register_validation.yaml` | register field validation (name, email, password, confirmation) |
| `03_order_and_track.yaml` | log in, open a tie, add to cart, pin the Google Map, place the order, open tracking |
| `04_admin_updates_status.yaml` | admin moves an order to "Out for delivery"; tracking shows it live |

```bash
# 1) install Maestro: https://maestro.mobile.dev  (Windows: use WSL, or run from macOS/Linux)
# 2) start an Android emulator with Expo Go installed, then:
npx expo start
npm run test:e2e                         # = maestro test .maestro
# if Expo Go is not on 10.0.2.2:8081, pass the address shown by Expo:
maestro test -e APP_URL=exp://192.168.1.10:8081 .maestro
```

## Where each Phase 2 requirement lives

| Requirement | Implementation |
|---|---|
| Architecture: **Feature-First** | every feature is one self-contained folder `src/features/<feature>/`; shared code in `src/core/` |
| Persistent storage: **SQLite (local DB)** | `src/core/db/` (schema, seed) + `*Repository.ts` in each feature's `model/` |
| Google API: **Google Maps** | `src/components/map/GoogleMap.tsx`, `TrackOrderScreen`, map pin in `CheckoutScreen` |
| Device feature: **GPS location** | `src/core/device/locationService.ts` (permission, GPS, reverse geocoding) |
| Form validation + events | `src/core/validation/validators.ts`, `use*ViewModel` (onChange / onBlur / onSubmit) |
| Exception handling | `src/core/errors/AppError.ts`, `withDbErrors`, `ErrorBoundary`, error states in every screen |
| Second actor (Admin) | `src/features/admin/` — updates order status that the customer tracks on the map |

## Structure (Feature-First)

```
src/
  app/navigation/        RootNavigator (session/role based), typed routes
  core/                  cross-feature services (no UI)
    db/                  database.ts (open, migrate, seed), schema.ts
    device/              locationService.ts (expo-location)
    errors/              AppError, withDbErrors, reportError
    security/            password hashing (expo-crypto, salted SHA-256)
    validation/          validators.ts  (+ __tests__)
  components/            shared UI: ui/ (buttons, inputs, ErrorBoundary…), map/GoogleMap
  theme/                 tokens, layout
  features/
    auth/        model: authRepository            viewmodel: useSession, useLogin/RegisterViewModel     view: Login, Register
    catalogue/   model: catalogueRepository, data viewmodel: useCatalogue/Search/ProductDetailsViewModel view: Catalogue, Search, ProductDetails
    styling/     model: stylingRules (+tests)     viewmodel: useStyling/StylingResultsViewModel          view: StylingInput, StylingResults
    favourites/  model: favouritesRepository      viewmodel: useFavourites                               view: Favourites
    cart/        model: cartLogic (+tests), cartRepository  viewmodel: useCart, useCheckoutViewModel    view: Cart, Checkout
    orders/      model: orderRepository, orderTracking      viewmodel: useOrders, useTrackOrderViewModel view: OrderHistory, OrderDetails, TrackOrder
    profile/     model: profileRepository         viewmodel: useProfile, useEditProfileViewModel         view: Profile, EditProfile
    admin/                                        viewmodel: useAdminOrdersViewModel                     view: AdminOrders
    newsletter/                                   viewmodel: useNewsletterViewModel                      view: NewsletterSignup
```

- **View** (`view/`) renders state and forwards user events. No business rules, no database calls.
- **ViewModel** (`viewmodel/`) holds screen state, runs validation, calls the Model, turns errors into messages.
- **Model** (`model/`) types, pure business rules, and repositories that talk to SQLite.
