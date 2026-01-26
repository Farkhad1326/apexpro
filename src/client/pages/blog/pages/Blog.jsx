import React, { useEffect, useState } from 'react';
import { blogData } from '../data/blogPosts';
import BlogCard from '../components/BlogCard';
import { Terminal, Search, Activity, LayoutGrid } from 'lucide-react';
import { Input } from "@/shared/ui/shared/input";

// Local Backgrounds
import BlogLightBg from "../images/blog_light.png";
import BlogDarkBg from "../images/blog_dark.png";

const Blog = () => {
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
      
      {/* --- HERO HEADER: APEXBLOG (LEFT ALIGNED) --- */}
      <div className="relative h-[65vh] md:h-[75vh] w-full overflow-hidden flex items-center">
        <div className="absolute inset-0 z-0">
          <img src={BlogLightBg} className="w-full h-full object-cover dark:hidden animate-slow-zoom" alt="Bg" />
          <img src={BlogDarkBg} className="w-full h-full object-cover hidden dark:block opacity-40 animate-slow-zoom" alt="Bg" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/40 to-transparent z-10" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-10" />
        </div>

        <div className="container mx-auto px-6 relative z-20">
          <div className="max-w-5xl">
            <div className="flex items-center gap-3 mb-6 animate-in fade-in slide-in-from-left-4">
              <span className="h-[2px] w-12 bg-accent shadow-[0_0_15px_#D4F458]" />
              <span className="font-mono text-xs font-black tracking-[0.5em] text-accent uppercase italic">
                /// INTEL_STREAM_ACTIVE
              </span>
            </div>
            
            <h1 className="text-7xl md:text-[10rem] lg:text-[12rem] font-black italic tracking-tighter leading-[0.8] uppercase text-zinc-900 dark:text-white mb-8">
              APEX<span className="text-accent">BLOG</span>
            </h1>
            
            <p className="text-zinc-500 dark:text-zinc-400 text-sm md:text-lg font-black uppercase tracking-[0.3em] italic max-w-2xl leading-relaxed animate-in fade-in slide-in-from-left-8 duration-1000">
              Declassifying elite performance science. <br /> Protocols, mechanical analysis, and recovery doctrines.
            </p>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 -mt-20 relative z-30">
        
        {/* --- SEARCH COMMAND BAR --- */}
        <div className="max-w-4xl mb-24 group">
           <div className="relative flex items-center bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-900 p-1 shadow-2xl transition-all group-focus-within:border-accent">
              <div className="pl-6 pr-4">
                 <Search className="text-zinc-400 group-focus-within:text-accent transition-colors" size={24} />
              </div>
              <Input 
                placeholder="DECRYPT INTEL SUBJECT..." 
                className="h-16 border-none shadow-none focus-visible:ring-0 text-xl font-black italic uppercase placeholder:text-zinc-200 dark:placeholder:text-zinc-800 bg-transparent"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <div className="pr-6 hidden md:flex items-center gap-3 border-l border-zinc-100 dark:border-zinc-800 ml-4 pl-6">
                 <Activity size={16} className="text-accent animate-pulse" />
                 <span className="text-[10px] font-mono text-zinc-400 font-bold tracking-widest uppercase">System_Sync</span>
              </div>
           </div>
        </div>

        {/* --- GRID SECTION --- */}
        <div className="flex items-center justify-between mb-12 border-b border-zinc-100 dark:border-zinc-800 pb-6">
          <div className="flex items-center gap-4">
            <Terminal size={20} className="text-accent" />
            <h2 className="text-3xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white">
              Decrypted_Briefings <span className="text-accent ml-2">[{filteredPosts.length}]</span>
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
          <div className="py-24 text-center border border-dashed border-zinc-200 dark:border-zinc-800">
             <p className="text-zinc-400 font-mono text-xs uppercase tracking-widest italic">No matching intel decrypted.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Blog;