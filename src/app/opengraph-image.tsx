import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "SCRIMFORGE — Free Fire Scrim & Free Fire Tournaments Platform";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#07080d",
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(0,255,136,0.18), transparent 45%), radial-gradient(circle at 85% 80%, rgba(0,180,255,0.18), transparent 45%)",
          padding: "64px",
          color: "#f4f7fb",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              border: "2px solid #00ff88",
              backgroundColor: "rgba(0,255,136,0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#00ff88",
              fontSize: "24px",
              fontWeight: 800,
            }}
          >
            SF
          </div>
          <span style={{ fontSize: "28px", fontWeight: 800, letterSpacing: "2px" }}>
            SCRIM<span style={{ color: "#00ff88" }}>FORGE</span>
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              borderRadius: "999px",
              border: "1px solid rgba(0,255,136,0.4)",
              backgroundColor: "rgba(0,255,136,0.12)",
              color: "#00ff88",
              padding: "8px 18px",
              fontSize: "18px",
              fontWeight: 700,
            }}
          >
            FREE FIRE SCRIMS &amp; TOURNAMENTS
          </div>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-1px",
            }}
          >
            DOMINATE THE BATTLEFIELD
          </div>
          <div style={{ fontSize: "26px", color: "#98a2b3", maxWidth: "900px" }}>
            Join verified Free Fire scrims, register your 4-player squad, and climb official Free Fire tournament point tables.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "28px",
            fontSize: "20px",
            color: "#38bdf8",
            fontWeight: 600,
          }}
        >
          <span>4-Player Squads</span>
          <span>•</span>
          <span>Private Custom Rooms</span>
          <span>•</span>
          <span>Standard &amp; Custom Scoring</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
