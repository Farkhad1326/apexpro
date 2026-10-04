import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next'; // ✅ i18n inteqrasiyası
import { blogData } from '@/client/pages/blog/data/blogPosts';
import BlogCard from '@/client/pages/blog/components/BlogCard';
import { Terminal, Search, Activity, LayoutGrid } from 'lucide-react';
import { Input } from "@/shared/ui/shadcn/input";
import { cx } from "@/client/features/store/lib/helpers";


// Local Backgrounds
import BlogLightBg from "@/client/pages/blog/images/blog_light.png";
import BlogDarkBg from "@/client/pages/blog/images/blog_dark.png";

const Blog = () => {
  const { t } = useTranslation(); // ✅ Hook
  const [searchTerm, setSearchTerm] = useState("");


  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const filteredPosts = blogData.filter(post =>
    post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    post.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background pb-32 transition-colors duration-500">

      {/* --- HERO HEADER: APEXBLOG --- */}
      <div className="relative h-[60vh] md:h-[70vh] w-full overflow-hidden flex items-center">
        <div className="absolute inset-0 z-0">
          <img src={BlogLightBg} className="w-full h-full object-cover dark:hidden animate-slow-zoom" alt="Bg" />
          <img src={BlogDarkBg} className="w-full h-full object-cover hidden dark:block opacity-40 animate-slow-zoom" alt="Bg" />

          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/50 to-transparent z-10" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-10" />
        </div>

        <div className="container mx-auto px-6 relative z-20">
          <div className="max-w-5xl pl-2 md:pl-0">

            {/* Top Indicator */}
            <div className="flex items-center gap-4 mb-8 animate-in fade-in slide-in-from-left-4 duration-700">
              <div className="h-[2px] w-16 bg-accent shadow-[0_0_15px_#D4F458]" />
              <span className="font-mono text-[10px] md:text-xs font-black tracking-[0.5em] text-accent uppercase italic">
                /// {t("blog.hero.indicator")} {/* ✅ Tərcümə olundu */}
              </span>
            </div>

            {/* Main Title */}
            <h1 className="text-7xl md:text-9xl lg:text-[11rem] font-black italic tracking-tighter leading-[0.8] uppercase text-zinc-900 dark:text-white mb-10 select-none drop-shadow-2xl animate-in fade-in slide-in-from-left-6 duration-1000">
              APEX<span className="text-accent relative inline-block">BLOG</span>
            </h1>

            {/* Description */}
            <div className="relative border-l-4 border-accent pl-8 py-2 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
              <p className="text-zinc-600 dark:text-zinc-300 text-sm md:text-lg font-bold uppercase tracking-[0.2em] italic max-w-2xl leading-relaxed">
                {t("blog.hero.description_main")} <br />
                <span className="text-zinc-400 dark:text-zinc-500">{t("blog.hero.description_sub")}</span> {/* ✅ Tərcümə olundu */}
              </p>
            </div>

          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 -mt-20 relative z-30">

        {/* --- SEARCH COMMAND BAR --- */}
        {/* --- SEARCH COMMAND BAR (Minimal Nike/GymShark Hybrid) --- */}
        <div className="max-w-4xl mb-24">
          <div className="group relative">
            {/* soft glow */}
            <div className="pointer-events-none absolute -inset-2 rounded-2xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-300 bg-accent/12 blur-2xl" />

            <div className={cx(
              "relative flex items-center rounded-2xl h-14 md:h-16",
              "px-4 md:px-5",
              "border transition-all duration-300",
              // light
              "bg-white/70 backdrop-blur-xl border-zinc-200/70",
              "shadow-[0_18px_50px_-40px_rgba(0,0,0,0.35)]",
              // dark
              "dark:bg-white/[0.04] dark:border-white/10 dark:shadow-none",
              // focus
              "group-focus-within:border-accent/45",
              "group-focus-within:ring-2 group-focus-within:ring-accent/15"
            )}>
              {/* left icon */}
              <div className="flex items-center justify-center w-10">
                <Search
                  size={18}
                  strokeWidth={3}
                  className="text-zinc-400 group-focus-within:text-accent transition-colors"
                />
              </div>

              <Input
                placeholder={t("blog.search.placeholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={cx(
                  "h-full w-full border-none shadow-none focus-visible:ring-0 bg-transparent",
                  "text-[13px] md:text-[15px] font-black italic uppercase tracking-[0.18em]",
                  "placeholder:text-zinc-300 dark:placeholder:text-zinc-800",
                  "text-zinc-900 dark:text-white"
                )}
              />

              {/* right status */}
              <div className="hidden md:flex items-center gap-3 pl-4 pr-2 border-l border-zinc-200/60 dark:border-white/10">
                <Activity size={16} className="text-accent opacity-90" />
                <span className="text-[10px] font-mono font-bold tracking-[0.22em] uppercase italic text-zinc-400 dark:text-zinc-600">
                  {t("blog.search.sync_status")}
                </span>
              </div>

              {/* subtle underline (Nike vibe) */}
              <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-2 h-px w-8 opacity-0 group-focus-within:opacity-100 group-focus-within:w-14 transition-all duration-300 bg-accent/35" />
            </div>
          </div>
        </div>


        {/* --- GRID SECTION --- */}
        <div className="flex items-center justify-between mb-12 border-b border-zinc-100 dark:border-zinc-800 pb-6">
          <div className="flex items-center gap-4">
            <Terminal size={20} className="text-accent" />
            <h2 className="text-2xl md:text-3xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white">
              {t("blog.grid.title")} <span className="text-accent ml-2">[{filteredPosts.length}]</span> {/* ✅ Tərcümə olundu */}
            </h2>
          </div>
          <LayoutGrid size={20} className="text-zinc-300 dark:text-zinc-700" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {filteredPosts.map((post) => (
            <BlogCard key={post.id} data={post} />
          ))}
        </div>

        {filteredPosts.length === 0 && (
          <div className="py-32 text-center border-2 border-dashed border-zinc-200 dark:border-zinc-900 bg-zinc-50 dark:bg-zinc-900/20">
            <p className="text-zinc-400 font-mono text-xs uppercase tracking-widest italic mb-2">/// {t("blog.grid.no_match")}</p>
            <p className="text-zinc-500 font-bold text-sm">{t("blog.grid.refine_search")}</p> {/* ✅ Tərcümə olundu */}
          </div>
        )}
      </div>
    </div>
  );
};

export default Blog;