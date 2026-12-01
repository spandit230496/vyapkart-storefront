"use client";

import { useState } from "react";
import InfoPage from "@/components/InfoPage";

export default function SettingsPage() {
  const [notify, setNotify] = useState(true);
  const [offers, setOffers] = useState(true);
  const [dark, setDark] = useState(false);

  const row = "flex items-center justify-between py-3 border-b border-gray-50 last:border-0";
  return (
    <InfoPage title="Settings" icon="⚙️">
      <div>
        <div className={row}>
          <span className="font-semibold text-gray-800">Push Notifications</span>
          <input type="checkbox" checked={notify} onChange={() => setNotify(!notify)} className="w-5 h-5 accent-meesho-pink" />
        </div>
        <div className={row}>
          <span className="font-semibold text-gray-800">Offer &amp; Promotions</span>
          <input type="checkbox" checked={offers} onChange={() => setOffers(!offers)} className="w-5 h-5 accent-meesho-pink" />
        </div>
        <div className={row}>
          <span className="font-semibold text-gray-800">Dark Mode</span>
          <input type="checkbox" checked={dark} onChange={() => setDark(!dark)} className="w-5 h-5 accent-meesho-pink" />
        </div>
        <p className="text-xs text-gray-400 mt-3">Notifications &amp; appearance preferences are saved on this device.</p>
      </div>
    </InfoPage>
  );
}
