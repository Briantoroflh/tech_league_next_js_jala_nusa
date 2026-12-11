interface JalaNusaLogoProps {
  className?: string;
  size?: number;
}

/**
 * Logo resmi JalaNusa:
 * Siluet kapal layar (putih + aksen layar oranye khas JalaNusa)
 * di atas lengkung ombak/jala Nusantara dengan bintang kompas AI.
 */
export function JalaNusaLogo({ className = "", size = 40 }: JalaNusaLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="jn-logo-bg" x1="4" y1="2" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2952be" />
          <stop offset="55%" stopColor="#1c3b8e" />
          <stop offset="100%" stopColor="#0f2156" />
        </linearGradient>
        <linearGradient id="jn-logo-sail" x1="23" y1="11" x2="34" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ff9436" />
          <stop offset="100%" stopColor="#ff6500" />
        </linearGradient>
      </defs>

      {/* Latar emblem */}
      <rect x="1" y="1" width="42" height="42" rx="12" fill="url(#jn-logo-bg)" />
      <rect
        x="1.5"
        y="1.5"
        width="41"
        height="41"
        rx="11.5"
        stroke="white"
        strokeOpacity="0.16"
      />

      {/* Bintang kompas navigasi AI di kiri atas */}
      <path
        d="M12.5 8.5L13.55 11.45L16.5 12.5L13.55 13.55L12.5 16.5L11.45 13.55L8.5 12.5L11.45 11.45L12.5 8.5Z"
        fill="#fde68a"
      />

      {/* Tiang layar */}
      <path d="M22.2 8.8V26.2" stroke="white" strokeWidth="1.9" strokeLinecap="round" />

      {/* Layar utama putih */}
      <path d="M20.6 10.6C16.2 15.2 13.8 19.6 12.4 25.1H20.6V10.6Z" fill="white" />

      {/* Layar depan oranye */}
      <path d="M23.8 13.2L32.4 25.1H23.8V13.2Z" fill="url(#jn-logo-sail)" />

      {/* Lambung kapal */}
      <path
        d="M10.2 27.4H34.2L30.8 31.8C30.3 32.4 29.6 32.8 28.8 32.8H15.6C14.7 32.8 13.9 32.4 13.4 31.7L10.2 27.4Z"
        fill="#eef4ff"
      />

      {/* Dua lengkung ombak / jala */}
      <path
        d="M7.5 34.4C12.2 31.9 16.5 36.2 22 33.8C27.5 31.4 31.8 35.9 36.5 33.4"
        stroke="#93c5fd"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M10.5 37.8C14.5 36 18.2 38.8 22 37.2C25.8 35.6 29.5 38.4 33.5 36.8"
        stroke="#60a5fa"
        strokeOpacity="0.65"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
