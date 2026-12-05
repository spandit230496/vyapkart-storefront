"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import { useStorefrontBrand } from "@/lib/storefront-brand";
import {
  placeOrder,
  resolveFileUrl,
  getProduct,
  getCurrentUser,
  getCustomerAddresses,
  saveCustomerAddress,
  validateCoupon,
  listAvailableCoupons,
  getReferralBalance,
  createRazorpayOrderForCheckout,
  verifyRazorpayPayment,
  getOrderByPayment,
  getOrderByRzOrder,
  logFrontendEvent,
  type Address,
  type AvailableCoupon,
} from "@/lib/api";
import { formatINR } from "@/lib/format";

// Only COD + Pay Online (Razorpay) per product decision.
const PAYMENT_METHODS = [
  { id: "COD", label: "Cash on Delivery", desc: "Pay when you receive the order", icon: "💵" },
  { id: "Online", label: "Pay Online", desc: "UPI, Cards, Net Banking & more via Razorpay", icon: "💳" },
];

const EMPTY_FORM = {
  label: "",
  full_name: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

// Load the Razorpay checkout script once (idempotent).
function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && (window as any).Razorpay) return resolve(true);
    if (document.getElementById("razorpay-checkout-script")) return resolve(true);
    const s = document.createElement("script");
    s.id = "razorpay-checkout-script";
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

export default function CheckoutPage() {
  const { items, count, subtotal, mrpTotal, discount, clear, patchProduct, isReady } = useCart();
  const router = useRouter();
  const { config } = useStorefrontBrand();
  const brandName = config.brand_name || "Vyapkart";
  const [method, setMethod] = useState("COD");

  // Backfill missing product images (same as cart): items added from the
  // detail page before get_product returned `image` have no image snapshot.
  useEffect(() => {
    if (!isReady) return;
    let cancelled = false;
    (async () => {
      for (const item of items) {
        if (item.product.image) continue;
        try {
          const fresh = await getProduct(item.product.name);
          if (cancelled) return;
          if (fresh && fresh.image) patchProduct({ ...item.product, image: fresh.image });
        } catch {
          /* leave placeholder */
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, items.length]);

  const [user, setUser] = useState<string | null | undefined>(undefined);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [savingAddr, setSavingAddr] = useState(false);
  const [addrError, setAddrError] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<AvailableCoupon[]>([]);
  const [couponsLoading, setCouponsLoading] = useState(false);

  // Referral redemption state
  const [referralBalance, setReferralBalance] = useState<number>(0);
  const [referralEarned, setReferralEarned] = useState<number>(0);
  const [redeemReferral, setRedeemReferral] = useState(false);
  const [referralLoaded, setReferralLoaded] = useState(false);

  const loadAddresses = useCallback(async () => {
    try {
      const res = await getCustomerAddresses();
      const list = res.addresses || [];
      setAddresses(list);
      if (list.length) {
        const def = list.find((a) => a.is_default) || list[0];
        setSelectedId(def.name);
        setShowForm(false);
      } else {
        setSelectedId(null);
        setShowForm(true);
      }
    } catch {
      setAddresses([]);
    }
  }, []);

  // Load the coupons currently available for this cart total (selectable list).
  const loadCoupons = useCallback(async () => {
    if (!Number(subtotal)) return;
    setCouponsLoading(true);
    try {
      const res = await listAvailableCoupons(Number(subtotal));
      setAvailableCoupons(res.coupons || []);
    } catch {
      setAvailableCoupons([]);
    } finally {
      setCouponsLoading(false);
    }
  }, [subtotal]);

  // Fetch available coupons when logged in and the cart total is known.
  useEffect(() => {
    if (user && Number(subtotal) > 0) loadCoupons();
  }, [user, subtotal, loadCoupons]);

  // Load the logged-in user on mount (undefined = still checking, null = guest).
  useEffect(() => {
    let alive = true;
    getCurrentUser()
      .then((u) => {
        if (!alive) return;
        setUser(u);
        if (u) {
          loadAddresses();
          // Fetch the redeemable referral credit.
          getReferralBalance()
            .then((rb) => {
              if (!alive) return;
              setReferralBalance(Number(rb.balance) || 0);
              setReferralEarned(Number(rb.earned) || 0);
            })
            .catch(() => setReferralBalance(0))
            .finally(() => alive && setReferralLoaded(true));
        } else {
          setReferralLoaded(true);
        }
      })
      .catch(() => {
        if (!alive) return;
        setUser(null);
        setReferralLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [loadAddresses]);

  if (!isReady) {
    return <div className="max-w-6xl mx-auto px-4 py-20 text-center text-gray-400">Loading…</div>;
  }

  if (items.length === 0) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-24 text-center">
        <div className="text-6xl mb-4">🛒</div>
        <h1 className="text-xl font-bold mb-2">Your cart is empty</h1>
        <Link href="/" className="inline-block mt-4 bg-meesho-pink text-white px-8 py-3 rounded-md font-semibold">
          Start Shopping
        </Link>
      </div>
    );
  }

  // Coupon discount is subtracted server-side; reflect it live in the summary.
  const couponDiscount = appliedCoupon?.discount || 0;
  // Referral credit applied against this order (capped at the payable amount).
  const referralDiscount = redeemReferral ? Math.min(referralBalance, Math.max(0, Number(subtotal || 0) - couponDiscount)) : 0;
  const payableTotal = Math.max(0, Number(subtotal || 0) - couponDiscount - referralDiscount);

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    if (!form.full_name.trim()) return "Full name is required";
    if (!/^\d{10}$/.test(form.phone.trim())) return "Enter a valid 10-digit phone number";
    if (!form.address.trim()) return "Address is required";
    if (!form.city.trim()) return "City is required";
    if (!form.state.trim()) return "State is required";
    if (!/^\d{6}$/.test(form.pincode.trim())) return "Enter a valid 6-digit pincode";
    return null;
  };

  const saveNewAddress = async (): Promise<Address | null> => {
    const err = validate();
    if (err) {
      setAddrError(err);
      return null;
    }
    setAddrError(null);
    setSavingAddr(true);
    try {
      const res = await saveCustomerAddress({
        ...form,
        label: form.label || (addresses.length === 0 ? "Home" : "Other"),
        is_default: addresses.length === 0,
      });
      return res.address;
    } catch (e: any) {
      setAddrError(e.message || "Could not save address.");
      return null;
    } finally {
      setSavingAddr(false);
    }
  };

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) {
      setCouponError("Enter a coupon code.");
      return;
    }
    setApplying(true);
    setCouponError(null);
    setCouponMsg(null);
    try {
      const res = await validateCoupon(code, Number(subtotal || 0));
      if (res.valid && res.code) {
        setAppliedCoupon({ code: res.code, discount: res.discount || 0 });
        setCouponMsg(`Coupon ${res.code} applied — you save ${formatINR(res.discount || 0)}`);
        setCouponError(null);
      } else {
        setAppliedCoupon(null);
        setCouponError(res.reason || "This coupon cannot be applied.");
      }
    } catch (e: any) {
      setAppliedCoupon(null);
      setCouponError(e.message || "Could not validate coupon.");
    } finally {
      setApplying(false);
    }
  };

  const applyCouponFromList = async (coupon: AvailableCoupon) => {
    // Tap a listed coupon to apply it directly (no need to type the code).
    setAppliedCoupon({ code: coupon.code, discount: coupon.discount });
    setCouponInput(coupon.code);
    setCouponMsg(`Coupon ${coupon.code} applied — you save ${formatINR(coupon.discount)}`);
    setCouponError(null);
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMsg(null);
    setCouponError(null);
  };

  const payWithRazorpay = async (
    amount: number,
    onVerified: (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => Promise<void>
  ): Promise<boolean> => {
    // Pay-first flow: create a Razorpay order for the amount (no marketplace order
    // exists yet). Returns true when payment verified + order created.
    const ready = await loadRazorpayScript();
    if (!ready || !(window as any).Razorpay) {
      throw new Error("Razorpay could not be loaded. Check your connection and try again.");
    }
    const orderResp = await createRazorpayOrderForCheckout(amount);
    if (!orderResp.order_id) {
      throw new Error("Could not create the payment. Please try again.");
    }
    return new Promise<boolean>((resolve, reject) => {
      let rzInstance: any = null;
      // Try to recover a captured payment whose verify response was lost or
      // whose Razorpay dialog reported a spurious failure. Tries the payment id
      // first (if Razorpay handed one back), then the Razorpay ORDER id which
      // the checkout always holds — the generic "Something went wrong" dialog
      // (after PhonePe) may not include a payment_id.
      const recover = async (paymentId?: string): Promise<any> => {
        const rzOrderId = orderResp.order_id;
        if (paymentId) {
          try {
            const rec = await getOrderByPayment(paymentId);
            if (rec?.order) return rec;
          } catch {
            /* try next */
          }
        }
        if (rzOrderId) {
          try {
            const rec = await getOrderByRzOrder(rzOrderId);
            if (rec?.order) return rec;
          } catch {
            /* none */
          }
        }
        return null;
      };
      const finishSuccess = async (resp: any) => {
        try {
          await onVerified(resp);
          resolve(true);
        } catch (e: any) {
          // If the verify call failed but the payment was actually captured
          // server-side (slow network lost the response), recover the order
          // instead of showing a false "not placed" error.
          const rec = await recover(resp?.razorpay_payment_id);
          if (rec) {
            await onVerified({ ...resp, _recovered: true, _recoveredOrder: rec });
            resolve(true);
            return;
          }
          reject(new Error(e.message || "Payment verification failed."));
        }
      };
      const rz = new (window as any).Razorpay({
        key: orderResp.key_id,
        amount: orderResp.amount,
        currency: orderResp.currency,
        name: brandName,
        description: `Order payment`,
        order_id: orderResp.order_id,
        handler: (response: any) => {
          rzInstance?.close?.();
          // Log the raw Razorpay success response for diagnostics.
          void logFrontendEvent("razorpay_success_response", {
            razorpay_order_id: response?.razorpay_order_id,
            razorpay_payment_id: response?.razorpay_payment_id,
            razorpay_signature: response?.razorpay_signature,
          });
          void finishSuccess(response);
        },
        modal: {
          ondismiss: async () => {
            // The user closed the Razorpay modal (GO BACK). The payment may
            // still have been captured server-side (e.g. the success dialog
            // errored before redirect). Recover before declaring failure.
            try {
              const rec = await recover("");
              if (rec) {
                rzInstance?.close?.();
                // The UPI/redirect flow often lands here: the browser never got
                // the `handler` response, but the payment WAS captured. Log it
                // so the capture is never silent.
                void logFrontendEvent("razorpay_recovered_response", {
                  razorpay_order_id: orderResp.order_id,
                  razorpay_payment_id: rec?.razorpay_payment_id || rec?.payment_id,
                  recovered_order: rec?.order,
                  reason: "modal_dismissed",
                });
                await onVerified({ _recovered: true, _recoveredOrder: rec } as any);
                resolve(true);
                return;
              }
            } catch {
              /* no recovery */
            }
            resolve(false);
          },
        },
        theme: { color: "#7d58ba" },
      });
      rzInstance = rz;
      rz.on("payment.failed", async (resp: any) => {
        // Razorpay may report a failure even when the payment was actually
        // captured (transient redirect/network error). If the order exists
        // server-side, recover and treat it as success — do NOT reject.
        const pid =
          resp?.error?.metadata?.payment_id ||
          resp?.error?.metadata?.paymentId ||
          resp?.razorpay_payment_id ||
          resp?.payment_id ||
          "";
        // Log the raw Razorpay failure response for diagnostics.
        void logFrontendEvent("razorpay_failed_response", resp);
        const rec = await recover(pid);
        if (rec) {
          rzInstance?.close?.();
          await onVerified({ razorpay_payment_id: pid, _recovered: true, _recoveredOrder: rec } as any);
          resolve(true);
          return;
        }
        reject(new Error(resp?.error?.description || "Payment failed. Please try again."));
      });
      // Also recover on Razorpay's generic error dialog (e.g. "Something went
      // wrong" after PhonePe) — the payment may still have been captured. Here
      // Razorpay often does NOT pass a payment_id, so we rely on the order id.
      rz.on("error", async (resp: any) => {
        const pid = resp?.error?.metadata?.payment_id || resp?.razorpay_payment_id || "";
        // Log the raw Razorpay error dialog response for diagnostics.
        void logFrontendEvent("razorpay_error_response", resp);
        const rec = await recover(pid);
        if (rec) {
          rzInstance?.close?.();
          await onVerified({ razorpay_payment_id: pid, _recovered: true, _recoveredOrder: rec } as any);
          resolve(true);
          return;
        }
      });
      rz.open();
    });
  };

  const handlePlace = async () => {
    // Must be logged in to place an order.
    const me = user === undefined ? await getCurrentUser().catch(() => null) : user;
    if (!me) {
      router.push("/account?next=/checkout");
      return;
    }
    setError(null);

    // If adding a new address, save it first and link it to the customer.
    let addressId = selectedId;
    if (showForm) {
      const saved = await saveNewAddress();
      if (!saved) return;
      addressId = saved.name;
      setSelectedId(saved.name);
    }
    if (!addressId) {
      setError("Please select or add a delivery address.");
      return;
    }

    setPlacing(true);
    try {
      // Build the order payload (used for COD immediately, or passed to the
      // Razorpay verify for Online so the order is created only after payment).
      const orderPayload = {
        customer_name: form.full_name || "Customer",
        customer_email: me,
        customer_phone: form.phone || undefined,
        address_id: addressId,
        items: items.map((i) => ({ product: i.product.name, qty: i.qty })),
        coupon_code: appliedCoupon?.code,
        referral_redeem: referralDiscount || undefined,
      };

      let orderName: string = "";
      let publicOrderNumber: string = "";
      let grandTotal: number = 0;

      if (method === "COD") {
        // COD: order is created immediately (unpaid until delivery).
        const res = await placeOrder({
          ...orderPayload,
          payment_method: "COD",
        });
        orderName = res.order;
        publicOrderNumber = res.public_order_number || "";
        grandTotal = res.grand_total;
      } else {
        // Online (pay-first): create the Razorpay order, and only on verified
        // payment does the server create the marketplace order. If the user
        // dismisses or payment fails, NO order is placed.
        const paid = await payWithRazorpay(payableTotal, async (resp) => {
          // Recovery path: the verify response was lost, but getOrderByPayment
          // found the order already created server-side. Use that order info.
          if ((resp as any)._recovered && (resp as any)._recoveredOrder) {
            const rec = (resp as any)._recoveredOrder;
            orderName = rec.order;
            publicOrderNumber = rec.public_order_number || "";
            grandTotal = rec.grand_total ?? payableTotal;
            return;
          }
          const verified = await verifyRazorpayPayment({
            order: null,
            razorpay_order_id: resp.razorpay_order_id,
            razorpay_payment_id: resp.razorpay_payment_id,
            razorpay_signature: resp.razorpay_signature,
            ...orderPayload,
            shipping_charge: 0,
            // The cart-level `discount` is the product's MRP savings (already
            // reflected in the selling price/rate). Sending it here as the order
            // `discount` double-counts it and produces a NEGATIVE grand_total.
            // Coupon discounts are applied server-side via coupon_code. So the
            // order-level discount is always 0.
            discount: 0,
          });
          orderName = verified.order;
          grandTotal = payableTotal;
        });
        if (!paid) {
          // Modal dismissed or payment not completed — no order was placed.
          setError("Payment was not completed, so your order was not placed. Please try again.");
          setPlacing(false);
          return;
        }
        if (!orderName) {
          setError("Payment could not be confirmed. Please try again.");
          setPlacing(false);
          return;
        }
      }

      clear();
      router.push(
        `/order-success?order=${encodeURIComponent(orderName)}&pub=${encodeURIComponent(publicOrderNumber)}&total=${grandTotal}`
      );
    } catch (e: any) {
      setError(e.message || "Could not place order. Please try again.");
      setPlacing(false);
    }
  };

  const input = "w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-meesho-pink";

  return (
    <div className="max-w-6xl mx-auto px-3 lg:px-6 py-4">
      <h1 className="text-xl font-bold text-gray-900 mb-4">Checkout</h1>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Address */}
          <div className="bg-white border border-gray-100 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-gray-900">Delivery Address</h2>
              {!showForm && (
                <button
                  type="button"
                  onClick={() => setShowForm(true)}
                  className="text-xs font-semibold text-meesho-pink hover:underline"
                >
                  + Add new address
                </button>
              )}
            </div>

            {/* Saved addresses */}
            {!showForm && addresses.length > 0 && (
              <div className="space-y-2 mb-3">
                {addresses.map((a) => (
                  <label
                    key={a.name}
                    className={`flex items-start gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedId === a.name ? "border-meesho-pink bg-meesho-pink-light" : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedId === a.name}
                      onChange={() => {
                        setSelectedId(a.name);
                        setShowForm(false);
                        setForm(EMPTY_FORM);
                      }}
                      className="mt-1 accent-meesho-pink"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-gray-800">{a.label || a.full_name}</span>
                        {!!a.is_default && (
                          <span className="text-[10px] font-bold text-meesho-pink bg-white border border-meesho-pink rounded px-1.5 py-0.5">
                            DEFAULT
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-600 mt-0.5">
                        {a.full_name} · +91 {a.phone}
                      </div>
                      <div className="text-xs text-gray-500">
                        {a.address}, {a.city}{a.state ? `, ${a.state}` : ""} — {a.pincode}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}

            {/* New address form */}
            {showForm && (
              <div className="grid sm:grid-cols-2 gap-3">
                <input placeholder="Address Label (Home/Work)" value={form.label} onChange={update("label")} className={input} />
                <input placeholder="Full Name *" value={form.full_name} onChange={update("full_name")} className={input} />
                <input placeholder="Phone (10 digits) *" value={form.phone} onChange={update("phone")} className={input} inputMode="numeric" maxLength={10} />
                <input placeholder="Pincode (6 digits) *" value={form.pincode} onChange={update("pincode")} className={input} inputMode="numeric" maxLength={6} />
                <input placeholder="Address (House No, Street) *" value={form.address} onChange={update("address")} className={`${input} sm:col-span-2`} />
                <input placeholder="City *" value={form.city} onChange={update("city")} className={input} />
                <input placeholder="State *" value={form.state} onChange={update("state")} className={input} />
                {addrError && <div className="text-xs text-meesho-red bg-meesho-pink-light p-2 rounded sm:col-span-2">{addrError}</div>}
                {addresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setForm(EMPTY_FORM);
                      setAddrError(null);
                    }}
                    className="sm:col-span-2 text-xs font-semibold text-gray-500 hover:text-meesho-pink"
                  >
                    ← Cancel (use saved address)
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Payment */}
          <div className="bg-white border border-gray-100 rounded-lg p-4">
            <h2 className="font-bold text-gray-900 mb-3">Payment Method</h2>
            <div className="space-y-2">
              {PAYMENT_METHODS.map((m) => (
                <label key={m.id} className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${method === m.id ? "border-meesho-pink bg-meesho-pink-light" : "border-gray-200 hover:border-gray-300"}`}>
                  <input type="radio" name="payment" checked={method === m.id} onChange={() => setMethod(m.id)} className="accent-meesho-pink" />
                  <span className="text-xl">{m.icon}</span>
                  <div>
                    <div className="text-sm font-semibold text-gray-800">{m.label}</div>
                    <div className="text-xs text-gray-500">{m.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Coupon / Promotion */}
          <div className="bg-white border border-gray-100 rounded-lg p-4">
            <h2 className="font-bold text-gray-900 mb-3">Apply Coupon / Promotion Code</h2>
            {appliedCoupon ? (
              <div className="flex items-center justify-between p-3 border border-meesho-green bg-green-50 rounded-lg">
                <div>
                  <div className="text-sm font-bold text-meesho-green">{appliedCoupon.code} applied</div>
                  <div className="text-xs text-gray-600">You save {formatINR(appliedCoupon.discount)}</div>
                </div>
                <button type="button" onClick={removeCoupon} className="text-xs font-semibold text-meesho-red hover:underline">
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  placeholder="Enter coupon code (e.g. SAVE10)"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  className={input}
                />
                <button
                  type="button"
                  onClick={applyCoupon}
                  disabled={applying}
                  className="shrink-0 px-4 py-2 rounded-md text-sm font-bold text-white bg-meesho-pink hover:bg-meesho-pink-bright disabled:opacity-60"
                >
                  {applying ? "Checking…" : "Apply"}
                </button>
              </div>
            )}
            {couponMsg && <div className="mt-2 text-xs text-meesho-green">{couponMsg}</div>}
            {couponError && <div className="mt-2 text-xs text-meesho-red">{couponError}</div>}

            {/* Selectable list of currently-available coupons */}
            {!appliedCoupon && (
              <div className="mt-3">
                {couponsLoading ? (
                  <div className="text-xs text-gray-400">Loading coupons…</div>
                ) : availableCoupons.length > 0 ? (
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      Available coupons
                    </div>
                    {availableCoupons.map((c) => {
                      const selected = couponInput === c.code;
                      return (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => applyCouponFromList(c)}
                          className={`w-full flex items-center gap-3 p-3 border rounded-lg text-left transition-colors ${
                            selected
                              ? "border-meesho-pink bg-meesho-pink-light"
                              : "border-dashed border-meesho-pink/40 hover:border-meesho-pink"
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-meesho-pink">{c.code}</span>
                              <span className="text-[11px] font-semibold text-meesho-green">
                                {c.discount_type === "Percentage" ? `${c.discount_value}% OFF` : `${formatINR(c.discount_value)} OFF`}
                              </span>
                            </div>
                            {c.description && (
                              <div className="text-xs text-gray-600 mt-0.5 line-clamp-2">{c.description}</div>
                            )}
                            <div className="text-[11px] text-gray-400 mt-0.5">
                              {c.min_order_value ? `Min order ${formatINR(c.min_order_value)}` : "No minimum"}
                              {c.valid_upto ? ` · Valid till ${new Date(c.valid_upto).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}
                            </div>
                          </div>
                          <span className={`shrink-0 text-[11px] font-bold ${selected ? "text-meesho-pink" : "text-gray-400"}`}>
                            {selected ? "✓ Selected" : "APPLY ›"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-xs text-gray-400">No coupons available for this order.</div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-100 rounded-lg p-4 sticky top-20">
            <h2 className="font-bold text-gray-900 mb-3">Order Summary</h2>
            <div className="space-y-2 max-h-48 overflow-y-auto mb-3">
              {items.map((i) => (
                <div key={i.product.name} className="flex items-center gap-2 text-sm">
                  <div className="w-10 h-10 rounded bg-gray-100 overflow-hidden shrink-0">
                    {resolveFileUrl(i.product.image) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={resolveFileUrl(i.product.image)} alt="" className="w-full h-full object-cover" />
                    ) : null}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-gray-700 truncate">{i.product.product_name}</div>
                    <div className="text-xs text-gray-500">Qty {i.qty}</div>
                  </div>
                  <div className="text-sm font-medium">{formatINR((Number(i.prefs?.price ?? i.product.price) || 0) * i.qty)}</div>
                </div>
              ))}
            </div>

            {/* Referral credit redemption — only when there is a redeemable balance */}
            {user && referralLoaded && referralBalance > 0 && (
              <div className={`mb-3 p-3 rounded-lg border ${redeemReferral ? "border-meesho-pink bg-meesho-pink-light" : "border-gray-200"}`}>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={redeemReferral}
                    onChange={(e) => setRedeemReferral(e.target.checked)}
                    className="mt-0.5 accent-meesho-pink"
                  />
                  <div className="flex-1">
                    <div className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
                      Redeem referral credit
                      <span className="text-[10px] font-bold text-meesho-pink bg-white border border-meesho-pink rounded px-1.5 py-0.5">EARNED {formatINR(referralEarned)}</span>
                    </div>
                    <div className="text-xs text-gray-600 mt-0.5">
                      {redeemReferral ? (
                        <span className="font-semibold text-meesho-green">
                          {formatINR(referralDiscount)} applied — {formatINR(referralBalance - referralDiscount)} left
                        </span>
                      ) : (
                        <>Apply {formatINR(referralDiscount)} from your {formatINR(referralBalance)} available balance to this order.</>
                      )}
                    </div>
                  </div>
                </label>
              </div>
            )}

            <div className="space-y-2 text-sm border-t border-gray-100 pt-3">
              <div className="flex justify-between"><span className="text-gray-600">Price ({count} items)</span><span>{formatINR(mrpTotal)}</span></div>
              <div className="flex justify-between text-meesho-green"><span>Discount</span><span>− {formatINR(discount)}</span></div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-meesho-green"><span>Coupon ({appliedCoupon?.code})</span><span>− {formatINR(couponDiscount)}</span></div>
              )}
              {referralDiscount > 0 && (
                <div className="flex justify-between text-meesho-green"><span>Referral credit</span><span>− {formatINR(referralDiscount)}</span></div>
              )}
              <div className="flex justify-between"><span className="text-gray-600">Delivery</span><span className="text-meesho-green">FREE</span></div>
              <div className="border-t border-dashed border-gray-200 my-1" />
              <div className="flex justify-between font-bold text-base"><span>Total</span><span>{formatINR(payableTotal)}</span></div>
            </div>
            {error && <div className="mt-3 text-xs text-meesho-red bg-meesho-pink-light p-2 rounded">{error}</div>}
            {user === null && (
              <div className="mt-3 text-xs text-meesho-red bg-meesho-pink-light p-3 rounded">
                <p className="font-semibold">You need to log in to place an order.</p>
                <Link href="/account?next=/checkout" className="underline font-semibold mt-1 inline-block">
                  Log in / Register
                </Link>
              </div>
            )}
            <button
              onClick={handlePlace}
              disabled={placing || savingAddr || user === null}
              className="w-full mt-4 py-3 rounded-md font-bold text-white bg-meesho-pink hover:bg-meesho-pink-bright transition-colors disabled:opacity-60"
            >
              {placing ? (method === "Online" ? "Processing payment…" : "Placing order…") : savingAddr ? "Saving address…" : user === null ? "Log in to place order" : `Place Order · ${formatINR(payableTotal)}`}
            </button>
            {method === "Online" && (
              <p className="mt-2 text-[11px] text-gray-400 text-center">
                You will be redirected to Razorpay to pay via UPI, Card or Net Banking.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
