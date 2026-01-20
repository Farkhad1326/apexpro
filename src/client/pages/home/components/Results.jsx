import React from "react";
import { Award, CheckCircle2 } from "lucide-react";

const successStories = [
  {
    id: 1,
    name: "Jason Marks",
    result: "-15kg Fat Loss",
    time: "12 Weeks",
    image:
      "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=800&auto=format&fit=crop",
    tag: "Transformation",
  },
  {
    id: 2,
    name: "Sarah Jenkins",
    result: "+5kg Lean Muscle",
    time: "16 Weeks",
    image:
      "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=800&auto=format&fit=crop",
    tag: "Muscle Gain",
  },
  {
    id: 3,
    name: "David Chen",
    result: "Marathon Ready",
    time: "8 Weeks",
    image:
      "https://images.unsplash.com/photo-1483721310020-03333e577078?q=80&w=800&auto=format&fit=crop",
    tag: "Endurance",
  },
];

const Results = () => {
  return (
    <section className="relative py-16 sm:py-20 md:py-24 lg:py-28 bg-transparent border-t border-white/5">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10">
        {/* Header */}
        <div className="text-center mb-10 sm:mb-12 md:mb-16 space-y-3 sm:space-y-4">
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black uppercase italic tracking-tighter text-white leading-[0.95]">
            Real{" "}
            <span className="text-accent text-outline inline-block">
              Results
            </span>
          </h2>

          <p className="text-gray-400 max-w-xl mx-auto text-base sm:text-lg leading-relaxed px-2 sm:px-0">
            Join 10,000+ members who have already transformed their lives with
            Apex.
          </p>
        </div>

        {/* Results Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 items-stretch">
          {successStories.map((story) => (
            <div
              key={story.id}
              className="group relative bg-[#0f0f0f] rounded-3xl overflow-hidden border border-white/10 hover:border-accent/30 transition-all duration-500 h-full flex flex-col"
            >
              {/* Image */}
              <div className="relative overflow-hidden shrink-0 h-[240px] sm:h-[280px] md:h-[320px] lg:h-[360px]">
                <img
                  src={story.image}
                  alt={story.name}
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-700"
                  loading="lazy"
                />

                {/* Tag */}
                <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md text-accent text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-widest border border-accent/20">
                  {story.tag}
                </div>

                {/* subtle overlay for text contrast on small screens */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent pointer-events-none" />
              </div>

              {/* Bottom Info */}
              <div className="p-5 sm:p-6 md:p-7 lg:p-8 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h3 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                      {story.name}
                    </h3>
                    <CheckCircle2 className="text-accent shrink-0" size={22} />
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div className="bg-white/5 p-3 sm:p-4 rounded-2xl border border-white/5">
                      <p className="text-gray-500 text-[10px] uppercase font-bold mb-1 tracking-wider">
                        Result
                      </p>
                      <p className="text-accent font-black text-base sm:text-lg leading-tight">
                        {story.result}
                      </p>
                    </div>

                    <div className="bg-white/5 p-3 sm:p-4 rounded-2xl border border-white/5">
                      <p className="text-gray-500 text-[10px] uppercase font-bold mb-1 tracking-wider">
                        Timeframe
                      </p>
                      <p className="text-white font-black text-base sm:text-lg leading-tight">
                        {story.time}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  className="
                    w-full mt-5 sm:mt-6
                    py-3.5 sm:py-4
                    border border-white/10
                    text-white font-bold uppercase
                    text-[10px] sm:text-xs
                    tracking-[0.18em] sm:tracking-[0.2em]
                    rounded-2xl
                    group-hover:bg-white group-hover:text-black
                    transition-all
                    active:scale-[0.99]
                  "
                >
                  View Case Study
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Motivation Line */}
        <div className="mt-12 sm:mt-16 md:mt-20 p-6 sm:p-8 md:p-10 rounded-[28px] sm:rounded-[36px] md:rounded-[44px] bg-accent overflow-hidden relative group">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6 md:gap-10">
            <div className="max-w-xl">
              <h3 className="text-black text-2xl sm:text-3xl md:text-4xl font-black uppercase italic leading-[1]">
                Ready to be our next story?
              </h3>
              <p className="text-black/70 font-bold mt-2 text-sm sm:text-base">
                Start your transformation journey today.
              </p>
            </div>

            <button
              className="
                w-full md:w-auto
                px-7 sm:px-10 py-4 sm:py-5
                bg-black text-white font-black uppercase
                tracking-widest
                rounded-2xl
                hover:scale-105 transition-transform
                active:scale-[0.98]
              "
            >
              Get Started Now
            </button>
          </div>

          {/* Background Icon Decoration */}
          <Award
            size={160}
            className="
              absolute -right-12 -bottom-14
              text-black/5 rotate-12
              group-hover:rotate-0 transition-transform duration-700
              hidden sm:block
            "
          />
        </div>
      </div>
    </section>
  );
};

export default Results;
