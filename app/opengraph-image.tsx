// riasly — branded social/OG preview card (1200x630), rendered on demand at the
// edge for Discord, X/Twitter and Slack link previews. Uses only Satori-safe CSS.
import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "riasly — Your profile, your links, your files.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TAGS = ["Bio Pages", "Live Discord", "Widgets", "File Hosting"];

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#09090D",
          backgroundImage:
            "radial-gradient(circle at 82% 20%, rgba(139,92,246,0.34), transparent 46%), radial-gradient(circle at 18% 88%, rgba(34,211,238,0.18), transparent 42%), radial-gradient(circle at 52% 100%, rgba(217,70,239,0.16), transparent 45%)",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top brand accent bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "6px",
            backgroundImage: "linear-gradient(90deg, #8B5CF6, #D946EF, #22D3EE)",
            display: "flex",
          }}
        />

        {/* Left column — brand + headline + pills */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "660px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "18px",
                backgroundImage:
                  "linear-gradient(135deg, rgba(139,92,246,0.28), rgba(217,70,239,0.18))",
                border: "1px solid rgba(139,92,246,0.5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="38" height="38" viewBox="0 0 24 24">
                <path d="M7 3h10l4 6-9 12L3 9l4-6z" fill="#8B5CF6" />
                <path d="M7 3h10l-2.2 6H9.2L7 3z" fill="#E879F9" />
              </svg>
            </div>
            <div
              style={{
                fontSize: 54,
                fontWeight: 800,
                color: "#FAFAFA",
                letterSpacing: "-0.03em",
              }}
            >
              riasly
            </div>
            <div
              style={{
                marginLeft: "4px",
                padding: "6px 14px",
                borderRadius: "999px",
                backgroundColor: "rgba(139,92,246,0.16)",
                border: "1px solid rgba(139,92,246,0.45)",
                color: "#C4B5FD",
                fontSize: 20,
                fontWeight: 600,
              }}
            >
              FREE
            </div>
          </div>

          <div
            style={{
              marginTop: "36px",
              fontSize: 58,
              fontWeight: 800,
              color: "#FFFFFF",
              lineHeight: 1.08,
              letterSpacing: "-0.035em",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>One link for</span>
            <span style={{ color: "#C084FC" }}>everything you do.</span>
          </div>

          <div
            style={{
              marginTop: "22px",
              fontSize: 25,
              color: "#A1A1AA",
              lineHeight: 1.4,
            }}
          >
            Custom profiles, rich embeds, live Discord presence and private file
            hosting — all behind one clean handle.
          </div>

          <div style={{ display: "flex", gap: "12px", marginTop: "36px", flexWrap: "wrap" }}>
            {TAGS.map((tag) => (
              <div
                key={tag}
                style={{
                  padding: "10px 18px",
                  borderRadius: "999px",
                  backgroundColor: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.14)",
                  color: "#E4E4E7",
                  fontSize: 19,
                  fontWeight: 600,
                }}
              >
                {tag}
              </div>
            ))}
          </div>
        </div>

        {/* Right column — stylized mini profile card preview */}
        <div
          style={{
            width: "330px",
            padding: "28px",
            borderRadius: "28px",
            backgroundColor: "rgba(18,18,24,0.88)",
            border: "1px solid rgba(139,92,246,0.38)",
            boxShadow: "0 24px 80px rgba(0,0,0,0.65)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              width: "88px",
              height: "88px",
              borderRadius: "999px",
              backgroundImage: "linear-gradient(135deg, #8B5CF6, #D946EF, #22D3EE)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            }}
          >
            <div
              style={{
                width: "76px",
                height: "76px",
                borderRadius: "999px",
                backgroundColor: "#14141B",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FAFAFA",
                fontSize: 34,
                fontWeight: 800,
              }}
            >
              R
            </div>
            <div
              style={{
                position: "absolute",
                bottom: "2px",
                right: "2px",
                width: "22px",
                height: "22px",
                borderRadius: "999px",
                backgroundColor: "#22C55E",
                border: "4px solid #121218",
              }}
            />
          </div>

          <div
            style={{
              marginTop: "18px",
              fontSize: 28,
              fontWeight: 700,
              color: "#FAFAFA",
            }}
          >
            @yourname
          </div>
          <div
            style={{
              marginTop: "6px",
              fontSize: 16,
              color: "#9CA3AF",
            }}
          >
            Creator · Gamer · Developer
          </div>

          <div
            style={{
              marginTop: "24px",
              width: "100%",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            {["Discord · Playing Live", "Spotify · Now Playing", "riasly.lol/yourname"].map(
              (row, i) => (
                <div
                  key={row}
                  style={{
                    width: "100%",
                    padding: "12px 16px",
                    borderRadius: "14px",
                    backgroundColor:
                      i === 2 ? "rgba(139,92,246,0.22)" : "rgba(255,255,255,0.05)",
                    border:
                      i === 2
                        ? "1px solid rgba(139,92,246,0.5)"
                        : "1px solid rgba(255,255,255,0.1)",
                    color: i === 2 ? "#DDD6FE" : "#E4E4E7",
                    fontSize: 16,
                    fontWeight: 600,
                    display: "flex",
                    justifyContent: "center",
                  }}
                >
                  {row}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
