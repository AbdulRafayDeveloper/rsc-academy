import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.fullName}: online learning for primary-age children`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#FFF8EF", position: "relative", fontFamily: "sans-serif" }}>
        <div style={{ position: "absolute", right: -120, top: -140, width: 620, height: 620, borderRadius: 9999, background: "#FF7A59", display: "flex" }} />
        <div style={{ position: "absolute", right: 210, bottom: -90, width: 260, height: 260, borderRadius: 9999, background: "#FFC83D", display: "flex" }} />
        <div style={{ display: "flex", flexDirection: "column", padding: "72px 80px", justifyContent: "space-between", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <svg width="64" height="64" viewBox="0 0 40 40">
              <circle cx="27" cy="13" r="7" fill="#FFC83D" />
              <path d="M5 33c6-1 9-5 12-10s6-9 13-9" fill="none" stroke="#3D3BBE" strokeWidth="4.5" strokeLinecap="round" />
              <path d="M5 33h30" stroke="#FF7A59" strokeWidth="4.5" strokeLinecap="round" />
            </svg>
            <span style={{ fontSize: 36, fontWeight: 800, color: "#16163F" }}>{siteConfig.fullName}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 88, fontWeight: 800, color: "#16163F", lineHeight: 1 }}>Maths that</span>
            <span style={{ fontSize: 110, fontWeight: 800, color: "#3D3BBE", lineHeight: 1.05 }}>clicks, at home.</span>
            <span style={{ fontSize: 34, color: "#5B5F7A", marginTop: 24 }}>Build core skills, grow in confidence and prepare for secondary school.</span>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
