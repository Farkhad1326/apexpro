import React from 'react';
import Marquee from "@/shared/ui/magicui/marquee";
import { cn } from "@/shared/lib/utils";

interface LogoData {
  text: string;
  suffix?: string;
  highlight?: boolean;
  gray?: boolean;
}

const logos: LogoData[] = [
  { text: "ROGUE" },
  { text: "GYMSHARK" },
  { text: "NIKE", suffix: "PRO", highlight: true },
  { text: "CROSSFIT" },
  { text: "UNDER", suffix: "ARMOUR", highlight: true },
  { text: "ADIDAS" },
  { text: "REEBOK" },
  { text: "BODYBUILDING", suffix: ".COM", highlight: true },
];

const BrandMarquee: React.FC = () => {
  return (
    <div className="bg-transparent relative z-10">
      <div className="w-full bg-muted/30 border-y border-border/60 py-10 overflow-hidden relative backdrop-blur-sm">
        
        {/* Gradient Masks */}
        <div className="pointer-events-none absolute top-0 left-0 w-24 md:w-32 h-full bg-gradient-to-r from-background to-transparent z-20"></div>
        <div className="pointer-events-none absolute top-0 right-0 w-24 md:w-32 h-full bg-gradient-to-l from-background to-transparent z-20"></div>

        <Marquee pauseOnHover className="[--duration:30s] [--gap:3rem] md:[--gap:4rem]">
          {logos.map((logo, i) => (
            <div 
              key={i} 
              className="flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity duration-300 cursor-pointer px-4"
            >
              <span className="text-xl md:text-2xl font-black text-foreground flex gap-1 tracking-tighter italic">
                {logo.text}
                {logo.suffix && (
                  <span className={cn(
                    "ml-0.5 transition-colors duration-500",
                    // ✅ RƏNG DƏYİŞİKLİYİ: Light: Emerald-600, Dark: Accent (Lime)
                    logo.highlight ? "text-emerald-600 dark:text-accent" : 
                    logo.gray ? "text-muted-foreground" : 
                    "text-foreground"
                  )}>
                    {logo.suffix}
                  </span>
                )}
              </span>
            </div>
          ))}
        </Marquee>
      </div>
    </div>
  );
};

export default BrandMarquee;