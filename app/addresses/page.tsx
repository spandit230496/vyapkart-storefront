"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  getCustomerAddresses,
  saveCustomerAddress,
  deleteCustomerAddress,
  setDefaultAddress,
  type Address,
} from "@/lib/api";

const EMPTY_FORM = {
  label: "",
  full_name: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(() => {
    getCustomerAddresses()
      .then((r) => setAddresses(r.addresses || []))
      .catch(() => setAddresses([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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

  const save = async () => {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await saveCustomerAddress({
        ...(editing ? { name: editing.name } : {}),
        ...form,
        label: form.label || (addresses.length === 0 ? "Home" : "Other"),
        is_default: editing ? !!editing.is_default : addresses.length === 0,
      });
      setShowForm(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      setMsg(editing ? "Address updated." : "Address added.");
      load();
    } catch (e: any) {
      setError(e.message || "Could not save address.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (name: string) => {
    if (!window.confirm("Delete this address?")) return;
    setBusy(true);
    try {
      await deleteCustomerAddress(name);
      setMsg("Address deleted.");
      load();
    } catch (e: any) {
      setError(e.message || "Could not delete address.");
    } finally {
      setBusy(false);
    }
  };

  const makeDefault = async (name: string) => {
    setBusy(true);
    try {
      await setDefaultAddress(name);
      setMsg("Default address updated.");
      load();
    } catch (e: any) {
      setError(e.message || "Could not update default.");
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-meesho-pink";

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold text-gray-900">My Addresses</h1>
        <button
          type="button"
          onClick={() => {
            setShowForm(true);
            setEditing(null);
            setForm(EMPTY_FORM);
            setError(null);
          }}
          className="text-sm font-semibold text-meesho-pink hover:underline"
        >
          + Add address
        </button>
      </div>

      {msg && <div className="text-xs text-meesho-green bg-green-50 p-2 rounded mb-3">{msg}</div>}
      {error && <div className="text-xs text-meesho-red bg-meesho-pink-light p-2 rounded mb-3">{error}</div>}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border border-gray-100 rounded-lg p-4 animate-pulse h-20" />
          ))}
        </div>
      ) : addresses.length === 0 && !showForm ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">📍</div>
          <p className="mb-4">No saved addresses yet.</p>
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="bg-meesho-pink text-white px-6 py-2.5 rounded-md font-semibold"
          >
            Add your first address
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {addresses.map((a) => (
            <div key={a.name} className="bg-white border border-gray-100 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <span className="text-xl mt-0.5">📍</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-gray-900">{a.label || a.full_name}</span>
                    {!!a.is_default && (
                      <span className="text-[10px] font-bold text-meesho-pink bg-meesho-pink-light rounded px-1.5 py-0.5">
                        DEFAULT
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-600 mt-0.5">{a.full_name} · +91 {a.phone}</div>
                  <div className="text-xs text-gray-500">
                    {a.address}, {a.city}{a.state ? `, ${a.state}` : ""} — {a.pincode}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-50">
                {!a.is_default && (
                  <button type="button" onClick={() => makeDefault(a.name)} disabled={busy} className="text-xs font-semibold text-gray-600 hover:text-meesho-pink">
                    Set as default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditing(a);
                    setForm({
                      label: a.label || "",
                      full_name: a.full_name || "",
                      phone: a.phone || "",
                      address: a.address || "",
                      city: a.city || "",
                      state: a.state || "",
                      pincode: a.pincode || "",
                    });
                    setShowForm(true);
                    setError(null);
                  }}
                  className="text-xs font-semibold text-gray-600 hover:text-meesho-pink"
                >
                  Edit
                </button>
                <button type="button" onClick={() => remove(a.name)} disabled={busy} className="text-xs font-semibold text-meesho-red hover:underline">
                  Delete
                </button>
              </div>
            </div>
          ))}

          {showForm && (
            <div className="bg-white border border-meesho-pink rounded-lg p-4">
              <h2 className="font-bold text-gray-900 mb-3">{editing ? "Edit Address" : "Add Address"}</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <input placeholder="Address Label (Home/Work)" value={form.label} onChange={update("label")} className={input} />
                <input placeholder="Full Name *" value={form.full_name} onChange={update("full_name")} className={input} />
                <input placeholder="Phone (10 digits) *" value={form.phone} onChange={update("phone")} className={input} inputMode="numeric" maxLength={10} />
                <input placeholder="Pincode (6 digits) *" value={form.pincode} onChange={update("pincode")} className={input} inputMode="numeric" maxLength={6} />
                <input placeholder="Address (House No, Street) *" value={form.address} onChange={update("address")} className={`${input} sm:col-span-2`} />
                <input placeholder="City *" value={form.city} onChange={update("city")} className={input} />
                <input placeholder="State *" value={form.state} onChange={update("state")} className={input} />
                <div className="sm:col-span-2 flex gap-3">
                  <button type="button" onClick={save} disabled={busy} className="flex-1 py-2.5 rounded-md bg-meesho-pink text-white text-sm font-semibold disabled:opacity-60">
                    {busy ? "Saving…" : "Save Address"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditing(null);
                      setForm(EMPTY_FORM);
                      setError(null);
                    }}
                    className="flex-1 py-2.5 rounded-md border border-gray-300 text-sm font-semibold text-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <Link href="/account" className="inline-block mt-6 text-xs font-semibold text-gray-500 hover:text-meesho-pink">
        ← Back to account
      </Link>
    </div>
  );
}
