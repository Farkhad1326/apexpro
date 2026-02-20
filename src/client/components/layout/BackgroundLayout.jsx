import React from "react";

const BackgroundLayout = ({ children }) => {
  return (
    <div className="relative min-h-screen bg-background text-foreground antialiased">
      {/* NIKE / GYMSHARK HYBRID BACKGROUND (LIGHT + DARK) */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {/* ---------- LIGHT MODE ---------- */}
        <div className="absolute inset-0 dark:hidden">
          {/* Base clean gradient */}
          <div
            className="absolute inset-0"
            style={{
              background: `
                radial-gradient(1200px 700px at 20% -10%, rgba(202,255,0,0.12), transparent 60%),
                radial-gradient(900px 600px at 85% 0%, rgba(99,102,241,0.10), transparent 60%),
                radial-gradient(900px 600px at 50% 110%, rgba(168,85,247,0.08), transparent 62%),
                linear-gradient(180deg, rgba(250,250,250,1) 0%, rgba(244,244,245,1) 55%, rgba(241,245,249,1) 100%)
              `,
            }}
          />

          {/* Soft moving glows */}
          <div className="bg-anim absolute -top-40 -left-40 h-[720px] w-[720px] rounded-full blur-[90px] bg-[rgba(202,255,0,0.12)]" />
          <div className="bg-anim absolute top-24 -right-44 h-[760px] w-[760px] rounded-full blur-[110px] bg-[rgba(99,102,241,0.10)] [animation-delay:6s]" />
          <div className="bg-anim absolute -bottom-52 left-1/3 h-[780px] w-[780px] rounded-full blur-[120px] bg-[rgba(168,85,247,0.08)] [animation-delay:12s]" />

          {/* Diagonal performance lines (very subtle) */}
          <div
            className="absolute inset-0 opacity-[0.045]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(135deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 1px, transparent 1px, transparent 16px)",
              maskImage:
                "radial-gradient(ellipse 120% 80% at 50% 15%, black 0%, transparent 68%)",
            }}
          />

          {/* Micro grid (subtle) */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `
                linear-gradient(rgba(0,0,0,0.20) 0.5px, transparent 0.5px),
                linear-gradient(90deg, rgba(0,0,0,0.20) 0.5px, transparent 0.5px)
              `,
              backgroundSize: "72px 72px",
              maskImage:
                "radial-gradient(ellipse 90% 70% at 50% 30%, black 0%, transparent 70%)",
            }}
          />

          {/* Fine noise (texture) */}
          <div
            className="absolute inset-0 opacity-[0.06] mix-blend-multiply"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 420 420' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.35'/%3E%3C/svg%3E")`,
            }}
          />

          {/* Vignette to keep content readable */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.04)_70%,rgba(0,0,0,0.08)_100%)]" />
        </div>

        {/* ---------- DARK MODE ---------- */}
        <div className="absolute inset-0 hidden dark:block">
          {/* Base cinematic black + depth */}
          <div
            className="absolute inset-0"
            style={{
              background: `
                radial-gradient(1200px 800px at 15% -10%, rgba(202,255,0,0.16), transparent 62%),
                radial-gradient(1000px 700px at 90% 5%, rgba(99,102,241,0.16), transparent 60%),
                radial-gradient(900px 700px at 45% 110%, rgba(168,85,247,0.12), transparent 62%),
                radial-gradient(1400px 900px at 50% 50%, rgba(255,255,255,0.04), transparent 65%),
                linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(5,5,8,1) 55%, rgba(0,0,0,1) 100%)
              `,
            }}
          />

          {/* Glows (screen blend for that premium “energy” look) */}
          <div className="bg-anim absolute -top-52 -left-52 h-[860px] w-[860px] rounded-full blur-[120px] bg-[rgba(202,255,0,0.18)] mix-blend-screen" />
          <div className="bg-anim absolute top-12 -right-64 h-[900px] w-[900px] rounded-full blur-[130px] bg-[rgba(99,102,241,0.18)] mix-blend-screen [animation-delay:7s]" />
          <div className="bg-anim absolute -bottom-72 left-1/4 h-[980px] w-[980px] rounded-full blur-[140px] bg-[rgba(168,85,247,0.14)] mix-blend-screen [animation-delay:14s]" />

          {/* Diagonal performance lines (dark mode) */}
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(135deg, rgba(255,255,255,0.10) 0px, rgba(255,255,255,0.10) 1px, transparent 1px, transparent 18px)",
              maskImage:
                "radial-gradient(ellipse 120% 90% at 50% 10%, black 0%, transparent 70%)",
            }}
          />

          {/* Micro grid */}
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage: `
                linear-gradient(rgba(255,255,255,0.10) 0.5px, transparent 0.5px),
                linear-gradient(90deg, rgba(255,255,255,0.10) 0.5px, transparent 0.5px)
              `,
              backgroundSize: "84px 84px",
              maskImage:
                "radial-gradient(ellipse 90% 70% at 50% 35%, black 0%, transparent 72%)",
            }}
          />

          {/* Film grain */}
          <div
            className="absolute inset-0 opacity-[0.10] mix-blend-soft-light"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 420 420' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.35' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='0.45'/%3E%3C/svg%3E")`,
            }}
          />

          {/* Stronger vignette */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.55)_72%,rgba(0,0,0,0.80)_100%)]" />
        </div>

        {/* Motion (keeps it premium, not distracting) */}
        <style>{`
          @keyframes apexFloat {
            0%, 100% { transform: translate3d(0,0,0) scale(1); opacity: 1; }
            25% { transform: translate3d(-48px,-56px,0) scale(1.06); opacity: .90; }
            50% { transform: translate3d(52px,-84px,0) scale(.96); opacity: .95; }
            75% { transform: translate3d(-36px,-44px,0) scale(1.03); opacity: .92; }
          }
          .bg-anim { animation: apexFloat 34s cubic-bezier(.4,0,.2,1) infinite; }
          @media (prefers-reduced-motion: reduce) {
            .bg-anim { animation: none !important; }
          }
        `}</style>
      </div>

      {/* Content */}
      <div className="relative z-10 isolate">{children}</div>
    </div>
  );
};

export default BackgroundLayout;
