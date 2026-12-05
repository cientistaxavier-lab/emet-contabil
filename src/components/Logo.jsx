import { useId } from 'react';

export function LogoMark({ size = 38 }) {
  const gid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#C99A2E" />
          <stop offset="1" stopColor="#F0CB6A" />
        </linearGradient>
      </defs>
      <rect x="5" y="27" width="9" height="16" rx="2.2" fill="#fff" fillOpacity=".92" />
      <rect x="18" y="19" width="9" height="24" rx="2.2" fill="#fff" />
      <rect x="31" y="9" width="9" height="34" rx="2.2" fill={`url(#${gid})`} />
      <path d="M3 33 C13 17 29 9 45 4" fill="none" stroke={`url(#${gid})`} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="45" cy="4" r="2.2" fill="#F0CB6A" />
    </svg>
  );
}

export default function Logo() {
  return (
    <span className="logo" role="img" aria-label="Emet Desenvolvimento Contábil">
      <LogoMark />
      <span className="lw">
        <b>Emet</b>
        <small>Desenvolvimento Contábil</small>
      </span>
    </span>
  );
}
