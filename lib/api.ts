/**
 * Vyapkart storefront API client.
 *
 * The backend is the Frappe bench serving the `vyapcart` app. The API host is
 * injected from the environment via NEXT_PUBLIC_API_URL and used by Next.js
 * rewrites (next.config.ts) to proxy /api/* to the backend — so the browser
 * stays same-origin and cookies/CSRF work without CORS. The client itself only
 * ever calls relative /api/method/<module>.<method> paths.
 *
 * Frappe responses: `{ message: <payload> }` on success, or
 * `{ exc_type, exception, _server_messages }` on error.
 */

/** Resolve a method URL (same-origin; Next.js rewrites proxy /api/* to the backend). */
export function methodUrl(method: string): string {
  return `/api/method/${method.replace(/^\/+/, "")}`;
}

/** Read a cookie by name (client-side). */
export function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp("(?:^|; )" + name.replace(/([.$?*|{}()[\]\\/+^])/g, "\\$1") + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : null;
}

function extractMessage(data: any): any {
  if (data && data.message !== undefined) return data.message;
  return data;
}

function throwApiError(data: any): never {
  let msg = "Request failed";
  if (data?.exception) msg = data.exception;
  else if (data?._server_messages) {
    try {
      const parsed = JSON.parse(data._server_messages);
      // _server_messages is an array of JSON-encoded message objects.
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          const obj = typeof entry === "string" ? JSON.parse(entry) : entry;
          if (obj?.message) {
            msg = String(obj.message).replace(/<[^>]*>/g, "");
            break;
          }
        }
      } else if (parsed?.[0]?.message) {
        msg = parsed[0].message.replace(/<[^>]*>/g, "");
      }
    } catch {
      /* keep default */
    }
  } else if (data?.message && typeof data.message === "string") {
    msg = data.message;
  }
  const err = new Error(msg) as Error & { exc_type?: string; http_status?: number };
  err.exc_type = data?.exc_type;
  err.http_status = data?.http_status;
  throw err;
}

export interface ApiOptions {
  method?: "GET" | "POST";
  /** Form/body params. For POST, sent as application/x-www-form-urlencoded (Frappe style). */
  params?: Record<string, unknown>;
  /** Include Frappe's CSRF token header (needed for POST on cookie-authenticated sites). */
  csrf?: boolean;
}

/** Module-level CSRF token cache; lazily fetched from the backend on first POST. */
let csrfTokenCache: string | null = null;
let csrfTokenPromise: Promise<string | null> | null = null;

/**
 * Fetch the session's CSRF token from the backend (whitelisted
 * `vyapcart.api.get_csrf_token`), falling back to the `csrf_token` cookie.
 * Frappe never sets a `csrf_token` cookie — it only embeds the token in the
 * desk page — so a SPA must fetch it explicitly. Without this, once the
 * session HAS a token (from a desk visit), every storefront POST without the
 * `X-Frappe-CSRF-Token` header fails with CSRFTokenError -> HTTP 400.
 */
export async function fetchCsrfToken(): Promise<string | null> {
  const cookieToken = getCookie("csrf_token");
  if (cookieToken) {
    csrfTokenCache = cookieToken;
    return cookieToken;
  }
  if (csrfTokenCache) return csrfTokenCache;
  if (csrfTokenPromise) return csrfTokenPromise;

  csrfTokenPromise = (async () => {
    try {
      const res = await fetch(methodUrl("vyapcart.api.get_csrf_token"), {
        credentials: "include",
      });
      if (!res.ok) return null;
      const data = await res.json();
      const token = data?.message?.csrf_token || data?.csrf_token || null;
      csrfTokenCache = token;
      return token;
    } catch {
      return null;
    } finally {
      csrfTokenPromise = null;
    }
  })();
  return csrfTokenPromise;
}

/** Drop the cached CSRF token so the next POST refetches it (call after login/logout). */
export function resetCsrfToken(): void {
  csrfTokenCache = null;
  csrfTokenPromise = null;
}

/**
 * Call a Frappe whitelisted method. `params` become query args for GET and
 * form body for POST. Cookies (session_id) are sent automatically same-origin;
 * when the API host differs from the page origin, pass `withCredentials` via
 * fetch and rely on CORS credentials (configured on the bench).
 */
export async function api<T = any>(method: string, opts: ApiOptions = {}): Promise<T> {
  const { method: httpMethod = "GET", params = {}, csrf = true } = opts;
  const url = new URL(methodUrl(method), typeof window !== "undefined" ? window.location.origin : "http://localhost");

  const headers: Record<string, string> = {};
  let body: BodyInit | undefined;

  if (httpMethod === "POST") {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    const usp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null) continue;
      usp.set(k, typeof v === "object" ? JSON.stringify(v) : String(v));
    }
    body = usp.toString();
    if (csrf) {
      // Prefer the fetched token; fall back to the cookie (legacy behavior).
      let token = csrfTokenCache || getCookie("csrf_token");
      if (!token) token = await fetchCsrfToken();
      if (token) headers["X-Frappe-CSRF-Token"] = token;
    }
  } else {
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null) continue;
      url.searchParams.set(k, typeof v === "object" ? JSON.stringify(v) : String(v));
    }
  }

  const res = await fetch(url.toString(), {
    method: httpMethod,
    headers,
    body,
    credentials: "include",
  });

  let data: any;
  try {
    data = await res.json();
  } catch {
    throw new Error(`API ${method} returned non-JSON (HTTP ${res.status})`);
  }

  if (!res.ok || (data && (data.exception || data.exc_type))) {
    throwApiError(data);
  }
  return extractMessage(data) as T;
}

/* ------------------------------------------------------------------ */
/* Types (mirror the vyapcart Frappe API response shapes)              */
/* ------------------------------------------------------------------ */

export interface Product {
  name: string;
  product_name: string;
  vendor: string;
  vendor_name?: string;
  category: string;
  price: number;
  mrp: number;
  wholesale_price?: number;
  wholesale_moq?: number;
  stock_qty: number;
  sku?: string;
  status: string;
  image?: string;
  promoted?: boolean;
  promotion_priority?: number;
}

export interface ProductDetail extends Product {
  description?: string;
  vendor_name?: string;
  attributes: { attr_name: string; attr_value: string }[];
  images: { image: string; is_primary: number }[];
}

export interface Category {
  name: string;
  category_name: string;
  image?: string;
  description?: string;
  parent_category?: string;
  product_count: number;
}

export interface Address {
  name: string;
  label?: string;
  full_name: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  state?: string;
  pincode: string;
  is_default?: number | boolean;
}

export interface CartItemPrefs {
  size?: string;
  /** Selected colour / variant name (Meesho "Select Size & Variant"). */
  variant?: string;
  easyReturns?: "yes" | "no";
  /** Effective unit price after the chosen preference (e.g. ₹87 for restricted returns). */
  price?: number;
  /** Effective MRP after the chosen preference. */
  mrp?: number;
}

export interface CartItem {
  product: ProductDetail | Product;
  qty: number;
  prefs?: CartItemPrefs;
}

export interface ShippingAddress {
  full_name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  email?: string;
}

export interface OrderItem {
  product: string;
  item_name: string;
  qty: number;
  rate: number;
  amount: number;
  vendor?: string;
  vendor_name?: string;
  image?: string;
}

export interface VendorOrderSummary {
  name: string;
  vendor: string;
  vendor_name?: string;
  status: string;
  subtotal: number;
  commission_amount: number;
  net_amount: number;
  erpnext_sales_order?: string;
}

export interface OrderDetail {
  name: string;
  order_uuid?: string;
  public_order_number?: string;
  status: string;
  fulfillment_status?: string;
  payment_method: string;
  payment_status: string;
  subtotal: number;
  shipping_charge: number;
  discount: number;
  coupon_code?: string | null;
  coupon_discount?: number;
  referral_redeemed?: number;
  grand_total: number;
  show_gst_on_invoice?: boolean;
  gst_rate?: number;
  tax_amount?: number;
  creation: string;
  shipping_address: ShippingAddress[];
}

export interface StatusLogEntry {
  status: string;
  timestamp: string;
  location?: string | null;
  note?: string | null;
}

export interface LogisticsTracking {
  logistics_status?: string | null;
  fulfillment_status?: string | null;
  logistics_provider?: string | null;
  tracking_number?: string | null;
  shipment?: string | null;
  status_log?: StatusLogEntry[];
}

export interface OrderDetailResponse {
  order: OrderDetail;
  items: OrderItem[];
  vendor_orders: VendorOrderSummary[];
  logistics?: LogisticsTracking;
}

/* ------------------------------------------------------------------ */
/* Endpoint helpers                                                    */
/* ------------------------------------------------------------------ */

export const getCategories = () =>
  api<{ categories: Category[] }>("vyapcart.api.get_categories");

export const getProducts = (
  params: {
    category?: string;
    search?: string;
    limit?: number;
    offset?: number;
    min_price?: number;
    max_price?: number;
    sort?: "price_asc" | "price_desc" | "rating_desc";
    vendor?: string;
    section?: "top" | "new" | "best";
  } = {}
) =>
  api<{ products: Product[]; total?: number; has_more?: boolean }>("vyapcart.api.get_products", { params });

export interface HomeSections {
  top_products: Product[];
  new_arrivals: Product[];
  best_sellers: Product[];
}

export const getHomeSections = (limit = 8) =>
  api<HomeSections>("vyapcart.api.get_home_sections", { params: { limit } });

export const getProduct = (product: string) =>
  api<ProductDetail>("vyapcart.api.get_product", { params: { product } });

/* ------------------------------------------------------------------ */
/* Product promotion (sponsored) — vendor bids to surface their product */
/* ------------------------------------------------------------------ */

export interface Promotion {
  name: string;
  product: string;
  bid_amount: number;
  start_date?: string;
  end_date?: string;
  status: string;
  is_active: boolean;
  creation?: string;
}

/** Vendor action: place a promotion bid on one of their own approved products. */
export const submitProductPromotion = (product: string, bid_amount: number, start_date?: string, end_date?: string) =>
  api<{ name: string; status: string; bid_amount: number }>("vyapcart.api.submit_product_promotion", {
    params: { product, bid_amount, start_date, end_date },
  });

/** Vendor action: list the current vendor's promotion bids. */
export const getMyPromotions = () =>
  api<Promotion[]>("vyapcart.api.get_my_promotions", { params: {} });

/** Admin action: approve/activate a promotion bid. */
export const activatePromotion = (promotion: string) =>
  api<{ name: string; status: string; is_active: boolean }>("vyapcart.api.activate_promotion", {
    params: { promotion },
  });

/** Vendor/admin action: cancel a promotion bid. */
export const cancelPromotion = (promotion: string) =>
  api<{ name: string; status: string; is_active: boolean }>("vyapcart.api.cancel_promotion", {
    params: { promotion },
  });

/* ------------------------------------------------------------------ */
/* Storefront branding / offers / wholesale vendors (dynamic)          */
/* ------------------------------------------------------------------ */

export interface StorefrontOffer {
  title: string;
  subtitle: string;
  image: string;
  link: string;
  discount_label: string;
}

export interface StorefrontWholesaleVendor {
  name: string;
  vendor_name: string;
  logo: string;
}

export interface StorefrontHelpFAQ {
  question: string;
  answer: string;
}

export interface StorefrontPerk {
  title: string;
  subtitle: string;
  emoji: string;
  icon_color: string;
  bg_color: string;
}

export interface StorefrontConfig {
  brand_name: string;
  brand_tagline: string;
  brand_logo: string;
  brand_photo: string;
  favicon: string;
  offers: StorefrontOffer[];
  wholesale_vendors: StorefrontWholesaleVendor[];
  // Home page banner
  show_home_banner: boolean;
  home_banner_title: string;
  home_banner_subtitle: string;
  home_banner_image: string;
  home_banner_link: string;
  // Curated sections (Top / New / Best) visibility
  show_home_sections: boolean;
  // Service perks
  perks: StorefrontPerk[];
  // Download app banner (top)
  show_download_app_banner: boolean;
  download_app_text: string;
  download_app_link: string;
  support_email: string;
  support_phone: string;
  support_whatsapp: string;
  help_url: string;
  help_faqs: StorefrontHelpFAQ[];
  referral_enabled: boolean;
  referral_reward_amount: number;
  referral_reward_percentage: number;
  referral_welcome_bonus: number;
}

/** Public, guest-accessible storefront branding + offers + wholesale vendors. */
export const getStorefrontConfig = () =>
  api<StorefrontConfig>("vyapcart.api.get_storefront_config");

/** Submit a support ticket (guest-accessible). */
export const submitHelpRequest = (payload: {
  subject: string;
  message: string;
  category?: string;
  email?: string;
  phone?: string;
}) => api<{ name: string; message: string }>("vyapcart.api.submit_help_request", {
  method: "POST",
  params: payload,
});

/** Logged-in user's referral code, share link, and stats. */
export interface ReferralInfo {
  enabled: boolean;
  code: string;
  phone: string;
  customer_name: string;
  referrals_count: number;
  reward_earned: number;
  reward_amount: number;
  reward_percentage: number;
  welcome_bonus: number;
  referred_by: string;
  /** Amount of earned referral credit still redeemable against orders. */
  redeemable: number;
}

export const getReferralInfo = () => api<ReferralInfo>("vyapcart.api.get_referral_info");

/** Redeemable referral credit for the logged-in customer. */
export interface ReferralBalance {
  balance: number;
  earned: number;
  redeemed: number;
  message?: string;
}

export const getReferralBalance = () => api<ReferralBalance>("vyapcart.api.get_referral_balance");

/* ------------------------------------------------------------------ */
/* Wholesale (B2B) listing — IndiaMART-style seller cards              */
/* ------------------------------------------------------------------ */

export interface WholesaleProduct {
  name: string;
  product_name: string;
  category: string;
  price: number;
  mrp: number;
  wholesale_price: number;
  wholesale_moq: number;
  stock_qty: number;
  sku?: string;
  image?: string;
  vendor?: string;
  vendor_name?: string;
  vendor_phone?: string;
  vendor_location?: string;
  vendor_years?: number;
}

export const getWholesaleProducts = (
  params: { category?: string; search?: string; limit?: number; offset?: number } = {}
) =>
  api<{ products: WholesaleProduct[]; total?: number; has_more?: boolean }>("vyapcart.api.get_wholesale_products", { params });

/** IndiaMART-style "Get Best Price" requirement form submission. */
export const submitWholesaleEnquiry = (payload: {
  product: string;
  quantity: number;
  unit?: string;
  customer_name: string;
  mobile: string;
  email?: string;
  city?: string;
  message?: string;
}) =>
  api<{ enquiry: string; message: string }>("vyapcart.api.submit_wholesale_enquiry", {
    method: "POST",
    params: payload,
  });

export type WholesaleEnquiry = {
  name: string;
  product: string;
  product_name: string;
  quantity: number;
  unit: string;
  customer_name: string;
  mobile: string;
  city?: string;
  message?: string;
  status: string;
  creation: string;
  vendor?: string;
  vendor_name?: string;
  product_image?: string;
};

/** Return the current buyer's submitted wholesale enquiries. */
export const getMyWholesaleEnquiries = () =>
  api<WholesaleEnquiry[]>("vyapcart.api.get_my_wholesale_enquiries");

/** Public store info for a vendor (name, rating, image, product count, categories). */
export const getVendor = (vendor: string) =>
  api<{ vendor: { name: string; vendor_name: string; business_name?: string; profile_image?: string | null; rating?: number | null; rating_count?: number | null; product_count: number; categories: string[] } }>(
    "vyapcart.api.get_vendor",
    { params: { vendor } }
  );

export const placeOrder = (payload: Record<string, unknown>) =>
  api<{ order: string; order_uuid?: string; public_order_number?: string; status: string; grand_total: number }>(
    "vyapcart.api.place_order",
    {
      method: "POST",
      params: payload,
    }
  );

/** Validate a promotion / coupon code for the current cart total. */
export const validateCoupon = (code: string, order_total: number) =>
  api<{
    valid: boolean;
    reason?: string;
    code?: string;
    discount?: number;
    discount_type?: string;
    discount_value?: number;
    description?: string;
  }>("vyapcart.api.validate_coupon", {
    method: "POST",
    params: { code, order_total },
  });

/** List coupons currently available for the cart total (selectable). */
export const listAvailableCoupons = (order_total: number) =>
  api<{ coupons: AvailableCoupon[] }>("vyapcart.api.list_available_coupons", {
    method: "POST",
    params: { order_total },
  });

export interface AvailableCoupon {
  code: string;
  description: string;
  discount_type: string;
  discount_value: number;
  min_order_value?: number;
  max_discount?: number;
  valid_upto?: string;
  discount: number;
}

/** Create a Razorpay Order server-side for a checkout (returns public key + order id). */
export const createRazorpayOrder = (order: string, amount: number) =>
  api<{
    key_id: string;
    order_id: string;
    amount: number;
    currency: string;
    receipt: string;
  }>("vyapcart.api.create_razorpay_order", {
    method: "POST",
    params: { order, amount },
  });

/** Create a Razorpay Order BEFORE any marketplace order exists (pay-first flow). */
export const createRazorpayOrderForCheckout = (amount: number, receipt?: string) =>
  api<{
    key_id: string;
    order_id: string;
    amount: number;
    currency: string;
    receipt?: string;
  }>("vyapcart.api.create_razorpay_order_for_checkout", {
    method: "POST",
    params: { amount, receipt },
  });

/** Verify a Razorpay payment signature server-side (records it in the ledger).
 *  When `order` is null, the checkout payload is passed and the marketplace order
 *  is created server-side ONLY after the signature verifies (pay-first flow). */
export const verifyRazorpayPayment = (payload: {
  order: string | null;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  items?: Record<string, unknown>[];
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  address_id?: string;
  coupon_code?: string;
  shipping_charge?: number;
  discount?: number;
  referral_redeem?: number;
}) =>
  api<{ success: boolean; transaction: string; payment_id: string; order: string }>(
    "vyapcart.api.verify_razorpay_payment",
    {
      method: "POST",
      params: payload,
    }
  );

/** Razorpay public key id (safe for the client). */
export const getRazorpayPublicKey = () =>
  api<{ key_id: string; enabled: boolean }>("vyapcart.api.get_razorpay_public_key");

/** Recovery helper: find the order for a payment that succeeded server-side but
 *  whose verify response was lost on the client (slow network). Returns the
 *  order + public number + total, or `{ order: null }` if none. */
export const getOrderByPayment = (payment_id: string) =>
  api<{ order: string | null; public_order_number?: string; grand_total?: number; payment_status?: string }>(
    "vyapcart.api.get_order_by_payment",
    { params: { payment_id } }
  );

/** Recovery helper: find the customer's Paid order by the Razorpay ORDER id.
 *  The checkout always holds the `razorpay_order_id`, even when the Razorpay
 *  error dialog doesn't hand back a `payment_id`. */
export const getOrderByRzOrder = (razorpay_order_id: string) =>
  api<{ order: string | null; public_order_number?: string; grand_total?: number; payment_status?: string }>(
    "vyapcart.api.get_order_by_rz_order",
    { params: { razorpay_order_id } }
  );

/** The customer's payment ledger (success + failed, with transaction ids). */
export const getPaymentTransactions = () =>
  api<{ payments: PaymentTransaction[] }>("vyapcart.api.get_payment_transactions");

export interface PaymentTransaction {
  name: string;
  order: string;
  method: string;
  status: string;
  amount: number;
  date: string;
  transaction_id?: string;
  gateway?: string;
  razorpay_payment_id?: string;
  refunded?: boolean;
  refund_amount?: number;
  refund_request?: string;
}

/** Submit a vendor application from the public storefront. Never assigns a role server-side. */
export const submitVendorApplication = (payload: Record<string, unknown>) =>
  api<{ application: string; status: string }>("vyapcart.api.submit_vendor_application", {
    method: "POST",
    params: payload,
  });

export const getMyOrders = () => api<{ orders: OrderDetail[] }>("vyapcart.api.get_my_orders");

export const getOrder = (order: string) =>
  api<OrderDetailResponse>("vyapcart.api.get_order", {
    params: { order },
  });

/** Current logged-in user (Frappe). Returns the email string, or null for guest.
 *  frappe.auth.get_logged_user returns `{ message: "email" }` when logged in and
 *  throws PermissionError when a guest — both handled here. */
export const getCurrentUser = async (): Promise<string | null> => {
  try {
    const res = await api<string>("frappe.auth.get_logged_user");
    if (!res) return null;
    if (typeof res === "string") return res === "Guest" ? null : res;
    // Fallback: { message, user } shape
    const anyRes = res as unknown as { user?: string; message?: string };
    const u = anyRes.user ?? anyRes.message;
    return u && u !== "Guest" ? u : null;
  } catch {
    return null;
  }
};

/** Login via Frappe's native API (sets session cookie). */
export const loginUser = (usr: string, pwd: string) =>
  api<{ message: string }>("login", {
    method: "POST",
    params: { usr, pwd },
  });

/** Register a new store customer (auto-logs in). */
export const registerCustomer = (payload: { email: string; full_name: string; phone?: string; password: string }) =>
  api<{ message: string; email: string }>("vyapcart.api.register_customer", {
    method: "POST",
    params: payload,
  });

/** Log out the current user. */
export const logoutUser = () => api("vyapcart.api.logout", { method: "POST" });

/** Request an OTP for phone login. Returns the normalized phone + test flag.
 *  In test mode `test_otp` carries the OTP value so the UI can auto-fill it. */
export const sendOtp = (phone: string) =>
  api<{ message: string; test: boolean; phone: string; test_otp?: string }>("vyapcart.api.send_otp", {
    method: "POST",
    params: { phone },
  });

/** Verify an OTP and log in (or create the account). */
export const verifyOtpLogin = (phone: string, otp: string, referral?: string) =>
  api<{ message: string; email: string; phone: string }>("vyapcart.api.verify_otp_login", {
    method: "POST",
    params: { phone, otp, ...(referral ? { referral } : {}) },
  });

/** Whether a User already exists for a phone (for UI hints). */
export const otpLoginStatus = (phone: string) =>
  api<{ exists: boolean; registered: boolean; phone: string }>("vyapcart.api.otp_login_status", {
    method: "POST",
    params: { phone },
  });

/** The current store customer's profile (own only). */
export const getCustomerProfile = () =>
  api<{ profile: { name: string | null; customer_name: string; email: string; phone?: string | null; profile_image?: string | null; user: string } | null }>(
    "vyapcart.api.get_customer_profile"
  );

/** Update the current customer's own profile (name/email/phone/photo). */
export const updateCustomerProfile = (data: { full_name?: string; email?: string; phone?: string; profile_image?: string }) =>
  api<{ profile: { name: string; customer_name: string; email: string; phone?: string; profile_image?: string } }>(
    "vyapcart.api.update_customer_profile",
    { method: "POST", params: data }
  );

/* ------------------------------------------------------------------ */
/* Bank & UPI details (profile page)                                   */
/* ------------------------------------------------------------------ */

export interface BankDetail {
  name: string;
  account_holder: string;
  bank_name: string;
  account_number: string;
  ifsc_code?: string;
  upi_id?: string;
  is_default?: number | boolean;
}

/** The current customer's bank/UPI details (own only). */
export const getBankDetails = () =>
  api<{ details: BankDetail[] }>("vyapcart.api.get_bank_details");

/** Create or update a bank/UPI detail. */
export const saveBankDetail = (data: Partial<BankDetail> & { is_default?: boolean }) =>
  api<{ detail: BankDetail; details: BankDetail[] }>("vyapcart.api.save_bank_detail", {
    method: "POST",
    params: data,
  });

/** Delete a bank/UPI detail. */
export const deleteBankDetail = (name: string) =>
  api<{ deleted: boolean; details: BankDetail[] }>("vyapcart.api.delete_bank_detail", {
    method: "POST",
    params: { name },
  });

/** Mark one bank/UPI detail as the default. */
export const setDefaultBank = (name: string) =>
  api<{ default: string; details: BankDetail[] }>("vyapcart.api.set_default_bank", {
    method: "POST",
    params: { name },
  });

/* ------------------------------------------------------------------ */
/* Payment & refund history                                            */
/* ------------------------------------------------------------------ */

export interface PaymentHistoryItem {
  type: "payment" | "refund";
  order: string;
  method: string;
  status: string;
  amount: number;
  date: string;
  order_status: string;
  request?: string;
  transaction_id?: string;
  gateway?: string;
  razorpay_payment_id?: string;
  refunded?: boolean;
  refund_amount?: number;
  refund_request?: string;
}

/** The current customer's payment history (own only). */
export const getPaymentHistory = () =>
  api<{ payments: PaymentHistoryItem[] }>("vyapcart.api.get_payment_history");

/** The current customer's saved addresses (own only). */
export const getCustomerAddresses = () =>
  api<{ addresses: Address[] }>("vyapcart.api.get_customer_addresses");

/** The current customer's default address (own only), or null. */
export const getDefaultAddress = () =>
  api<{ address: Address | null }>("vyapcart.api.get_default_address");

/** Create or update a customer address. */
export const saveCustomerAddress = (data: Partial<Address> & { is_default?: boolean }) =>
  api<{ address: Address }>("vyapcart.api.save_customer_address", {
    method: "POST",
    params: data,
  });

/** Delete a customer address. */
export const deleteCustomerAddress = (name: string) =>
  api<{ deleted: boolean }>("vyapcart.api.delete_customer_address", {
    method: "POST",
    params: { name },
  });

/** Mark one of the customer's addresses as the default. */
export const setDefaultAddress = (name: string) =>
  api<{ default: string }>("vyapcart.api.set_default_address", {
    method: "POST",
    params: { name },
  });

/** Resolve a Frappe /files/... path. Same-origin relative paths are proxied by
 *  Next.js rewrites to the env-injected backend host. */
export function resolveFileUrl(path?: string): string {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith("/")) return path;
  return `/${path}`;
}

/** Effective unit price: wholesale when qty reaches MOQ, else the selling price.
 *  Mirrors vyapcart.api._effective_unit_price server-side, so the cart preview
 *  and the order total agree. */
export function effectiveUnitPrice(product: { price?: number; wholesale_price?: number; wholesale_moq?: number }, qty: number): number {
  const price = Number(product?.price) || 0;
  const wholesalePrice = Number(product?.wholesale_price) || 0;
  const wholesaleMoq = Number(product?.wholesale_moq) || 0;
  if (wholesalePrice > 0 && wholesaleMoq > 0 && qty >= wholesaleMoq) {
    return wholesalePrice;
  }
  return price;
}

/* ------------------------------------------------------------------ */
/* Wishlist (Meesho-style)                                             */
/* ------------------------------------------------------------------ */

export interface WishlistItem {
  name: string;
  product: string;
  product_name: string;
  price: number;
  mrp: number;
  image?: string;
  creation: string;
}

/** The current customer's wishlist items (own only). */
export const getWishlist = () =>
  api<{ items: WishlistItem[]; count: number }>("vyapcart.api.get_wishlist");

/** Toggle a product in the wishlist (add if absent, remove if present). */
export const toggleWishlist = (product: string) =>
  api<{ added: boolean; product: string; count: number }>("vyapcart.api.toggle_wishlist", {
    method: "POST",
    params: { product },
  });

/** Remove a product from the wishlist (explicit). */
export const removeFromWishlist = (product: string) =>
  api<{ removed: boolean; count: number }>("vyapcart.api.remove_from_wishlist", {
    method: "POST",
    params: { product },
  });

/** The set of product names currently in the wishlist (for tile state). */
export const getWishlistNames = () =>
  api<{ names: string[] }>("vyapcart.api.get_wishlist_names");

/* ------------------------------------------------------------------ */
/* Followed shops (customers follow vendor stores)                     */
/* ------------------------------------------------------------------ */

export interface FollowedShop {
  name: string;
  vendor: string;
  vendor_name: string;
  creation: string;
}

/** The vendors the current customer follows (own only). */
export const getFollowedShops = () =>
  api<{ shops: FollowedShop[]; count: number }>("vyapcart.api.get_followed_shops");

/** Toggle follow a shop (add if absent, remove if present). */
export const toggleFollowShop = (vendor: string) =>
  api<{ added: boolean; vendor: string; count: number }>("vyapcart.api.toggle_follow_shop", {
    method: "POST",
    params: { vendor },
  });

/** Unfollow a shop (explicit). */
export const unfollowShop = (vendor: string) =>
  api<{ removed: boolean; count: number }>("vyapcart.api.unfollow_shop", {
    method: "POST",
    params: { vendor },
  });

/** The set of vendor names the customer follows (for button state). */
export const getFollowedShopNames = () =>
  api<{ names: string[] }>("vyapcart.api.get_followed_shop_names");

/* ------------------------------------------------------------------ */
/* Product ratings (customers rate ordered products)                   */
/* ------------------------------------------------------------------ */

export interface MyRating {
  rating: number;
  review?: string;
}

export interface RatingSummary {
  avg: number;
  count: number;
}

/** Rate an ordered product (1-5 stars). Backend validates the product was ordered. */
export const rateProduct = (product: string, rating: number, review?: string, order?: string) =>
  api<{ success: boolean; rating: number }>("vyapcart.api.rate_product", {
    method: "POST",
    params: { product, rating, review: review || "", order: order || "" },
  });

/** The current customer's ratings, keyed by product (own only). */
export const getMyRatings = (products?: string[]) =>
  api<{ ratings: Record<string, MyRating> }>("vyapcart.api.get_my_ratings", {
    params: products && products.length ? { products: JSON.stringify(products) } : {},
  });

/** Public aggregate rating for a product. */
export const getProductRatingSummary = (product: string) =>
  api<RatingSummary & { ratings: { rating: string }[] }>("vyapcart.api.get_product_rating_summary", {
    params: { product },
  });

export interface ProductReview {
  name: string;
  customer: string;
  reviewer: string;
  rating: number;
  review: string;
  creation: string;
  date: string;
}

/** Public paginated list of all reviews for a product. */
export const getProductReviews = (product: string, limit = 10, offset = 0) =>
  api<{ reviews: ProductReview[]; total: number; limit: number; offset: number }>(
    "vyapcart.api.get_product_reviews",
    { params: { product, limit, offset } },
  );

/* Vendor/seller ratings (customers rate sellers they ordered from)         */

/** Rate a seller (1-5 stars) from an order that included their product. */
export const rateVendor = (vendor: string, rating: number, review?: string, order?: string) =>
  api<{ success: boolean; rating: number }>("vyapcart.api.rate_vendor", {
    method: "POST",
    params: { vendor, rating, review: review || "", order: order || "" },
  });

/** The current customer's own rating for a seller (or null). */
export const getMyVendorRating = (vendor: string) =>
  api<{ rating: { rating: number; review: string; creation: string } | null }>(
    "vyapcart.api.get_my_vendor_rating",
    { params: { vendor } },
  );

/** Public aggregate rating for a seller (avg, count). */
export const getVendorRatingSummary = (vendor: string) =>
  api<RatingSummary & { ratings: { rating: string }[] }>("vyapcart.api.get_vendor_rating_summary", {
    params: { vendor },
  });

/** Public paginated list of all reviews for a seller. */
export const getVendorReviews = (vendor: string, limit = 10, offset = 0) =>
  api<{ reviews: ProductReview[]; total: number; limit: number; offset: number }>(
    "vyapcart.api.get_vendor_reviews",
    { params: { vendor, limit, offset } },
  );

export interface ReturnRequest {
  name: string;
  order: string;
  request_type: "Return" | "Replace";
  status: string;
  reason: string;
  refund_amount: number;
  creation: string;
  date: string;
}

/** Create a Return/Replace request for an order. */
export const createReturnRequest = (order: string, requestType: string, reason: string, items: { product: string; qty: number }[]) =>
  api<{ success: boolean; name: string; refund_amount: number }>("vyapcart.api.create_return_request", {
    method: "POST",
    params: { order, request_type: requestType, reason, items: JSON.stringify(items) },
  });

/** The customer's return/replace requests (own only). */
export const getReturnRequests = (order?: string) =>
  api<{ requests: ReturnRequest[] }>("vyapcart.api.get_return_requests", {
    params: order ? { order } : {},
  });

/* ---------------------------------------------------------------------------
 * Frontend error logging
 * ------------------------------------------------------------------------- */

/**
 * Report a frontend (browser) error to the backend, where it lands in the
 * Frappe `Error Log` (desk -> Error Log, error = "Frontend Error"). Fire and
 * forget: never throws, never blocks the UI, never recurses.
 *
 * The backend caps field lengths, so truncate here too to keep the payload
 * small. We POST without CSRF for a few reasons: the endpoint is
 * guest-accessible, errors can fire during a guest/anon session, and we don't
 * want a CSRF failure to produce a *second* error.
 */
export async function logFrontendError(payload: {
  message?: string | null;
  source?: string | null;
  lineno?: number | null;
  colno?: number | null;
  stack?: string | null;
  path?: string | null;
}): Promise<void> {
  try {
    await api("vyapcart.api.log_frontend_error", {
      method: "POST",
      csrf: false,
      params: {
        message: (payload.message ?? "").slice(0, 2000) || undefined,
        source: (payload.source ?? "").slice(0, 500) || undefined,
        lineno: payload.lineno ?? undefined,
        colno: payload.colno ?? undefined,
        stack: (payload.stack ?? "").slice(0, 4000) || undefined,
        path: (payload.path ?? "").slice(0, 500) || undefined,
      },
    });
  } catch {
    // Swallow — logging must never break the app or loop.
  }
}

/**
 * Report a frontend *event* (not an error) to the backend for diagnostics —
 * e.g. the raw Razorpay checkout response received in a payment callback.
 * Fire and forget; never throws. The payload is JSON-stringified and capped
 * by the backend.
 */
export async function logFrontendEvent(event: string, payload: unknown): Promise<void> {
  try {
    await api("vyapcart.api.log_frontend_event", {
      method: "POST",
      csrf: false,
      params: {
        event,
        payload: JSON.stringify(payload).slice(0, 4000),
        path:
          typeof window !== "undefined"
            ? window.location.pathname + window.location.search
            : undefined,
      },
    });
  } catch {
    // Swallow — logging must never break the app or loop.
  }
}
