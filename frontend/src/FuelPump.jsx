function FuelPump({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      role="img"
      aria-label="fuel"
    >
      <rect x="8" y="33" width="22" height="4" rx="1" fill="#5e5e5e" />
      <rect
        x="10"
        y="5"
        width="18"
        height="29"
        rx="3"
        fill="#378add"
        stroke="#0c447c"
        strokeWidth="1.5"
      />
      <rect x="13" y="9" width="12" height="9" rx="1.5" fill="#fac775" />
      <rect x="15" y="12" width="8" height="2" rx="1" fill="#854f0b" />
      <rect x="13" y="22" width="12" height="3" rx="1" fill="#e6f1fb" />
      <path
        d="M28 14h4a3 3 0 0 1 3 3v11"
        fill="none"
        stroke="#444444"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect x="32.5" y="27" width="5" height="5" rx="1.5" fill="#444444" />
    </svg>
  )
}

export default FuelPump
