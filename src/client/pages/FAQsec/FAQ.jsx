// client/pages/FAQsec/FAQ.jsx

import React, { useEffect } from 'react';
import { HelpCircle, MessageSquare, ShieldCheck, Zap } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/shared/ui/shared/accordion";
import { cx } from "@/client/features/store/lib/helpers";

// Local Backgrounds
import FAQLightBg from "./images/faq_light.png";
import FAQDarkBg from "./images/faq_dark.png";

const faqData = [
  {
    question: "Who is Apex Fitness for?",
    answer: "Apex is designed for both beginners and professional athletes. Our AI system creates a program tailored to your current level of output and structural readiness."
  },
  {
    question: "Can I do the workout programs at home?",
    answer: "Affirmative. In the 'Routine Builder' section, select 'Home Workout' to receive protocols optimized for zero-equipment environments."
  },
  {
    question: "Is the nutrition plan personalized?",
    answer: "Absolutely. We analyze biometric data including height, weight, and metabolic rate to calculate precise daily macros and calorie directives."
  },
  {
    question: "Is a refund possible?",
    answer: "We stand by our protocols. If you do not see performance shifts within the first 14 days, we provide a 100% refund of your investment."
  }
];

const FAQ = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-background pb-32 transition-colors duration-500">
      
      {/* --- HERO HEADER: APEXFAQ (LEFT ALIGNED) --- */}
      <div className="relative h-[55vh] md:h-[65vh] w-full overflow-hidden flex items-center">
        <div className="absolute inset-0 z-0">
          <img src={FAQLightBg} className="w-full h-full object-cover dark:hidden" alt="Bg" />
          <img src={FAQDarkBg} className="w-full h-full object-cover hidden dark:block opacity-40" alt="Bg" />
          
          {/* Overlays */}
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/20 to-transparent z-10" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-10" />
        </div>

        <div className="container mx-auto px-6 relative z-20">
          <div className="max-w-4xl text-left">
            <div className="flex items-center gap-3 mb-6 animate-in fade-in slide-in-from-left-4">
              <span className="h-[2px] w-12 bg-accent shadow-[0_0_15px_#D4F458]" />
              <span className="font-mono text-xs font-black tracking-[0.5em] text-accent uppercase italic">
                /// SUPPORT_AND_RESOURCES
              </span>
            </div>
            
            <h1 className="text-7xl md:text-[10rem] font-black italic tracking-tighter leading-[0.8] uppercase text-zinc-900 dark:text-white mb-8">
              APEX<span className="text-accent">FAQ</span>
            </h1>
            
            <p className="text-zinc-500 dark:text-zinc-400 text-sm md:text-lg font-black uppercase tracking-[0.3em] italic max-w-2xl leading-relaxed">
              Operational assistance and common directives. <br /> Find the answers to optimize your mission.
            </p>
          </div>
        </div>
      </div>

      {/* --- ACCORDION SECTION --- */}
      <div className="container mx-auto px-6 -mt-16 relative z-30">
        <div className="grid lg:grid-cols-12 gap-16">
          
          {/* Left Column: Stats/Support Info */}
          <div className="lg:col-span-4 space-y-6">
            <div className="p-8 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/50">
               <div className="flex items-center gap-4 mb-6">
                  <div className="w-12 h-12 bg-accent text-black flex items-center justify-center">
                     <MessageSquare size={24} />
                  </div>
                  <h4 className="font-black italic uppercase tracking-tighter text-xl leading-none">Still Have <br/> Questions?</h4>
               </div>
               <p className="text-xs text-zinc-500 dark:text-zinc-400 font-bold uppercase tracking-widest leading-relaxed mb-8">
                  Our tactical support unit is available 24/7 for operational queries.
               </p>
               <button className="w-full py-4 bg-zinc-900 dark:bg-accent text-white dark:text-black font-black uppercase text-[10px] tracking-[0.2em] transition-transform hover:scale-[1.02]">
                  Contact_Support
               </button>
            </div>

            <div className="p-6 border border-zinc-100 dark:border-zinc-900 flex items-center gap-4">
               <ShieldCheck size={20} className="text-accent" />
               <span className="text-[10px] font-black uppercase text-zinc-400 tracking-widest">Encrypted Communication Secure</span>
            </div>
          </div>

          {/* Right Column: The Accordion */}
          <div className="lg:col-span-8">
            <div className="flex items-center gap-4 mb-10 pb-6 border-b border-zinc-100 dark:border-zinc-900">
               <Zap size={20} className="text-accent" />
               <h2 className="text-2xl font-black italic uppercase tracking-tighter">System_Briefings</h2>
            </div>

            <Accordion type="single" collapsible className="space-y-4">
              {faqData.map((item, index) => (
                <AccordionItem
                  key={index}
                  value={`item-${index}`}
                  className="border-none bg-zinc-50 dark:bg-zinc-900/40 rounded-none overflow-hidden group transition-all duration-300"
                >
                  <AccordionTrigger className="flex justify-between items-center p-8 text-left hover:no-underline hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors group-data-[state=open]:bg-zinc-100 dark:group-data-[state=open]:bg-zinc-900">
                    <div className="flex items-center gap-6">
                       <span className="font-mono text-accent text-xs font-black">0{index + 1}</span>
                       <span className="font-black text-lg md:text-xl uppercase italic tracking-tighter text-zinc-900 dark:text-white leading-none">
                          {item.question}
                       </span>
                    </div>
                  </AccordionTrigger>
                  
                  <AccordionContent className="bg-white dark:bg-black/20 border-l-4 border-accent">
                    <p className="p-8 text-zinc-500 dark:text-zinc-400 font-bold uppercase text-xs tracking-tight leading-loose">
                      {item.answer}
                    </p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>

        </div>
      </div>
    </div>
  );
};

export default FAQ;