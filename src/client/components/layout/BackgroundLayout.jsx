import React from "react";

const BackgroundLayout = ({ children }) => {
  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-x-hidden antialiased">
      {/* PREMIUM BACKGROUND SYSTEM - Enterprise Grade */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">

        {/* ===================== LIGHT MODE - SOPHISTICATED GLASSMORPHISM ===================== */}
        <div className="absolute inset-0 block dark:hidden">

          {/* Multi-layer gradient foundation */}
          <div
            className="absolute inset-0"
            style={{
              background: `
                radial-gradient(ellipse 180% 140% at 25% 0%,
                  rgba(249, 250, 251, 1) 0%,
                  rgba(243, 244, 246, 0.95) 35%,
                  transparent 70%
                ),
                radial-gradient(ellipse 160% 120% at 75% 0%,
                  rgba(238, 242, 255, 1) 0%,
                  rgba(224, 231, 255, 0.90) 40%,
                  transparent 70%
                ),
                radial-gradient(ellipse 150% 100% at 50% 100%,
                  rgba(245, 243, 255, 1) 0%,
                  rgba(237, 233, 254, 0.85) 45%,
                  transparent 75%
                ),
                linear-gradient(180deg,
                  rgba(249, 250, 251, 1) 0%,
                  rgba(243, 244, 246, 1) 100%
                )
              `,
            }}
          />

          {/* Layered glassmorphic elements */}
          <div
            className="bg-anim absolute top-0 right-0 w-[800px] h-[800px]"
            style={{
              background: `
                radial-gradient(ellipse 100% 100% at 70% 30%,
                  rgba(139, 92, 246, 0.08) 0%,
                  rgba(167, 139, 250, 0.04) 40%,
                  transparent 70%
                )
              `,
              filter: "blur(60px)",
              transform: "translate(20%, -20%)",
              animation: "morphFloat 25s ease-in-out infinite",
            }}
          />

          <div
            className="bg-anim absolute bottom-0 left-0 w-[700px] h-[700px]"
            style={{
              background: `
                radial-gradient(ellipse 100% 100% at 30% 70%,
                  rgba(59, 130, 246, 0.07) 0%,
                  rgba(96, 165, 250, 0.03) 45%,
                  transparent 70%
                )
              `,
              filter: "blur(70px)",
              transform: "translate(-20%, 20%)",
              animation: "morphFloat 30s ease-in-out infinite 5s",
            }}
          />

          <div
            className="bg-anim absolute top-1/2 left-1/2 w-[600px] h-[600px]"
            style={{
              background: `
                radial-gradient(circle,
                  rgba(168, 85, 247, 0.06) 0%,
                  rgba(192, 132, 252, 0.03) 50%,
                  transparent 70%
                )
              `,
              filter: "blur(80px)",
              transform: "translate(-50%, -50%)",
              animation: "morphFloat 35s ease-in-out infinite 10s",
            }}
          />

          {/* Sophisticated mesh grid */}
          <div
            className="absolute inset-0 opacity-[0.015]"
            style={{
              backgroundImage: `
                linear-gradient(rgba(99, 102, 241, 0.4) 0.5px, transparent 0.5px),
                linear-gradient(90deg, rgba(99, 102, 241, 0.4) 0.5px, transparent 0.5px)
              `,
              backgroundSize: "64px 64px",
              maskImage:
                "radial-gradient(ellipse 100% 100% at 50% 50%, black 0%, transparent 90%)",
            }}
          />

          {/* Micro-interaction patterns */}
          <div
            className="absolute inset-0 opacity-[0.012]"
            style={{
              backgroundImage: `
                repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(139, 92, 246, 0.08) 2px, rgba(139, 92, 246, 0.08) 3px),
                repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(59, 130, 246, 0.06) 2px, rgba(59, 130, 246, 0.06) 3px)
              `,
              backgroundSize: "128px 128px",
            }}
          />

          {/* Atmospheric noise for texture */}
          <div
            className="absolute inset-0 opacity-[0.015] mix-blend-overlay"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 300 300' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.2' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.5'/%3E%3C/svg%3E")`,
            }}
          />

          {/* Depth layers */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] via-transparent to-purple-50/[0.02]" />
          <div className="absolute inset-0 bg-gradient-to-tr from-blue-50/[0.015] via-transparent to-indigo-50/[0.02]" />

          {/* Edge refinement */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.05)_0%,transparent_50%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(249,250,251,0.03)_0%,transparent_50%)]" />
        </div>

        {/* ===================== DARK MODE - CINEMATIC DEPTH ===================== */}
        <div className="absolute inset-0 hidden dark:block">

          {/* Foundation - True black with gradient depth */}
          <div
            className="absolute inset-0"
            style={{
              background: `
                radial-gradient(ellipse 200% 150% at 20% 0%,
                  rgba(15, 5, 25, 1) 0%,
                  rgba(8, 3, 15, 1) 30%,
                  rgba(0, 0, 0, 1) 60%
                ),
                radial-gradient(ellipse 180% 130% at 80% 0%,
                  rgba(5, 10, 30, 1) 0%,
                  rgba(3, 5, 18, 1) 35%,
                  rgba(0, 0, 0, 1) 65%
                ),
                radial-gradient(ellipse 170% 110% at 50% 100%,
                  rgba(10, 5, 20, 1) 0%,
                  rgba(5, 3, 12, 1) 40%,
                  rgba(0, 0, 0, 1) 70%
                ),
                #000000
              `,
            }}
          />

          {/* Luminous gradient atmospheres */}
          <div
            className="bg-anim absolute -top-48 -left-48 w-[900px] h-[900px]"
            style={{
              background: `
                radial-gradient(circle,
                  rgba(124, 58, 237, 0.28) 0%,
                  rgba(109, 40, 217, 0.18) 25%,
                  rgba(88, 28, 135, 0.10) 45%,
                  rgba(67, 20, 100, 0.05) 60%,
                  transparent 75%
                )
              `,
              filter: "blur(100px)",
              animation:
                "luminousFloat 28s cubic-bezier(0.4, 0, 0.2, 1) infinite",
            }}
          />

          <div
            className="bg-anim absolute top-1/4 -right-48 w-[850px] h-[850px]"
            style={{
              background: `
                radial-gradient(circle,
                  rgba(37, 99, 235, 0.26) 0%,
                  rgba(29, 78, 216, 0.16) 28%,
                  rgba(30, 58, 138, 0.09) 48%,
                  rgba(23, 37, 84, 0.04) 63%,
                  transparent 75%
                )
              `,
              filter: "blur(110px)",
              animation:
                "luminousFloat 34s cubic-bezier(0.4, 0, 0.2, 1) infinite 6s",
            }}
          />

          <div
            className="bg-anim absolute bottom-0 left-1/3 w-[800px] h-[800px]"
            style={{
              background: `
                radial-gradient(circle,
                  rgba(5, 150, 105, 0.22) 0%,
                  rgba(4, 120, 87, 0.14) 30%,
                  rgba(6, 78, 59, 0.08) 50%,
                  rgba(6, 95, 70, 0.04) 65%,
                  transparent 75%
                )
              `,
              filter: "blur(105px)",
              animation:
                "luminousFloat 40s cubic-bezier(0.4, 0, 0.2, 1) infinite 12s",
            }}
          />

          {/* ... rest is same ... */}

          {/* Film grain overlay */}
          <div
            className="absolute inset-0 opacity-[0.018] mix-blend-soft-light"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.5' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23grain)' opacity='0.6'/%3E%3C/svg%3E")`,
            }}
          />
        </div>

        {/* High-performance animations */}
        <style>{`
          @keyframes morphFloat {
            0%, 100% {
              transform: translate(var(--tx-start, 0), var(--ty-start, 0)) scale(1) rotate(0deg);
            }
            33% {
              transform: translate(calc(var(--tx-start, 0) - 60px), calc(var(--ty-start, 0) - 80px)) scale(1.08) rotate(2deg);
            }
            66% {
              transform: translate(calc(var(--tx-start, 0) + 50px), calc(var(--ty-start, 0) - 100px)) scale(0.94) rotate(-2deg);
            }
          }

          @keyframes luminousFloat {
            0%, 100% {
              transform: translate(0, 0) scale(1);
              opacity: 1;
            }
            25% {
              transform: translate(-70px, -90px) scale(1.12);
              opacity: 0.85;
            }
            50% {
              transform: translate(60px, -120px) scale(0.92);
              opacity: 0.95;
            }
            75% {
              transform: translate(-50px, -80px) scale(1.05);
              opacity: 0.90;
            }
          }

          /* ✅ FIX: reduced-motion artıq bütün app-i öldürmür, yalnız bg animləri sakitləşdirir */
          @media (prefers-reduced-motion: reduce) {
            .bg-anim {
              animation-duration: 0.01ms !important;
              animation-iteration-count: 1 !important;
            }
          }
        `}</style>
      </div>

      {/* Content layer with isolation */}
      <div className="relative z-10 isolate">{children}</div>
    </div>
  );
};

export default BackgroundLayout;
