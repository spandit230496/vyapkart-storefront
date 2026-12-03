"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { submitVendorApplication } from "@/lib/api";
import { useStorefrontBrand } from "@/lib/storefront-brand";

const BUSINESS_TYPES = ["Sole Proprietor", "Partnership", "Private Limited", "Limited Liability Partnership", "Public Limited", "Other"];

const DOC_TYPES = ["GST Certificate", "PAN Card", "Bank Proof", "Address Proof", "Other"];

const input =
  "w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-meesho-pink bg-white";
const label = "block text-xs font-semibold text-gray-700 mb-1";
const sectionTitle = "text-sm font-bold text-gray-900 mb-3 flex items-center gap-2";

export default function BecomeSellerPage() {
  const router = useRouter();
  const { config } = useStorefrontBrand();
  const brandName = config.brand_name || "Vyapkart";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ application: string; status: string } | null>(null);

  // Business
  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0]);
  const [gst, setGst] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [description, setDescription] = useState("");

  // Bank (primary)
  const [bankHolder, setBankHolder] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccountNo, setBankAccountNo] = useState("");
  const [ifsc, setIfsc] = useState("");

  // Supporting doc (optional, single for simplicity)
  const [docType, setDocType] = useState(DOC_TYPES[0]);
  const [docName, setDocName] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!businessName.trim() || !ownerName.trim() || !email.trim() || !phone.trim()) {
      setError("Please fill all required business fields.");
      return;
    }
    if (!businessAddress.trim() || !city.trim() || !state.trim() || !pincode.trim()) {
      setError("Please fill the complete business address.");
      return;
    }
    if (!bankHolder.trim() || !bankName.trim() || !bankAccountNo.trim() || !ifsc.trim()) {
      setError("Please fill the primary bank account details.");
      return;
    }
    setBusy(true);
    try {
      const payload = {
        business_name: businessName.trim(),
        owner_name: ownerName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        business_type: businessType,
        gst_number: gst.trim() || undefined,
        business_address: businessAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        business_description: description.trim() || undefined,
        bank_accounts: [
          {
            account_holder_name: bankHolder.trim(),
            bank_name: bankName.trim(),
            bank_account_no: bankAccountNo.trim(),
            ifsc_code: ifsc.trim(),
            is_primary: 1,
          },
        ],
        supporting_documents: docName.trim()
          ? [{ document_type: docType, document_name: docName.trim(), attachment: null }]
          : [],
      };
      const res = await submitVendorApplication(payload);
      setDone({ application: res.application, status: res.status });
    } catch (err: any) {
      setError(err.message || "Could not submit application. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-green-100 flex items-center justify-center text-4xl mb-5">✅</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Application Submitted!</h1>
        <p className="text-sm text-gray-600 mb-2">
          Reference: <span className="font-semibold">{done.application}</span> · Status:{" "}
          <span className="font-semibold text-meesho-green">{done.status}</span>
        </p>
        <p className="text-sm text-gray-500 mb-8">
          Our team will review your application. Once approved, you&apos;ll get access to the Vendor Portal to list products and manage orders.
        </p>
        <div className="flex gap-3 justify-center">
          <Link href="/" className="px-6 py-2.5 rounded-md bg-meesho-pink text-white text-sm font-semibold hover:bg-meesho-pink-bright">
            Continue Shopping
          </Link>
          <button onClick={() => router.refresh()} className="px-6 py-2.5 rounded-md border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            Submit Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Hero */}
      <div className="rounded-xl bg-gradient-to-r from-meesho-pink to-meesho-pink-bright text-white p-6 mb-6">
        <h1 className="text-2xl font-extrabold mb-1">Become a Seller on {brandName}</h1>
        <p className="text-sm opacity-90">Reach lakhs of customers. Low commission. Easy payouts.</p>
      </div>

      <form onSubmit={submit} className="space-y-5" action="javascript:void(0)">
        {/* Business details */}
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <h2 className={sectionTitle}>🏪 Business Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>Business Name *</label>
              <input className={input} value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. Aarav Fashion House" />
            </div>
            <div>
              <label className={label}>Owner Name *</label>
              <input className={input} value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Full name" />
            </div>
            <div>
              <label className={label}>Email *</label>
              <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@example.com" />
            </div>
            <div>
              <label className={label}>Phone *</label>
              <input className={input} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile" inputMode="numeric" maxLength={10} />
            </div>
            <div>
              <label className={label}>Business Type *</label>
              <select className={input} value={businessType} onChange={(e) => setBusinessType(e.target.value)}>
                {BUSINESS_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>GST Number (optional)</label>
              <input className={input} value={gst} onChange={(e) => setGst(e.target.value)} placeholder="e.g. 24AAACX1234F1Z5" />
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <h2 className={sectionTitle}>📍 Business Address</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={label}>Address (House No, Street) *</label>
              <input className={input} value={businessAddress} onChange={(e) => setBusinessAddress(e.target.value)} placeholder="Street address" />
            </div>
            <div>
              <label className={label}>City *</label>
              <input className={input} value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
            </div>
            <div>
              <label className={label}>State *</label>
              <input className={input} value={state} onChange={(e) => setState(e.target.value)} placeholder="State" />
            </div>
            <div>
              <label className={label}>Pincode *</label>
              <input className={input} value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="6-digit" inputMode="numeric" maxLength={6} />
            </div>
            <div>
              <label className={label}>Business Description (optional)</label>
              <input className={input} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What do you sell?" />
            </div>
          </div>
        </div>

        {/* Bank account */}
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <h2 className={sectionTitle}>🏦 Primary Bank Account (for payouts)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>Account Holder Name *</label>
              <input className={input} value={bankHolder} onChange={(e) => setBankHolder(e.target.value)} placeholder="As per bank records" />
            </div>
            <div>
              <label className={label}>Bank Name *</label>
              <input className={input} value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="e.g. HDFC Bank" />
            </div>
            <div>
              <label className={label}>Account Number *</label>
              <input className={input} value={bankAccountNo} onChange={(e) => setBankAccountNo(e.target.value)} placeholder="Account number" />
            </div>
            <div>
              <label className={label}>IFSC Code *</label>
              <input className={input} value={ifsc} onChange={(e) => setIfsc(e.target.value)} placeholder="e.g. HDFC0001234" />
            </div>
          </div>
        </div>

        {/* Supporting doc (optional) */}
        <div className="bg-white border border-gray-100 rounded-xl p-5">
          <h2 className={sectionTitle}>📎 Supporting Document (optional)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={label}>Document Type</label>
              <select className={input} value={docType} onChange={(e) => setDocType(e.target.value)}>
                {DOC_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>Document Name</label>
              <input className={input} value={docName} onChange={(e) => setDocName(e.target.value)} placeholder="e.g. GSTIN-24AAACX1234F1Z5" />
            </div>
          </div>
        </div>

        {error && <div className="text-xs text-meesho-red bg-meesho-pink-light p-3 rounded">{error}</div>}

        <button
          type="button"
          onClick={() => submit(new Event("submit") as unknown as React.FormEvent)}
          disabled={busy}
          className="w-full py-3 rounded-md font-bold text-white bg-meesho-pink hover:bg-meesho-pink-bright disabled:opacity-60"
        >
          {busy ? "Submitting…" : "Submit Application"}
        </button>
        <p className="text-[11px] text-gray-400 text-center">
          Your application is reviewed by our team. Approval grants Vendor Portal access — never granted automatically.
        </p>
      </form>
    </div>
  );
}
