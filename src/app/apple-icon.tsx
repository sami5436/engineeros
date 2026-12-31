import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Full bleed: iOS rounds the corners itself.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f8ae4c" }}>
        <svg width="180" height="180" viewBox="0 0 32 32">
          <path d="M9 7h14v4H13.5v3H21v4h-7.5v3H23v4H9z" fill="#1c140b" />
        </svg>
      </div>
    ),
    size,
  );
}
