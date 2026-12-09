import { product } from "../config/product";

// Argent mark: two rising bars and an open peak, traced from the brand artwork.
export const brand = { navy: "#000633", blue: "#0a6cf0", sky: "#8ab4ff" } as const;

/** The mark alone. On light backgrounds the peak is navy; on dark it is white. */
export function Mark({ size = 32, onDark = false }: { size?: number; onDark?: boolean }) {
  return (
    <svg width={size * 1.714} height={size} viewBox="0 0 732 427" aria-hidden="true" focusable="false">
      <path d="M148 159h88L98 424H0z" fill={brand.sky} />
      <path d="M324 65h96L233 424H131z" fill={brand.blue} />
      <path d="M502 0 731 425H273zM502 145 391 351h220z" fillRule="evenodd" fill={onDark ? "#ffffff" : brand.navy} />
    </svg>
  );
}

/** Mark + wordmark. */
export function Logo({ onDark = false, size = 28 }: { onDark?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark size={size * 0.8} onDark={onDark} />
      <span className="font-display font-semibold tracking-tight" style={{ fontSize: size * 0.78, color: onDark ? "#ffffff" : brand.navy }}>
        {product.name}
      </span>
    </span>
  );
}
