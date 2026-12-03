"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMyOrders, getCurrentUser, type OrderDetail } from "@/lib/api";
import { formatINR } from "@/lib/format";

const STATUS_COLOR: Record<string, string> = {
  Pending: "bg-meesho-yellow text-gray-900",
  Processing: "bg-blue-100 text-blue-700",
  Packed: "bg-purple-100 text-purple-700",
  Shipped: "bg-teal-100 text-teal-700",
  "Partially Fulfilled": "bg-blue-100 text-blue-700",
  Completed: "bg-green-100 text-green-700",
  Cancelled: "bg-red-100 text-red-700",
  // Fulfillment status (granular pipeline)
  Placed: "bg-meesho-yellow text-gray-900",
  Confirmed: "bg-blue-100 text-blue-700",
  Accepted: "bg-indigo-100 text-indigo-700",
  "Picked Up": "bg-purple-100 text-purple-700",
  "In Transit": "bg-teal-100 text-teal-700",
  "Out for Delivery": "bg-orange-100 text-orange-700",
  Delivered: "bg-green-100 text-green-700",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getCurrentUser()
      .then((u) => alive && setUser(u))
      .catch(() => {});
    getMyOrders()
      .then((res) => alive && setOrders(res.orders || []))
      .catch(() => alive && setOrders([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  if (loading) {
    return <div className="max-w-3xl mx-auto px-4 py-20 text-center text-gray-400">Loading orders…</div>;
  }

  return (
    <div className="max-w-3xl mx-auto px-3 lg:px-6 py-4">
      <h1 className="text-xl font-bold text-gray-900 mb-4">My Orders</h1>

      {!user ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">🔐</div>
          <p className="text-gray-500 mb-4">Please log in to view your orders.</p>
          <Link href="/account" className="inline-block bg-meesho-pink text-white px-8 py-3 rounded-md font-semibold">
            Login
          </Link>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">📦</div>
          <p>You have no orders yet.</p>
          <Link href="/" className="inline-block mt-4 text-meesho-pink font-semibold">Start shopping →</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => {
            const date = o.creation ? new Date(o.creation).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
            return (
              <Link key={o.name} href={`/orders/${o.name}`} className="block bg-white border border-gray-100 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-gray-800">{o.public_order_number || o.name}</span>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLOR[o.fulfillment_status || o.status] || "bg-gray-100 text-gray-600"}`}>
                    {o.fulfillment_status || o.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">{date} · {o.payment_method}</span>
                  <span className="font-bold text-gray-900">{formatINR(o.grand_total)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
