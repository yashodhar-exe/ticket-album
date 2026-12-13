export function StubOutlineIcon({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 44"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 6C4 4.9 4.9 4 6 4H58C59.1 4 60 4.9 60 6V16C57.2 16 55 18.2 55 21C55 23.8 57.2 26 60 26V38C60 39.1 59.1 40 58 40H6C4.9 40 4 39.1 4 38V26C6.8 26 9 23.8 9 21C9 18.2 6.8 16 4 16V6Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <line
        x1="44"
        y1="8"
        x2="44"
        y2="36"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      <path
        d="M17 22H31M24 15V29"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
