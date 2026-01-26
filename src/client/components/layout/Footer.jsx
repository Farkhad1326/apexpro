import React from 'react';
import { Link } from 'react-router-dom';
import {
  Dumbbell,
  Instagram,
  Twitter,
  Youtube,
  Mail,
  MapPin,
  Phone,
  ArrowUpRight
} from 'lucide-react';

// Shadcn komponentləri
import { Button } from "@/shared/ui/shared/button";
import { Input } from "@/shared/ui/shared/input";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-background pt-24 pb-12 border-t border-border overflow-hidden relative">
      <div className="container relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16 mb-20">

          {/* Sütun 1: Brend və Missiya */}
          <div className="space-y-6">
            <Link to="/" className="flex items-center gap-2 group w-fit">
              <div className="bg-accent p-2 rounded-lg group-hover:rotate-12 transition-transform duration-300 shadow-sm">
                <Dumbbell className="text-accent-foreground" size={24} />
              </div>
              <span className="text-2xl font-black tracking-tighter uppercase italic text-foreground">
                Apex<span className="text-accent">Pro</span>
              </span>
            </Link>
            <p className="text-muted-foreground text-sm leading-relaxed max-w-xs">
              Pushing the boundaries of human performance through science-based training and elite technology. Join the evolution.
            </p>
            <div className="flex gap-4">
              {[Instagram, Twitter, Youtube].map((Icon, i) => (
                <a 
                  key={i} 
                  href="#" 
                  className="p-3 bg-muted hover:bg-accent text-muted-foreground hover:text-accent-foreground rounded-full transition-all duration-200 hover:scale-110"
                  aria-label="Social Link"
                >
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>

          {/* Sütun 2: Quick Links */}
          <div>
            <h4 className="text-foreground font-bold uppercase tracking-widest text-sm mb-8 italic">Navigation</h4>
            <ul className="space-y-4">
              {['Store', 'Workouts', 'Exercises', 'Blog', 'FAQ'].map((item) => (
                <li key={item}>
                  <Link
                    to={`/${item.toLowerCase()}`}
                    className="text-muted-foreground hover:text-accent flex items-center gap-2 group transition-colors duration-200 text-sm font-medium"
                  >
                    <ArrowUpRight size={14} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-200 text-accent" />
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Sütun 3: Support */}
          <div>
            <h4 className="text-foreground font-bold uppercase tracking-widest text-sm mb-8 italic">Support</h4>
            <ul className="space-y-4">
              {['Privacy Policy', 'Terms of Service', 'Membership Guide', 'Refund Policy'].map((item) => (
                <li key={item}>
                  <a href="#" className="text-muted-foreground hover:text-foreground transition-colors duration-200 text-sm font-medium">
                    {item}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Sütun 4: Newsletter */}
          <div className="space-y-6">
            <h4 className="text-foreground font-bold uppercase tracking-widest text-sm mb-4 italic">Join the Elite</h4>
            <p className="text-muted-foreground text-sm">Subscribe for weekly training protocols and exclusive drops.</p>

            <form className="relative group">
              <Input
                type="email"
                placeholder="Email address"
                className="
                  w-full 
                  bg-muted/50 
                  border border-border 
                  rounded-2xl 
                  py-4 px-6 
                  pr-28 
                  text-sm 
                  text-foreground 
                  placeholder:text-muted-foreground/70
                  focus-visible:outline-none 
                  focus-visible:ring-2
                  focus-visible:ring-accent/50
                  focus-visible:border-accent 
                  transition-all 
                  h-auto
                "
              />
              <Button
                type="submit"
                className="
                  absolute 
                  right-2 
                  top-2 
                  bottom-2 
                  bg-accent 
                  text-accent-foreground 
                  hover:bg-accent/90 
                  px-4 
                  rounded-xl 
                  font-bold 
                  text-xs 
                  uppercase 
                  hover:scale-[0.98] 
                  active:scale-95
                  transition-all
                "
              >
                Join
              </Button>
            </form>
          </div>
        </div>

        {/* Alt Hissə */}
        <div className="relative pt-12 border-t border-border flex flex-col md:flex-row justify-between items-center gap-6 z-20">
          <p className="text-muted-foreground/60 text-[10px] font-bold uppercase tracking-[0.2em] text-center md:text-left">
            © {currentYear} Apex Fitness Collective. All rights reserved.
          </p>
          <div className="flex gap-8 text-[10px] font-black uppercase text-muted-foreground/80 tracking-widest">
            <span className="flex items-center gap-2 hover:text-foreground transition-colors cursor-default">
              <MapPin size={12} className="text-accent" /> Global HQ
            </span>
            <span className="flex items-center gap-2 hover:text-foreground transition-colors cursor-pointer">
              <Mail size={12} className="text-accent" /> support@apex.fit
            </span>
          </div>
        </div>
      </div>

      {/* Arxa fona nəhəng tekst dekorasiyası (Subtle in both modes) */}
      <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-[10rem] md:text-[18rem] font-black text-foreground/[0.03] uppercase italic select-none pointer-events-none whitespace-nowrap z-0">
        Elite Performance
      </div>
    </footer>
  );
};

export default Footer;