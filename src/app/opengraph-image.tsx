import { ImageResponse } from "next/og";

export const alt = "EngineerOS: know what to learn every morning.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#0b0c10", color: "#e8eaee" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 44 }}>
          <svg width="80" height="80" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="7" fill="#f8ae4c" />
            <path d="M9 7h14v4H13.5v3H21v4h-7.5v3H23v4H9z" fill="#1c140b" />
          </svg>
          EngineerOS
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", fontSize: 88, lineHeight: 1.05, letterSpacing: -3, maxWidth: 960 }}>Know what to learn every morning.</div>
          <div style={{ display: "flex", fontSize: 32, color: "#969ba6" }}>From C++ and RTOS to robotics and AI, one idea at a time.</div>
        </div>
      </div>
    ),
    size,
  );
}
