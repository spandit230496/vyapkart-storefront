"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getBankDetails,
  saveBankDetail,
  deleteBankDetail,
  setDefaultBank,
  type BankDetail,
} from "@/lib/api";

const input =
  "w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-meesho-pink";

export default function BankUpiPage() {
  const [details, setDetails] = useState<BankDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editName, setEditName] = useState<string | null>(null);
  const [form, setForm] = useState({ account_holder: "", bank_name: "", account_number: "", ifsc_code: "", upi_id: "" });

  const refresh = () =>
    getBankDetails()
      .then((r) => {
        setDetails(r.details || []);
        setLoggedIn(true);
      })
      .catch(() => setLoggedIn(false))
      .finally(() => setLoading(false));

  useEffect(() => {
    refresh();
  }, []);

  const openAdd = () => {
    setEditName(null);
    setForm({ account_holder: "", bank_name: "", account_number: "", ifsc_code: "", upi_id: "" });
    setShowForm(true);
    setError(null);
  };

  const openEdit = (d: BankDetail) => {
    setEditName(d.name);
    setForm({
      account_holder: d.account_holder,
      bank_name: d.bank_name,
      account_number: d.account_number,
      ifsc_code: d.ifsc_code || "",
      upi_id: d.upi_id || "",
    });
    setShowForm(true);
    setError(null);
  };

  const save = async () => {
    setError(null);
    setMsg(null);
    if (!form.account_holder.trim() || !form.bank_name.trim() || !form.account_number.trim()) {
      setError("Account holder, bank name and account number are required.");
      return;
    }
    try {
      const res = await saveBankDetail({ ...form, name: editName || undefined } as any);
      setDetails(res.details || []);
      setShowForm(false);
      setMsg(editName ? "Bank details updated." : "Bank details added.");
    } catch (e: any) {
      setError(e.message || "Could not save bank details.");
    }
  };

  const del = async (name: string) => {
    if (!confirm("Delete this bank/UPI detail?")) return;
    setError(null);
    try {
      const res = await deleteBankDetail(name);
      setDetails(res.details || []);
    } catch (e: any) {
      setError(e.message || "Could not delete.");
    }
  };

  const makeDefault = async (name: string) => {
    setError(null);
    try {
      const res = await setDefaultBank(name);
      setDetails(res.details || []);
    } catch (e: any) {
      setError(e.message || "Could not set default.");
    }
  };

  if (loading) {
    return <div className="max-w-md mx-auto px-4 py-20 text-center text-gray-400">Loading…</div>;
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🔒</div>
        <p className="text-gray-500 mb-4">Please log in to manage your bank details.</p>
        <Link href="/account" className="text-meesho-pink font-semibold">Log in</Link>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <nav className="text-xs text-gray-400 mb-3">
        <Link href="/account" className="hover:text-meesho-pink">Account</Link>
        <span className="mx-1">/</span>
        <span className="text-gray-600">Bank & UPI Details</span>
      </nav>

      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold text-gray-900">Bank & UPI Details</h1>
        {!showForm && (
          <button type="button" onClick={openAdd} className="text-sm font-semibold text-meesho-pink">
            + Add
          </button>
        )}
      </div>

      {msg && <div className="text-xs text-meesho-green bg-green-50 p-2 rounded mb-3">{msg}</div>}
      {error && <div className="text-xs text-meesho-red bg-meesho-pink-light p-2 rounded mb-3">{error}</div>}

      {/* List */}
      {details.length > 0 && (
        <div className="space-y-3">
          {details.map((d) => (
            <div key={d.name} className="bg-white border border-gray-100 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-900 text-sm">{d.bank_name}</span>
                    {d.is_default ? (
                      <span className="text-[10px] font-bold text-meesho-green bg-green-50 rounded px-1.5 py-0.5">DEFAULT</span>
                    ) : null}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {d.account_holder} · <span className="font-mono">•••• {d.account_number.slice(-4)}</span>
                  </div>
                  {d.ifsc_code && <div className="text-xs text-gray-500 mt-0.5">IFSC: {d.ifsc_code}</div>}
                  {d.upi_id && <div className="text-xs text-gray-500 mt-0.5">UPI: {d.upi_id}</div>}
                </div>
              </div>
              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-50 text-xs font-semibold">
                {!d.is_default && (
                  <button type="button" onClick={() => makeDefault(d.name)} className="text-gray-600">
                    Set as default
                  </button>
                )}
                <button type="button" onClick={() => openEdit(d)} className="text-meesho-pink">
                  Edit
                </button>
                <button type="button" onClick={() => del(d.name)} className="text-meesho-red">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!showForm && details.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">🏦</div>
          <p className="text-sm">No bank or UPI details yet.</p>
          <button type="button" onClick={openAdd} className="mt-3 text-sm font-semibold text-meesho-pink">
            + Add bank / UPI
          </button>
        </div>
      )}

      {/* Form */}
      {showForm && (
        <div className="bg-white border border-gray-100 rounded-lg p-4 space-y-3">
          <h2 className="text-sm font-bold text-gray-900">{editName ? "Edit" : "Add"} Bank / UPI</h2>
          <input placeholder="Account Holder Name" value={form.account_holder} onChange={(e) => setForm({ ...form, account_holder: e.target.value })} className={input} />
          <input placeholder="Bank Name" value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} className={input} />
          <input placeholder="Account Number" value={form.account_number} onChange={(e) => setForm({ ...form, account_number: e.target.value.replace(/\D/g, "") })} className={input} inputMode="numeric" />
          <input placeholder="IFSC Code (optional)" value={form.ifsc_code} onChange={(e) => setForm({ ...form, ifsc_code: e.target.value.toUpperCase() })} className={input} />
          <input placeholder="UPI ID (optional)" value={form.upi_id} onChange={(e) => setForm({ ...form, upi_id: e.target.value })} className={input} />
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={save} className="flex-1 py-2.5 rounded-md font-semibold text-white bg-meesho-pink hover:bg-meesho-pink-bright">
              Save
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="flex-1 py-2.5 rounded-md font-semibold text-gray-600 bg-gray-100">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
