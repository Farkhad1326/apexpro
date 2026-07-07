import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

const CTA = () => {
  const { t } = useTranslation();

  return (
    <section className="py-20 relative overflow-hidden">
      <div className="container">
        {/* Neon Gradient Qutusu - Light: Emerald, Dark: Accent */}
        <div className="relative bg-emerald-600 dark:bg-accent rounded-[3rem] p-10 md:p-20 overflow-hidden group/box transition-colors duration-500">
          {/* Arxa fon dekoru */}
          <div className="absolute top-0 right-0 p-40 bg-white/20 blur-[100px] rounded-full group-hover/box:bg-white/30 transition-colors duration-700" />

          <div className="relative z-10 flex flex-col items-center text-center space-y-8">
            <div className="inline-flex items-center gap-2 bg-black text-emerald-400 dark:text-accent px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-colors">
              <Sparkles size={14} /> {t("cta.badge")}
            </div>

            <h2 className="text-4xl md:text-7xl font-black text-black uppercase italic tracking-tighter leading-none">
              {t("cta.title_line1")}
              <br />
              {t("cta.title_line2_before")}{" "}
              <span className="text-outline-black">{t("cta.title_line2_emphasis")}</span>
            </h2>

            <p className="text-black/70 max-w-xl font-bold text-lg">
              {t("cta.description")}
            </p>

            <div className="flex flex-col sm:flex-row gap-4 w-full justify-center pt-4">
              {/* ✅ SHINE SWIPE EFFEKTLI DÜYMƏ */}
              <Link
                to="/builder"
                className="group relative overflow-hidden bg-black text-white px-10 py-5 rounded-2xl font-black uppercase tracking-widest hover:scale-[1.03] transition-all flex items-center justify-center gap-2"
              >
                {/* Shine Element */}
                <div className="absolute top-0 -left-[100%] w-[120%] h-full bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-25deg] group-hover:left-[100%] transition-all duration-1000 ease-in-out" />
                
                <span className="relative z-10 flex items-center gap-2">
                  {t("cta.primary_button")} <ArrowRight size={20} />
                </span>
              </Link>

              <Link
                to="/blog"
                className="bg-transparent border-2 border-black/20 text-black px-10 py-5 rounded-2xl font-black uppercase tracking-widest hover:bg-black/5 transition-colors"
              >
                {t("cta.secondary_button")}
              </Link>
            </div>
          </div>

          {/* Böyük şəffaf yazı fonu */}
          <div className="absolute -bottom-10 -left-10 text-[12rem] font-black text-black/5 uppercase italic select-none pointer-events-none">
            {t("cta.background_text")}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTA;