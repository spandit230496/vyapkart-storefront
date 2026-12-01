"use client";

import InfoPage from "@/components/InfoPage";

export default function ReferPage() {
  return (
    <InfoPage title="Refer & Earn" icon="🎁">
      <div className="text-center py-4">
        <div className="text-3xl mb-2">🎉</div>
        <p className="font-semibold text-gray-800 mb-1">Refer friends, earn rewards</p>
        <p className="text-xs text-gray-500 mb-4">Share your referral link. When a friend places their first order, you both get a reward.</p>
        <div className="bg-gray-50 rounded-md p-3 text-xs text-gray-600 font-mono break-all mb-3">
          https://75.119.146.124:3000/?ref=user9937386803
        </div>
        <button
          type="button"
          onClick={() => navigator.clipboard?.writeText("https://75.119.146.124:3000/?ref=user9937386803")}
          className="w-full py-2.5 rounded-md font-semibold text-white bg-meesho-pink hover:bg-meesho-pink-bright"
        >
          Copy referral link
        </button>
        <p className="text-[11px] text-gray-400 mt-3">Rewards are credited to your wallet after the friend&apos;s first delivered order.</p>
      </div>
    </InfoPage>
  );
}
