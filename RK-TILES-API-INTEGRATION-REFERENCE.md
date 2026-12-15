
# RK Tiles User Panel - API Reference (Extracted for Expo Android)

> **Source**: Extracted from the current `D:\rk_tiles` User Panel frontend code (actual implementation).  
> **Scope**: User/Dealer panel API integrations only. Backend project was NOT inspected.  
> **Generated for**: Expo React Native Android integration planning.  
> **Rule**: No endpoints/payloads/responses were invented. Anything not evidenced in frontend code is marked `NOT FOUND`.

---

## 1. Global API / Axios Configuration

### 1.1 Environment / Base URL
- **Source**: `config/api.config.ts`
- **Env var**: `NEXT_PUBLIC_API_BASE_URL` (required; throws at startup if missing/empty)
- **Normalization**: `rawBaseUrl.trim().replace(/\/+$/, '')` (trailing slash stripped)
- **Exported**: `apiConfig.baseURL`, `API_BASE_URL`
- **Example in code comment**: `NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1` (comment only; actual value comes from env)
- **Full URL composition**: `apiConfig.baseURL + endpointPath` (Axios `baseURL` + relative path, e.g. `/auth/dealer/login`)

### 1.2 Axios Client
- **Source**: `lib/axios.ts`
- **Client**: single shared `apiClient = axios.create(...)`
- **Config**:
  - `baseURL: apiConfig.baseURL`
  - `withCredentials: apiConfig.withCredentials` (`true`) — browser sends/receives HTTP-only `token` cookie
  - `timeout: apiConfig.timeoutMs` (`15000`)
  - `headers: { 'Content-Type': 'application/json', Accept: 'application/json' }`
- **Request interceptor** (`apiClient.interceptors.request.use`):
  - If body exists, is not `FormData`, and `Content-Type` is missing, sets `Content-Type: application/json`.
  - Comment: "Ensure JSON for plain-object bodies; never attach tokens manually."
- **Response interceptor**:
  - On success: returns response.
  - On error: normalizes via `normalizeApiError(error)` (from `utils/error.utils.ts`) and rejects with normalized `ApiRequestError`.
  - If normalized status is `401` and a registered unauthorized handler exists, calls handler (fire-and-forget, try/catch). "No redirect/loop here."
- **Unauthorized handler registration**: `setUnauthorizedHandler(handler)` exported; registered by `DealerAuthProvider` (`context/DealerAuthContext.tsx`) to clear dealer state (`setDealer(null)`). Unregistered on provider unmount.
- **No duplicate Axios clients found** for dealer/cart/category/product/auth modules.

### 1.3 Error Normalization / Handling
- **Source**: `utils/error.utils.ts`
- **Normalized class**: `ApiRequestError { kind, status, fieldErrors, userMessage, message }`
- **Kinds**: `network | timeout | unauthorized | forbidden | validation | conflict | rate_limit | server | unknown`
- **Status mapping**: 400=>validation, 401=>unauthorized, 403=>forbidden, 409=>conflict, 429=>rate_limit, 5xx=>server.
- **Network/timeout**: no response => `network` or `timeout` (`ECONNABORTED` / timeout message).
- **Backend error body parsed**: `{ success?: boolean; message?: string; errors?: unknown; stack?: unknown }` (stack never exposed to UI).
- **Field errors extracted** from `body.errors[]` items with `{ field, message }`.
- **Safe user messages**: prefers backend `message` when present; otherwise fallback per kind.
- **Helpers**: `getApiErrorMessage(error, fallback?)`, `isUnauthorizedError(error)` (status === 401).
- **UI usage**: forms/services show `getApiErrorMessage(err)`; login maps 401 to generic invalid credentials; signup maps backend field errors into form fields.

### 1.4 Token / Cookie / Session Handling
- **Auth mechanism**: HTTP-only cookie named `token` (per code comment in `lib/axios.ts`: "browser sends/receives HTTP-only `token` cookie"). Frontend does NOT read/store/forward JWT.
- **`withCredentials: true`** on Axios client (required for cookie auth).
- **No localStorage/sessionStorage token storage found**.
- **Session storage used (non-auth data only)**:
  - Key: `rk-dealer-portal-v1` (`utils/auth.utils.ts` constant `DEALER_PORTAL_STORAGE_KEY`).
  - Stores: `{ profile: ... }` editable dealer profile fields only (see Profile section). Cleared on logout / when not authenticated.
  - `clearDealerPortalStorage()` removes this key.
- **Session restoration**: on app/provider mount, calls `GET /auth/me` via `restoreSession()`; race-safe (refs prevent duplicate/clobber). On ineligible non-dealer role during passive restore, it does NOT clear backend cookie (`wrong_role` case); for other ineligible dealer states it calls `safeLogout()`.
- **401 handling**: centralized Axios interceptor calls registered handler -> context sets `dealer` to `null`. No automatic redirect in interceptor. Protected route redirects to login when not approved.
- **Login response type includes optional `token?`** (`types/auth.types.ts` `DealerLoginData = { dealer: Dealer; token?: string }`) but frontend code never reads/uses `token`.

---

## 2. Auth / Dealer APIs

## 2.1 Dealer Signup
- **Module name**: `dealerSignup` (API) / `registerDealer` (service)
- **Frontend source files**:
  - `services/api/auth.api.ts` (`dealerSignup`)
  - `services/auth/auth.service.ts` (`registerDealer`, `safeLogout`)
  - `components/auth/DealerSignupForm.tsx` (form submit + payload build + UI handling)
  - `features/dealer/signup/signup.validation.ts` (client validation)
  - `context/DealerAuthContext.tsx` (`signup`)
  - `types/auth.types.ts`, `types/dealer.types.ts`
- **HTTP method**: `POST`
- **Exact endpoint path**: `/auth/dealer/signup`
- **Full API URL**: `${API_BASE_URL}/auth/dealer/signup` (i.e. `${NEXT_PUBLIC_API_BASE_URL_normalized}/auth/dealer/signup`)
- **Request headers**: JSON headers from shared Axios client (`Content-Type: application/json`, `Accept: application/json`); cookie credentials enabled (`withCredentials: true`).
- **Authentication requirement**: No (public signup). Frontend also notes "backend issues no token or cookie on signup" and never marks authenticated after signup.
- **Exact request payload (actual code builds this)**:
  ```ts
  {
    businessName: string,      // trimmed
    ownerName: string,         // trimmed
    email: string,             // trimmed, lowercased
    password: string,          // raw
    mobile: string,            // trimmed
    address: {
      street: string,          // trimmed
      city: string,            // trimmed
      state: string,           // trimmed
      pincode: string,         // trimmed
      country: string          // trimmed
    },
    alternateMobile?: string,  // included only if trimmed non-empty
    gstNumber?: string,        // included only if trimmed non-empty
    businessType?: string      // included only if trimmed non-empty
  }
  ```
- **Required/optional fields (frontend validation + payload behavior)**:
  - Required by UI validation: `ownerName` (>=2), `businessName` (>=2), `email` (valid), `password` (>=6), `confirmPassword` (UI-only, must match), `mobile` (>=10 chars), `address.street`, `address.city`, `address.state`, `address.pincode`, `address.country`.
  - Optional: `alternateMobile`, `gstNumber`, `businessType`.
  - UI-only (NOT sent): `confirmPassword`.
- **Actual response structure / TS types used**:
  ```ts
  type DealerSignupResponse = { success: boolean; message: string; data: { approvalStatus: DealerApprovalStatus } }
  // DealerApprovalStatus = 'pending' | 'approved' | 'rejected'
  ```
- **Frontend handling**:
  - `registerDealer()` returns `{ pendingApproval: true, approvalStatus: response?.data?.approvalStatus ?? 'pending', message: response?.message || PENDING_MESSAGE }`.
  - On success UI shows pending-approval screen/message; no portal access granted.
  - On error: maps backend field errors (`normalizeApiError().fieldErrors`) into form errors and shows safe message.
- **Error handling**: shared Axios normalization; UI displays `getApiErrorMessage(err)`.
- **Mobile screen should use**: Dealer Signup / Create Dealer Account screen.

## 2.2 Dealer Login
- **Module name**: `dealerLogin` (API) / `loginDealer` (service)
- **Frontend source files**:
  - `services/api/auth.api.ts`
  - `services/auth/auth.service.ts`
  - `components/auth/DealerLoginForm.tsx`
  - `features/dealer/login/login.validation.ts`
  - `context/DealerAuthContext.tsx` (`login`)
  - `types/auth.types.ts`
- **HTTP method**: `POST`
- **Exact endpoint path**: `/auth/dealer/login`
- **Full API URL**: `${API_BASE_URL}/auth/dealer/login`
- **Request headers**: shared JSON headers; `withCredentials: true`.
- **Authentication requirement**: No for request itself (login endpoint); establishes authenticated cookie session on success (per frontend assumption). Frontend expects cookie to be set by backend.
- **Exact request payload**:
  ```ts
  { email: string, password: string }
  ```
  - Form sends `email: values.email.trim()`, `password: values.password`.
- **Required/optional fields (frontend validation)**:
  - Required: `email` (non-empty, valid email pattern), `password` (required).
- **Actual response structure / TS types used**:
  ```ts
  type DealerLoginResponse = { success: boolean; message: string; data: { dealer: Dealer; token?: string } }
  ```
- **Frontend handling**:
  - On 401 error: throws `DealerAccessDeniedError('unauthenticated', 'Invalid email or password.')`.
  - Reads `response?.data?.dealer`.
  - Checks eligibility (`getDealerEligibility`): must be `role==='dealer'` AND `approvalStatus==='approved'` AND `accountStatus==='active'` AND `isActive===true`.
  - If ineligible: calls `safeLogout()` (POST `/auth/logout`) to clear cookie, then throws `DealerAccessDeniedError` with mapped reason/message (pending/rejected/suspended/inactive/wrong_role/unknown).
  - On success: stores dealer in context state; redirects to safe `next` or `/dealer/dashboard`.
- **Error handling**: normalized API errors; 401 special-cased to generic invalid credentials.
- **Mobile screen should use**: Dealer Login screen.

## 2.3 Get Current User / Session Restore
- **Module name**: `getCurrentUser` (API) / `restoreSession` (service) / `refreshSession` (context)
- **Frontend source files**:
  - `services/api/auth.api.ts`
  - `services/auth/auth.service.ts`
  - `context/DealerAuthContext.tsx`
  - `components/auth/DealerProtectedRoute.tsx`
- **HTTP method**: `GET`
- **Exact endpoint path**: `/auth/me`
- **Full API URL**: `${API_BASE_URL}/auth/me`
- **Request headers**: shared JSON/Accept headers; `withCredentials: true` (cookie session).
- **Authentication requirement**: Yes (expects authenticated session cookie). Frontend treats 401/403/invalid cookie/network as "not an authenticated dealer session" and returns `null`.
- **Exact request payload**: none.
- **Actual response structure / TS types used**:
  ```ts
  type CurrentUserResponse = { success: boolean; message: string; data: { user: Dealer } }
  ```
- **Frontend handling**:
  - Called once on provider mount (`refreshSession`) and can be reused.
  - If user not eligible:
    - if reason is `wrong_role`: does NOT clear backend cookie (to avoid destroying another role's session, e.g. admin), returns null.
    - otherwise clears backend session via `safeLogout()` and returns null.
  - If eligible approved dealer: stores dealer in context.
- **Error handling**: any error -> returns `null` (session not restored). No user-facing error throw from restore.
- **Mobile screen should use**: App bootstrap/session restore, protected-route gate, splash/auth loading.

## 2.4 Dealer Logout
- **Module name**: `dealerLogout` (API) / `logoutDealer` + `safeLogout` (service)
- **Frontend source files**:
  - `services/api/auth.api.ts`
  - `services/auth/auth.service.ts`
  - `context/DealerAuthContext.tsx`
  - `components/dealer-portal-shell.tsx` (logout button)
- **HTTP method**: `POST`
- **Exact endpoint path**: `/auth/logout`
- **Full API URL**: `${API_BASE_URL}/auth/logout`
- **Request headers**: shared JSON headers; `withCredentials: true`.
- **Authentication requirement**: Yes/Session-based (intended to clear backend cookie/session). Frontend also calls it defensively for ineligible sessions.
- **Exact request payload**: none (no body sent).
- **Actual response structure / TS types used**:
  ```ts
  type LogoutResponse = { success: boolean; message: string; data: null }
  ```
- **Frontend handling**:
  - `safeLogout()` swallows errors (`try/catch`, never throws).
  - Context `logout()` always clears local dealer portal storage and local auth state in `finally`, then UI redirects to `/dealer/login`.
- **Error handling**: ignore logout API failure; local state cleared regardless.
- **Mobile screen should use**: Dealer portal/profile menu logout action.

---

## 3. Categories APIs

## 3.1 Get Categories
- **Module name**: `getCategories` (API) / `useCategories` (hook)
- **Frontend source files**:
  - `services/api/categories.api.ts`
  - `hooks/useCategories.ts`
  - `types/category.types.ts`
  - `lib/category-mapping.ts` (mapping/route resolution)
  - `components/product-catalog.tsx` (consumer)
- **HTTP method**: `GET`
- **Exact endpoint path**: `/categories`
- **Full API URL**: `${API_BASE_URL}/categories`
- **Request headers**: shared JSON/Accept headers; `withCredentials: true` configured globally (endpoint is public per code comment).
- **Authentication requirement**: No (comment: "GET /api/v1/categories (public)").
- **Exact request payload**: none.
- **Actual response structure / TS types used**:
  ```ts
  type ApiCategoriesResponse = { success: boolean; message: string; data: ApiCategory[] }

  type ApiCategory = {
    _id?: string;
    name: string;
    slug: string;
    description?: string;
    image?: string;
    displayOrder?: number;
    isActive?: boolean;
    isVisible?: boolean;
    createdBy?: string;
    updatedBy?: string;
    createdAt?: string;
    updatedAt?: string;
    __v?: number;
    productCount?: number;
  }
  ```
- **Frontend handling/normalization**:
  - Accepts `data?.data` only if array; filters to items with string `name` and `slug`.
  - `useCategories()` exposes `{ categories, status: 'loading'|'success'|'empty'|'error', error, isLoading, retry }`.
  - `mapApiCategories()` filters to `isActive !== false && isVisible !== false`, sorts by `displayOrder ?? 0`, maps to UI cards.
- **Error handling**: `useCategories` catches and sets `status='error'`, `error=getApiErrorMessage(err)`, `categories=[]`; supports retry.
- **Mobile screen should use**: Home categories section, Catalogue/Products category filter list, category-to-product resolution.

---

## 4. Products APIs

## 4.1 Get All Products
- **Module name**: `getAllProducts` (API) / `useAllProducts` (hook)
- **Frontend source files**:
  - `services/api/products.api.ts`
  - `hooks/useAllProducts.ts`
  - `lib/product-mapping.ts`
  - `types/product.types.ts`
  - `components/product-catalog.tsx` (all products mode)
  - `app/products/[slug]/page.tsx` (for related products)
- **HTTP method**: `GET`
- **Exact endpoint path**: `/products`
- **Full API URL**: `${API_BASE_URL}/products`
- **Request headers**: shared JSON/Accept headers; `withCredentials: true` globally.
- **Authentication requirement**: No (public products per code comment).
- **Exact request payload**: none.
- **Actual response structure / TS types used**:
  ```ts
  type ApiProductsResponse = { success: boolean; message: string; data: ApiProduct[]; pagination?: ApiPagination }
  type ApiPagination = { page?: number; limit?: number; total?: number; totalPages?: number }
  ```
  `ApiProduct` (actual type):
  ```ts
  {
    _id?: string; name: string; slug: string; SKU?: string;
    category?: { _id?: string; name?: string; slug?: string; image?: string; isActive?: boolean; isVisible?: boolean };
    description?: string; images?: string[]; size?: string; finish?: string; surface?: string; color?: string;
    price?: number; stockQuantity?: number; lowStockThreshold?: number; isFeatured?: boolean; isVisible?: boolean; isActive?: boolean;
    createdAt?: string; updatedAt?: string;
  }
  ```
- **Frontend handling/normalization**:
  - `toList()` returns only items that are objects with string `name`.
  - `useAllProducts()` maps via `mapApiProducts()` to `TileProduct` UI shape, sets status `empty` when none.
  - `mapApiProducts()` filters out `isActive === false || isVisible === false`.
- **Error handling**: hook sets error state/message and supports retry; no dummy fallback.
- **Mobile screen should use**: All Products / Catalogue listing screen; related products on product details.

## 4.2 Get Products by Category (by category `_id`)
- **Module name**: `getProductsByCategory` (API) / `useCategoryProducts` (hook)
- **Frontend source files**:
  - `services/api/products.api.ts`
  - `hooks/useCategoryProducts.ts`
  - `lib/category-mapping.ts` (`findBackendCategory`)
  - `lib/product-mapping.ts`
  - `components/product-catalog.tsx`
- **HTTP method**: `GET`
- **Exact endpoint path**: `/products/category/:categoryId`
- **Actual path template in code**: ``/products/category/${encodeURIComponent(categoryId)}``
- **Full API URL**: `${API_BASE_URL}/products/category/{categoryId}`
- **Request headers**: shared JSON/Accept headers; `withCredentials: true` globally.
- **Authentication requirement**: No (public).
- **Exact request payload**: none.
- **Path params / important behavior**:
  - Uses backend category **`_id`** (NOT slug). Hook resolves `_id` from already-fetched categories using `findBackendCategory()`.
  - If category cannot be resolved to an `_id`, hook returns empty state (no API call).
- **Actual response structure / TS types used**: `ApiProductsResponse` (same as 4.1).
- **Frontend handling**: maps API products to `TileProduct` with selected tag/category image; race-safe; retry supported.
- **Error handling**: hook catches errors, sets `status='error'` and safe message.
- **Mobile screen should use**: Category-specific product listing screen.

## 4.3 Get Product by Slug (Product Details)
- **Module name**: `getProductBySlug` (API) / `useProductBySlug` (hook)
- **Frontend source files**:
  - `services/api/products.api.ts`
  - `hooks/useProductBySlug.ts`
  - `app/products/[slug]/page.tsx`
  - `types/product.types.ts`
- **HTTP method**: `GET`
- **Exact endpoint path**: `/products/slug/:slug`
- **Actual path template in code**: ``/products/slug/${encodeURIComponent(slug)}``
- **Full API URL**: `${API_BASE_URL}/products/slug/{slug}`
- **Request headers**: shared JSON/Accept headers; `withCredentials: true` globally.
- **Authentication requirement**: No (public).
- **Exact request payload**: none.
- **Actual response structure / TS types used**:
  ```ts
  type ApiProductResponse = { success: boolean; message: string; data: ApiProduct }
  ```
- **Frontend handling**:
  - Returns `product` or `null` if missing/invalid.
  - Hook sets `notFound=true` when no slug or product not found; status `'loading'|'success'|'error'`.
  - Product detail page renders image/specs/description and uses `product._id` for Add to Cart.
- **Error handling**: hook catches and sets error + notFound; UI shows retry.
- **Mobile screen should use**: Product Details screen.

---

## 5. Cart APIs (Dealer Cart)

**Common notes (from actual code):**
- Source module: `services/api/cart.api.ts` (all functions).
- Uses shared `apiClient` (cookie auth + `withCredentials`).
- "Backend requires authenticated + approved dealer. No inventory/stock deduction."
- Cart is backend-owned source of truth in portal context (`components/dealer-portal-context.tsx`); no localStorage/sessionStorage cart.
- `productId` is backend product `_id` (Mongo `_id`). Slug/SKU are not valid for cart API calls.
- UI cart state is refreshed from API responses (`applyCart`) and also on mount/auth refresh.
- Optimistic updates used for update/remove/clear with rollback on failure.

### 5.1 Get Cart
- **Module name**: `getCart`
- **Frontend source files**: `services/api/cart.api.ts`, `components/dealer-portal-context.tsx`
- **HTTP method**: `GET`
- **Exact endpoint path**: `/dealer/cart`
- **Full API URL**: `${API_BASE_URL}/dealer/cart`
- **Request headers**: shared JSON/Accept headers; cookie session via `withCredentials: true`.
- **Authentication requirement**: Yes (authenticated + approved dealer required by backend per comment; frontend only fetches when `isAuthenticated` in context).
- **Exact request payload**: none.
- **Actual response structure / TS types used**:
  ```ts
  type ApiCartResponse = { success: boolean; message: string; data: Cart }
  type Cart = {
    _id?: string; dealer?: string; items: CartItem[];
    totalUniqueProducts: number; totalQuantity: number; distinctCategoriesCount: number;
    createdAt?: string; updatedAt?: string;
  }
  type CartItem = { product: CartProduct | string | null; quantity: number; addedAt?: string; updatedAt?: string }
  type CartProduct = {
    _id?: string; name: string; slug?: string; SKU?: string; images?: string[];
    size?: string; finish?: string; surface?: string; color?: string;
    price?: number; stockQuantity?: number; isActive?: boolean; isVisible?: boolean;
    category?: { _id?: string; name?: string; slug?: string; isActive?: boolean; isVisible?: boolean }
  }
  ```
- **Frontend normalization**: `normalizeCart()` defaults missing arrays/counts.
- **Error handling**: context sets `cartError` from `getApiErrorMessage(err)`; supports retry.
- **Mobile screen should use**: Dealer Cart / My Cart screen, cart badge/count refresh, post-login cart sync.

### 5.2 Add Cart Item
- **Module name**: `addCartItem` (API) / `addProductToCart` (portal context) / direct call in `AddToCartButton`
- **Frontend source files**: `services/api/cart.api.ts`, `components/add-to-cart-button.tsx`, `components/dealer-portal-context.tsx`
- **HTTP method**: `POST`
- **Exact endpoint path**: `/dealer/cart/items`
- **Full API URL**: `${API_BASE_URL}/dealer/cart/items`
- **Request headers**: shared JSON/Accept headers; cookie session.
- **Authentication requirement**: Yes (approved dealer). `AddToCartButton` redirects guest to login (`/dealer/login?next=...`) if not authenticated.
- **Exact request payload**:
  ```ts
  { productId: string, quantity: number }
  ```
  - Code sends `quantity` default `1` (`addCartItem(productId, quantity = 1)`).
  - `AddToCartButton` uses selected quantity (defaults to 1) and validates integer >=1.
  - Context validates productId exists and quantity integer >=1 before call.
- **Required/optional fields**:
  - Required: `productId` (backend product `_id`), `quantity` (positive integer in frontend usage).
- **Actual response structure / TS types used**: `ApiCartResponse` (`Cart`).
- **Frontend handling**:
  - On success: applies returned cart to state; button shows "Added to cart".
  - Prevents repeated submissions while busy.
  - Additive behavior comment: "backend adds to existing quantity".
- **Error handling**: shows safe `getApiErrorMessage(err)`; button/context expose error.
- **Mobile screen should use**: Product Details "Add to cart" action (and any quick-add action if added later).

### 5.3 Update Cart Item Quantity
- **Module name**: `updateCartItem` (API) / `updateQuantity` (portal context)
- **Frontend source files**: `services/api/cart.api.ts`, `components/dealer-portal-context.tsx`, `components/dealer-cart.tsx`
- **HTTP method**: `PATCH`
- **Exact endpoint path**: `/dealer/cart/items/:productId`
- **Actual path template in code**: ``/dealer/cart/items/${encodeURIComponent(productId)}``
- **Full API URL**: `${API_BASE_URL}/dealer/cart/items/{productId}`
- **Request headers**: shared JSON/Accept headers; cookie session.
- **Authentication requirement**: Yes (approved dealer).
- **Exact request payload**:
  ```ts
  { quantity: number }
  ```
  - Quantity is a **replacement** value (per code comment). Frontend enforces integer >= 1.
- **Required/optional fields**:
  - Required path param: `productId`.
  - Required body field: `quantity` (positive integer).
- **Actual response structure / TS types used**: `ApiCartResponse` (`Cart`).
- **Frontend handling**: optimistic update, rollback on error, then apply server cart on success.
- **Error handling**: safe message in cart error state.
- **Mobile screen should use**: My Cart quantity stepper/input.

### 5.4 Remove Cart Item
- **Module name**: `removeCartItem` (API) / `removeFromCart` (portal context)
- **Frontend source files**: `services/api/cart.api.ts`, `components/dealer-portal-context.tsx`, `components/dealer-cart.tsx`
- **HTTP method**: `DELETE`
- **Exact endpoint path**: `/dealer/cart/items/:productId`
- **Actual path template in code**: ``/dealer/cart/items/${encodeURIComponent(productId)}``
- **Full API URL**: `${API_BASE_URL}/dealer/cart/items/{productId}`
- **Request headers**: shared JSON/Accept headers; cookie session.
- **Authentication requirement**: Yes (approved dealer).
- **Exact request payload**: none.
- **Required/optional fields**: required path param `productId`.
- **Actual response structure / TS types used**: `ApiCartResponse` (`Cart`).
- **Frontend handling**: optimistic remove + rollback on error; applies returned cart.
- **Error handling**: safe message in cart error state.
- **Mobile screen should use**: My Cart remove item action.

### 5.5 Clear Cart
- **Module name**: `clearCart` (API/context)
- **Frontend source files**: `services/api/cart.api.ts`, `components/dealer-portal-context.tsx`, `components/dealer-cart.tsx`
- **HTTP method**: `DELETE`
- **Exact endpoint path**: `/dealer/cart`
- **Full API URL**: `${API_BASE_URL}/dealer/cart`
- **Request headers**: shared JSON/Accept headers; cookie session.
- **Authentication requirement**: Yes (approved dealer).
- **Exact request payload**: none.
- **Actual response structure / TS types used**: `ApiCartResponse` (`Cart`).
- **Frontend handling**: confirmation UI before clear; optimistic clear + rollback on error; applies returned cart.
- **Error handling**: safe message in cart error state.
- **Mobile screen should use**: My Cart "Clear cart" action.

---

## 6. Profile APIs

### 6.1 Get Dealer Profile
- **Status**: **NOT FOUND** (no dedicated profile fetch API/module/endpoint in inspected user-panel code).
- **What exists instead**: Profile screen uses authenticated dealer data from auth context (`/auth/me` session user mapped in `DealerPortalProvider`) and local editable fields.
- **Sources inspected**: `components/dealer-profile.tsx`, `components/dealer-portal-context.tsx`, `services/api/*`, `hooks/*`.

### 6.2 Update/Edit Dealer Profile
- **Status**: **NOT FOUND as backend API call**.
- **Actual implementation**: local-only profile edit in `DealerPortalProvider.updateProfile()`; persists editable profile fields to `sessionStorage` key `rk-dealer-portal-v1` (not backend).
- **Editable local fields**: `ownerName`, `mobile`, `alternatePhone`, `address`, `city`, `state`, `pinCode`.
- **Non-editable in UI** (managed by RK Tiles): Dealer ID, approval status, business verification, email, business type (per UI note).
- **Frontend source files**: `components/dealer-profile.tsx`, `components/dealer-portal-context.tsx`, `utils/auth.utils.ts`.
- **Mobile screen should use**: Profile screen (but backend update endpoint must be confirmed; currently local-only).

---

## 7. Bookmark APIs

- **Status**: **NOT FOUND**.
- **Evidence**: No bookmark service/hook/type/endpoint references found in inspected `services/`, `lib/`, `hooks/`, `components/`, `app/` for `bookmark/bookmarks/wishlist`.
- **Mobile screen should use**: NOT FOUND (no existing user-panel API integration to port).

---

## 8. Features Implemented with Local State / No Backend API (Important for Mobile Parity)

1. **Dealer profile edit/save** (`components/dealer-profile.tsx`, `components/dealer-portal-context.tsx`)
   - Local React state + `sessionStorage` (`rk-dealer-portal-v1`).
   - No backend `GET/PUT/PATCH` profile endpoint.
2. **Cart badge/count and cart view-model derivation** (`components/dealer-portal-context.tsx`)
   - Derived locally from backend cart response; cart source of truth is backend but UI grouping/category summary is computed locally.
3. **Route guarding/redirects** (`components/auth/DealerProtectedRoute.tsx`)
   - Client-side guard using auth context; redirects to `/dealer/login?next=...`.
4. **Category route mapping / product-card mapping** (`lib/category-mapping.ts`, `lib/product-mapping.ts`)
   - Frontend mapping logic only (no API).
5. **Share product** (`components/share-product-button.tsx`, `lib/share-product.ts`)
   - Uses Web Share API / WhatsApp / mailto / clipboard. No backend API.
6. **Dealer dashboard "quick actions"/overview cards** (`components/dealer/dashboard/*`)
   - Uses local/auth/cart-derived data; no dedicated dashboard API.
7. **Catalogue route** (`app/dealer/(portal)/catalogue/page.tsx`)
   - Redirects to `/products` (no separate dealer catalogue API).

---

## 9. UI/Screen-to-API Mapping (Android)

| Android Screen | APIs to use | Notes |
|---|---|---|
| Splash / Session bootstrap | `GET /auth/me` | Restore cookie/session; decide dealer eligibility. |
| Dealer Signup | `POST /auth/dealer/signup` | On success show pending approval state; do NOT log in. |
| Dealer Login | `POST /auth/dealer/login` then (context uses dealer from response; app may also call `GET /auth/me`) | Enforce eligibility client-side too; only approved+active dealer enters portal. |
| Protected Dealer Area Gate | `GET /auth/me` (restore/refresh) | Redirect unauthenticated/ineligible to login. |
| Home / Categories | `GET /categories` | Public. Filter active+visible, sort by displayOrder. |
| Catalogue / All Products | `GET /products`, optionally `GET /categories` for filters | Public. |
| Category Products | `GET /categories` (resolve category `_id`) + `GET /products/category/{categoryId}` | Must use category `_id`, not slug. |
| Product Details | `GET /products/slug/{slug}` (+ optional `GET /products` for related items) | Add-to-cart needs product `_id`. |
| Add to Cart action (from Product Details) | `POST /dealer/cart/items` | Requires approved dealer session; guest -> login. |
| My Cart | `GET /dealer/cart`, `PATCH /dealer/cart/items/{productId}`, `DELETE /dealer/cart/items/{productId}`, `DELETE /dealer/cart` | Quantity update is replacement value. |
| Dealer Dashboard | `GET /auth/me` (session/user) + `GET /dealer/cart` (summary/preview) | No dedicated dashboard endpoint found. |
| Dealer Profile | `GET /auth/me` (current dealer data) + `GET /dealer/cart` (activity section) | Profile edit is local-only in current web app; no backend update endpoint found. |
| Logout | `POST /auth/logout` | Clear local session/cart/profile cache regardless of API failure. |

---

## 10. Missing / Unverified Information (Must verify before Expo integration)

1. **Actual `NEXT_PUBLIC_API_BASE_URL` value for environments** (dev/stage/prod) — not in code, env-only. `.env*` files were not inspected for secrets/values.
2. **Cookie auth behavior on React Native**: web relies on browser HTTP-only `token` cookie + `withCredentials:true`. RN/Expo networking does not behave like browser cookies by default; native cookie/storage strategy is NOT defined in this frontend.
3. **CSRF/session cookie attributes / cross-origin cookie policy** — NOT FOUND in frontend.
4. **Auth token field usage**: login response type includes `token?: string` but frontend never uses it. Whether mobile should use token auth is UNVERIFIED.
5. **Bookmarks API** — NOT FOUND.
6. **Dealer profile GET/UPDATE API** — NOT FOUND (local-only in current UI).
7. **Forgot password / reset password / change password APIs** — NOT FOUND.
8. **Refresh token / token refresh endpoint** — NOT FOUND.
9. **Order/checkout/requirement submission API** — NOT FOUND (cart is selection only; "No order or request is submitted").
10. **Pagination/filter/query params for products/categories** — NOT FOUND in frontend usage (no query params sent). Response type includes `pagination` but frontend does not use it.
11. **Exact backend error response schema beyond observed fields** (`success/message/errors/stack`) — only partially inferred.
12. **Rate limits / auth expiry behavior details** — only generic 429/401 handling exists.
13. **Image/file upload endpoints** — NOT FOUND.
14. **Product availability semantics** (`stockQuantity` vs stock label) — frontend treats as informational; no reservation logic.
15. **Admin/non-dealer role handling endpoints** — only `/auth/me` role check observed.

---

## 11. Endpoint Inventory (Extracted)

| # | Module | Method | Exact Path | Full URL (baseURL + path) | Auth | Used by |
|---|---|---|---|---|---|---|
| 1 | Dealer Signup | POST | `/auth/dealer/signup` | `${API_BASE_URL}/auth/dealer/signup` | No | Signup screen |
| 2 | Dealer Login | POST | `/auth/dealer/login` | `${API_BASE_URL}/auth/dealer/login` | No (creates session) | Login screen |
| 3 | Current User / Session Restore | GET | `/auth/me` | `${API_BASE_URL}/auth/me` | Yes (cookie session) | Bootstrap/protected routes |
| 4 | Dealer Logout | POST | `/auth/logout` | `${API_BASE_URL}/auth/logout` | Yes (session) | Logout / ineligible-session cleanup |
| 5 | Categories List | GET | `/categories` | `${API_BASE_URL}/categories` | No (public) | Home/categories/catalog filters |
| 6 | All Products | GET | `/products` | `${API_BASE_URL}/products` | No (public) | Catalogue/related products |
| 7 | Products by Category | GET | `/products/category/:categoryId` | `${API_BASE_URL}/products/category/{categoryId}` | No (public) | Category product listing |
| 8 | Product by Slug | GET | `/products/slug/:slug` | `${API_BASE_URL}/products/slug/{slug}` | No (public) | Product details |
| 9 | Get Dealer Cart | GET | `/dealer/cart` | `${API_BASE_URL}/dealer/cart` | Yes (approved dealer) | My Cart/dashboard/profile activity |
| 10 | Add Cart Item | POST | `/dealer/cart/items` | `${API_BASE_URL}/dealer/cart/items` | Yes (approved dealer) | Product details add-to-cart |
| 11 | Update Cart Item Qty | PATCH | `/dealer/cart/items/:productId` | `${API_BASE_URL}/dealer/cart/items/{productId}` | Yes (approved dealer) | My Cart quantity controls |
| 12 | Remove Cart Item | DELETE | `/dealer/cart/items/:productId` | `${API_BASE_URL}/dealer/cart/items/{productId}` | Yes (approved dealer) | My Cart remove action |
| 13 | Clear Cart | DELETE | `/dealer/cart` | `${API_BASE_URL}/dealer/cart` | Yes (approved dealer) | My Cart clear action |

**Total API endpoints found:** **13**

---

## 12. Notes for Expo Android Integration (based on actual frontend behavior)

- Reuse the same endpoint paths and payload property names exactly.
- Preserve cookie-session assumption only if RN client is configured for cookie handling; otherwise confirm backend supports token/header auth (frontend currently does not implement token auth).
- Do not send `confirmPassword` to signup.
- Use product `_id` for cart endpoints; do not use slug/SKU as `productId`.
- Treat cart quantity PATCH as full replacement, not increment.
- Keep dealer eligibility gating same as web (`role=dealer`, `approvalStatus=approved`, `accountStatus=active`, `isActive=true`).
- Profile edit is currently local-only in web; do not assume backend profile update exists.
- No bookmarks API exists in current user panel.
