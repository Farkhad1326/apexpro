import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Check, X, Zap, Shield, Crown, ArrowRight } from "lucide-react";
import { Button } from "@/shared/ui/shadcn/button";
import { cx } from "@/client/features/store/lib/helpers";
import { useAuth } from "@/client/features/auth/model/AuthContext";
import useMembership from "@/client/features/membership/hooks/useMembership";

const pricingPlans = [
  {
    id: "free",
    name: "Operative",
    price: "0",
    description: "Baza məşq protokolları və standart tapşırıqlar.",
    icon: Shield,
    features: [
      { name: "Standart Məşq Kitabxanası", active: true },
      { name: "Baza İdman Planları", active: true },
      { name: "Fərdi BMI Analizi", active: false },
      { name: "Taktiki Qidalanma Planı (Diet)", active: false },
      { name: "Performans İzləyicisi (Tracker)", active: false },
    ],
    buttonText: "Current Status",
    popular: false,
  },
  {
    id: "pro",
    name: "Tactical",
    price: "19",
    description: "Orta səviyyəli atletlər üçün qabaqcıl alətlər.",
    icon: Zap,
    features: [
      { name: "Standart Məşq Kitabxanası", active: true },
      { name: "Baza İdman Planları", active: true },
      { name: "Fərdi BMI Analizi", active: true },
      { name: "Taktiki Qidalanma Planı (Diet)", active: true },
      { name: "Performans İzləyicisi (Tracker)", active: false },
    ],
    buttonText: "Upgrade to Tactical",
    popular: false,
  },
  {
    id: "elite",
    name: "Apex Elite",
    price: "49",
    description: "Maksimum nəticə üçün tam limitlərin qaldırılması.",
    icon: Crown,
    features: [
      { name: "Standart Məşq Kitabxanası", active: true },
      { name: "Baza İdman Planları", active: true },
      { name: "Fərdi BMI Analizi", active: true },
      { name: "Taktiki Qidalanma Planı (Diet)", active: true },
      { name: "Performans İzləyicisi (Tracker)", active: true },
      { name: "7/24 Prioritet Dəstək", active: true },
    ],
    buttonText: "Unlock Elite Access",
    popular: true,
  },
];

const MembershipPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { upgrade } = useMembership();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleSubscribe = async (planId) => {
    if (!user) {
      navigate("/auth?mode=signup", { state: { returnTo: "/membership" } });
      return;
    }


    if (planId === "free") return;

    await upgrade("elite_monthly");

    // Burada normalda Checkout / Stripe səhifəsinə yönləndirmə olmalıdır.
    // Şablon olaraq "UpgradeSuccess" və ya Checkout səhifəsinə ata bilərik.
    navigate("/membership/success");
  };

  return (
    <div className="min-h-screen bg-background pt-32 pb-24 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-[500px] bg-accent/5 blur-[150px] rounded-full pointer-events-none" />

      <div className="container px-6 relative z-10">

        {/* Header Section */}
        <div className="text-center max-w-3xl mx-auto mb-20 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <h1 className="text-5xl md:text-7xl font-black italic uppercase tracking-tighter text-foreground mb-6">
            Choose Your <span className="text-accent">Clearance Level</span>
          </h1>
          <p className="text-muted-foreground text-sm md:text-base font-bold tracking-widest uppercase leading-relaxed">
            Sistemə tam giriş əldə et. Hədəflərinə çatmaq üçün düzgün modulu seç və elit atletlərin sırasına qoşul.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {pricingPlans.map((plan, index) => {
            const Icon = plan.icon;
            const isElite = plan.popular;

            return (
              <div
                key={plan.id}
                className={cx(
                  "relative flex flex-col p-8 rounded-[2rem] border backdrop-blur-xl transition-all duration-500 hover:-translate-y-2 animate-in fade-in slide-in-from-bottom-8",
                  isElite
                    ? "bg-card/40 border-accent/50 shadow-[0_0_40px_rgba(202,255,0,0.15)] z-10 md:-mt-8 md:mb-8"
                    : "bg-card/20 border-border/50 hover:border-border"
                )}
                style={{ animationDelay: `${index * 150}ms` }}
              >
                {/* Popular Badge */}
                {isElite && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1 shadow-[0_0_20px_rgba(202,255,0,0.4)]">
                    <Zap size={12} /> Tövsiyə Edilən
                  </div>
                )}

                {/* Card Header */}
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-4">
                    <div className={cx(
                      "p-3 rounded-xl",
                      isElite ? "bg-accent/20 text-accent" : "bg-muted text-muted-foreground"
                    )}>
                      <Icon size={24} />
                    </div>
                    <h3 className="text-2xl font-black uppercase italic tracking-tighter">{plan.name}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground font-medium h-10">
                    {plan.description}
                  </p>
                </div>

                {/* Price */}
                <div className="mb-8 flex items-end gap-1">
                  <span className="text-5xl font-black italic tracking-tighter text-foreground">
                    ${plan.price}
                  </span>
                  <span className="text-muted-foreground font-bold uppercase tracking-widest text-xs mb-2">/aylık</span>
                </div>

                {/* Features List */}
                <div className="flex-1 space-y-4 mb-10">
                  {plan.features.map((feature, i) => (
                    <div key={i} className="flex items-center gap-3">
                      {feature.active ? (
                        <div className="w-5 h-5 rounded-full bg-accent/20 flex items-center justify-center shrink-0">
                          <Check size={12} className="text-accent" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-muted flex items-center justify-center shrink-0">
                          <X size={12} className="text-muted-foreground/50" />
                        </div>
                      )}
                      <span className={cx(
                        "text-sm font-bold",
                        feature.active ? "text-foreground" : "text-muted-foreground/50 line-through"
                      )}>
                        {feature.name}
                      </span>
                    </div>
                  ))}
                </div>

                {/* CTA Button */}
                <Button
                  onClick={() => handleSubscribe(plan.id)}
                  variant={isElite ? "default" : "outline"}
                  disabled={plan.id === "free"}
                  className={cx(
                    "w-full h-14 font-black uppercase tracking-widest text-xs transition-all rounded-xl",
                    isElite
                      ? "bg-accent text-accent-foreground hover:bg-accent/90 shadow-[0_0_20px_rgba(202,255,0,0.2)] hover:scale-[1.02]"
                      : "border-border/50 text-foreground hover:bg-muted disabled:opacity-50"
                  )}
                >
                  {plan.buttonText} {isElite && <ArrowRight size={16} className="ml-2" />}
                </Button>
              </div>
            );
          })}
        </div>

        {/* FAQ Teaser */}
        <div className="mt-20 text-center">
          <p className="text-muted-foreground text-sm font-bold">
            Sistem haqqında suallarınız var? <span className="text-accent cursor-pointer hover:underline">Taktiki Dəstək FAQ</span> bölməsinə baxın.
          </p>
        </div>

      </div>
    </div>
  );
};

export default MembershipPage;