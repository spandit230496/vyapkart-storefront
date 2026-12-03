"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCustomerProfile, updateCustomerProfile, resolveFileUrl, fetchCsrfToken, type Address } from "@/lib/api";

export default function ProfilePage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [image, setImage] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    getCustomerProfile()
      .then((r) => {
        if (!r.profile) return;
        setLoggedIn(true);
        setFullName(r.profile.customer_name || "");
        setEmail(r.profile.email || "");
        setPhone(r.profile.phone || "");
        setImage(r.profile.profile_image || "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const onImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Validate type/size client-side before upload.
    if (!/^image\//.test(file.type)) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Image must be under 2 MB.");
      return;
    }
    setError(null);
    setMsg("Uploading photo…");
    try {
      // Upload via the storage-agnostic upload_customer_image API, which routes
      // through the configured backend (Cloudinary → vyapkart/customer_image)
      // and attaches the File record so Frappe's cleanup never deletes it.
      // Send the file as a base64 data-URL (reliable for Frappe whitelisted APIs).
      const filedata = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Could not read file"));
        reader.readAsDataURL(file);
      });
      const res = await fetch("/api/method/vyapcart.api.upload_customer_image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Frappe requires a valid CSRF token on POST when the session has one;
          // without this the upload fails with CSRFTokenError -> HTTP 400.
          "X-Frappe-CSRF-Token": (await fetchCsrfToken()) || "",
        },
        body: JSON.stringify({ filedata }),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || data.exception || data.exc_type) {
        throw new Error(data.exception || data._server_messages || "Upload failed");
      }
      // Returns { message: { profile_image } }.
      const fileUrl = data.message?.profile_image;
      if (!fileUrl) throw new Error("No file URL returned");
      setImage(fileUrl);
      setMsg("Photo uploaded. Save to apply.");
    } catch (e: any) {
      setError(e.message || "Upload failed");
      setMsg(null);
    }
  };

  const save = async () => {
    setError(null);
    setMsg(null);
    if (!fullName.trim()) {
      setError("Name is required.");
      return;
    }
    setSaving(true);
    try {
      const res = await updateCustomerProfile({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        profile_image: image,
      });
      setMsg("Profile updated.");
      router.refresh();
    } catch (e: any) {
      setError(e.message || "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  const input =
    "w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-meesho-pink";

  if (loading) {
    return <div className="max-w-md mx-auto px-4 py-20 text-center text-gray-400">Loading…</div>;
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🔒</div>
        <p className="text-gray-500 mb-4">Please log in to edit your profile.</p>
        <Link href="/account" className="text-meesho-pink font-semibold">Log in</Link>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <nav className="text-xs text-gray-400 mb-3">
        <Link href="/account" className="hover:text-meesho-pink">Account</Link>
        <span className="mx-1">/</span>
        <span className="text-gray-600">Edit Profile</span>
      </nav>

      <h1 className="text-lg font-bold text-gray-900 mb-4">Edit Profile</h1>

      {/* Photo */}
      <div className="flex items-center gap-4 mb-5">
        <div className="relative">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resolveFileUrl(image)} alt="Profile" className="w-20 h-20 rounded-full object-cover" />
          ) : (
            <div className="w-20 h-20 rounded-full bg-meesho-pink-light flex items-center justify-center text-3xl font-bold text-meesho-pink">
              {(fullName || "U").slice(0, 1).toUpperCase()}
            </div>
          )}
          <label className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-gray-100 border border-gray-300 flex items-center justify-center text-[13px] cursor-pointer">
            📷
            <input type="file" accept="image/*" className="hidden" onChange={onImageChange} />
          </label>
        </div>
        <div className="text-xs text-gray-500">
          <div className="font-semibold text-gray-700 mb-0.5">Profile photo</div>
          <div>JPG/PNG, max 2 MB. Tap the camera to change.</div>
        </div>
      </div>

      {/* Fields */}
      <div className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-gray-600 block mb-1">Full Name</label>
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={input} />
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-600 block mb-1">Email</label>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-600 block mb-1">Mobile</label>
          <div className="flex items-center border border-gray-300 rounded-md overflow-hidden focus-within:border-meesho-pink">
            <span className="pl-3 pr-2 text-sm text-gray-500 border-r border-gray-200">+91</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              className="flex-1 px-3 py-2 text-sm focus:outline-none"
              inputMode="numeric"
              maxLength={10}
            />
          </div>
        </div>
      </div>

      {msg && <div className="text-xs text-meesho-green bg-green-50 p-2 rounded mt-4">{msg}</div>}
      {error && <div className="text-xs text-meesho-red bg-meesho-pink-light p-2 rounded mt-4">{error}</div>}

      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="w-full py-2.5 rounded-md font-semibold text-white bg-meesho-pink hover:bg-meesho-pink-bright disabled:opacity-60 mt-5"
      >
        {saving ? "Saving…" : "Save Changes"}
      </button>
    </div>
  );
}
