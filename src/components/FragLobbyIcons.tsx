/** Crisp hand-crafted SVG mobile-game icons matching the FRAG lobby reference */

export function FriendsBubbleIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <circle cx="11" cy="14" r="4.5" fill="#fb7185" stroke="#091224" strokeWidth="2.2" />
      <path d="M5 27c0-4 2.7-7 6-7s6 3 6 7" fill="#f43f5e" stroke="#091224" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="25" cy="14" r="4.5" fill="#fde047" stroke="#091224" strokeWidth="2.2" />
      <path d="M19 27c0-4 2.7-7 6-7s6 3 6 7" fill="#facc15" stroke="#091224" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="18" cy="12" r="5.2" fill="#4ade80" stroke="#091224" strokeWidth="2.2" />
      <path d="M10.5 28c0-4.8 3.4-8.2 7.5-8.2s7.5 3.4 7.5 8.2" fill="#22c55e" stroke="#091224" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function PodiumIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 34" className={className} aria-hidden="true">
      <rect x="2" y="18" width="11" height="14" rx="1.5" fill="#e2e8f0" stroke="#091224" strokeWidth="2" />
      <rect x="13" y="12" width="14" height="20" rx="1.5" fill="#ffffff" stroke="#091224" strokeWidth="2" />
      <rect x="27" y="21" width="11" height="11" rx="1.5" fill="#cbd5e1" stroke="#091224" strokeWidth="2" />
      <path d="M15 11l2-5 3 3 3-3 2 5z" fill="#facc15" stroke="#091224" strokeWidth="1.6" strokeLinejoin="round" />
      <text x="7.5" y="28" textAnchor="middle" fontSize="9" fontWeight="900" fill="#0369a1">2</text>
      <text x="20" y="26" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0284c7">1</text>
      <text x="32.5" y="30" textAnchor="middle" fontSize="8" fontWeight="900" fill="#0369a1">3</text>
    </svg>
  );
}

export function TargetBadgeIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="14" fill="#ef4444" stroke="#091224" strokeWidth="2.4" />
      <circle cx="18" cy="18" r="9.5" fill="#ffffff" stroke="#091224" strokeWidth="1.6" />
      <circle cx="18" cy="18" r="5" fill="#ef4444" />
      <circle cx="18" cy="18" r="1.8" fill="#ffffff" />
      <path d="M18 1v6M18 29v6M1 18h6M29 18h6" stroke="#38bdf8" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function GoldCoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <circle cx="14" cy="14" r="12" fill="#f59e0b" stroke="#091224" strokeWidth="2.4" />
      <circle cx="14" cy="14" r="8.5" fill="#fde047" stroke="#b45309" strokeWidth="1.4" />
      <text x="14" y="18.2" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#92400e">F</text>
    </svg>
  );
}

export function PurpleGemIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
      <polygon points="7,5 21,5 26,12 14,25 2,12" fill="#a855f7" stroke="#091224" strokeWidth="2.2" strokeLinejoin="round" />
      <polygon points="7,5 14,12 2,12" fill="#e879f9" />
      <polygon points="21,5 26,12 14,12" fill="#c084fc" />
      <polygon points="7,5 21,5 14,12" fill="#f5d0fe" />
      <polygon points="14,12 26,12 14,25" fill="#7e22ce" />
    </svg>
  );
}

export function MedalRibbonIcon({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path d="M12 20L8 33l6-3 4 4" fill="#dc2626" stroke="#091224" strokeWidth="2" strokeLinejoin="round" />
      <path d="M24 20l4 13-6-3-4 4" fill="#b91c1c" stroke="#091224" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="18" cy="14" r="10.5" fill="#facc15" stroke="#091224" strokeWidth="2.4" />
      <circle cx="18" cy="14" r="7" fill="#fde047" stroke="#b45309" strokeWidth="1.5" />
      <polygon points="18,9.5 19.6,12.6 23,13.1 20.5,15.4 21.1,18.8 18,17.2 14.9,18.8 15.5,15.4 13,13.1 16.4,12.6" fill="#f59e0b" />
    </svg>
  );
}

export function ShopChestIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 32" className={className} aria-hidden="true">
      <rect x="3" y="13" width="30" height="16" rx="3" fill="#0284c7" stroke="#091224" strokeWidth="2.4" />
      <path d="M3 14c0-5 4-9 15-9s15 4 15 9H3z" fill="#38bdf8" stroke="#091224" strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="3" y="13" width="30" height="3.5" fill="#facc15" stroke="#091224" strokeWidth="1.6" />
      <rect x="14.5" y="11" width="7" height="8" rx="1.5" fill="#fde047" stroke="#091224" strokeWidth="1.8" />
    </svg>
  );
}

export function LotteryWheelIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <circle cx="18" cy="18" r="14.5" fill="#f8fafc" stroke="#091224" strokeWidth="2.5" />
      <path d="M18 18L18 4A14 14 0 0 1 30.1 11z" fill="#ef4444" />
      <path d="M18 18L30.1 11A14 14 0 0 1 30.1 25z" fill="#facc15" />
      <path d="M18 18L30.1 25A14 14 0 0 1 18 32z" fill="#22c55e" />
      <path d="M18 18L18 32A14 14 0 0 1 5.9 25z" fill="#06b6d4" />
      <path d="M18 18L5.9 25A14 14 0 0 1 5.9 11z" fill="#3b82f6" />
      <path d="M18 18L5.9 11A14 14 0 0 1 18 4z" fill="#a855f7" />
      <circle cx="18" cy="18" r="4.5" fill="#fde047" stroke="#091224" strokeWidth="2" />
    </svg>
  );
}

export function DeckCardsIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 38 32" className={className} aria-hidden="true">
      <rect x="4" y="6" width="13" height="20" rx="2" transform="rotate(-14 10 16)" fill="#ef4444" stroke="#091224" strokeWidth="2.2" />
      <rect x="20" y="6" width="13" height="20" rx="2" transform="rotate(14 26 16)" fill="#a855f7" stroke="#091224" strokeWidth="2.2" />
      <rect x="12" y="4" width="14" height="22" rx="2.5" fill="#38bdf8" stroke="#091224" strokeWidth="2.4" />
      <text x="19" y="19" textAnchor="middle" fontSize="12" fontWeight="900" fill="#ffffff">F</text>
    </svg>
  );
}

export function ClubCrestIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path d="M18 3l13 5v10c0 8-5.5 13-13 15C10.5 31 5 26 5 18V8l13-5z" fill="#facc15" stroke="#091224" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M18 6.5L27.5 10v7.5c0 6-4 10-9.5 11.8-5.5-1.8-9.5-5.8-9.5-11.8V10L18 6.5z" fill="#eab308" />
      <text x="18" y="22.5" textAnchor="middle" fontSize="15" fontWeight="900" fill="#091224">F</text>
    </svg>
  );
}

export function FriendsLaurelIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <path d="M10 27c-4-3-6-9-4-16 2 3 4 4 6 4" fill="none" stroke="#84cc16" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M26 27c4-3 6-9 4-16-2 3-4 4-6 4" fill="none" stroke="#84cc16" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="14" cy="16" r="4" fill="#bef264" stroke="#091224" strokeWidth="2" />
      <circle cx="22" cy="16" r="4" fill="#fde047" stroke="#091224" strokeWidth="2" />
      <path d="M9 26c1.5-3.5 5-5 9-5s7.5 1.5 9 5" fill="#4ade80" stroke="#091224" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function PiggyBankIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 52 46" className={className} aria-hidden="true">
      <path d="M10 24c-3-1-5-3-5-6" fill="none" stroke="#f472b6" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="26" cy="24" rx="16" ry="13" fill="#f472b6" stroke="#091224" strokeWidth="2.8" />
      <ellipse cx="26" cy="22" rx="12" ry="8" fill="#fbcfe8" opacity="0.45" />
      <path d="M16 12l4-6 5 5" fill="#f472b6" stroke="#091224" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="20" y="12" width="11" height="3" rx="1.5" fill="#091224" />
      <ellipse cx="40" cy="24" rx="5.5" ry="4.8" fill="#f9a8d4" stroke="#091224" strokeWidth="2.4" />
      <circle cx="39" cy="23.5" r="1.2" fill="#831843" />
      <circle cx="42" cy="23.5" r="1.2" fill="#831843" />
      <circle cx="32" cy="19" r="2.2" fill="#091224" />
      <circle cx="32.7" cy="18.3" r="0.7" fill="#fff" />
      <rect x="16" y="34" width="6" height="7" rx="2" fill="#ec4899" stroke="#091224" strokeWidth="2.2" />
      <rect x="30" y="34" width="6" height="7" rx="2" fill="#ec4899" stroke="#091224" strokeWidth="2.2" />
      {/* Gem emblem */}
      <polygon points="39,29 46,29 49,33 42.5,41 36,33" fill="#c084fc" stroke="#091224" strokeWidth="2" />
      <polygon points="39,29 46,29 42.5,33" fill="#f5d0fe" />
    </svg>
  );
}

export function GameMode1v1Icon({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 46 42" className={className} aria-hidden="true">
      <circle cx="15" cy="16" r="8" fill="#38bdf8" stroke="#091224" strokeWidth="2.4" />
      <circle cx="31" cy="16" r="8" fill="#f43f5e" stroke="#091224" strokeWidth="2.4" />
      <path d="M18 11l10 10M28 11L18 21" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
      <text x="23" y="33" textAnchor="middle" fontSize="14" fontWeight="900" fontStyle="italic" fill="#ffffff" stroke="#091224" strokeWidth="3" paintOrder="stroke">
        1v1
      </text>
    </svg>
  );
}

export function ArenaChestPurple({ className = 'w-14 h-12' }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 52" className={className} aria-hidden="true">
      <path d="M7 22c0-9 8-15 23-15s23 6 23 15H7z" fill="#7e22ce" stroke="#091224" strokeWidth="3" strokeLinejoin="round" />
      <rect x="7" y="21" width="46" height="25" rx="4" fill="#581c87" stroke="#091224" strokeWidth="3" />
      <path d="M14 21v25M46 21v25" stroke="#d946ef" strokeWidth="4" />
      <path d="M14 8v13M46 8v13" stroke="#e879f9" strokeWidth="4" />
      <rect x="7" y="20" width="46" height="5" fill="#c026d3" stroke="#091224" strokeWidth="2" />
      <rect x="24" y="17" width="12" height="12" rx="2.5" fill="#f0abfc" stroke="#091224" strokeWidth="2.4" />
      <circle cx="30" cy="23" r="2.2" fill="#4a044e" />
    </svg>
  );
}

export function LockedChestSilhouette({ className = 'w-12 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 48" className={className} aria-hidden="true">
      <path d="M6 21c0-8 8-14 22-14s22 6 22 14v20c0 2-2 4-4 4H10c-2 0-4-2-4-4V21z" fill="#07152e" stroke="#0b2859" strokeWidth="2" />
      <rect x="22" y="18" width="12" height="10" rx="2" fill="#0c2044" />
    </svg>
  );
}
