import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next'; // ✅ i18n
import { Clock, ChevronRight, User } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

const BlogCard = ({ data }) => {
  const { t } = useTranslation();

  return (
    <Link 
      to={`/blog/${data.id}`}
      className={cx(
        "group relative flex flex-col transition-all duration-500 border rounded-none overflow-hidden",
        
        // ✅ GLASSMORPHISM: Light Mode
        "bg-white/60 backdrop-blur-lg border-white/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-2xl hover:bg-white/80",
        
        // ✅ GLASSMORPHISM: Dark Mode
        "dark:bg-zinc-950/40 dark:backdrop-blur-lg dark:border-zinc-800/50 dark:hover:border-accent dark:hover:bg-zinc-900/60"
      )}
    >
      {/* Image Section */}
      <div className="relative aspect-[16/10] overflow-hidden bg-zinc-100/50 dark:bg-black/50">
        <img 
          src={data.image} 
          alt={data.title} 
          className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-1000 group-hover:scale-110" 
        />
        <div className="absolute top-0 left-0 w-full h-full bg-accent/5 opacity-0 group-hover:opacity-100 transition-opacity" />
        
        <div className="absolute top-4 left-4">
          <span className="bg-accent text-black px-3 py-0.5 text-[9px] font-black uppercase tracking-[0.2em] italic">
            {/* Kateqoriyanı dinamik tərcümə etmək üçün opsionaldır, amma originalı saxlayırıq */}
            {data.category}
          </span>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-8 flex flex-col flex-1 relative z-10">
        <div className="flex items-center gap-4 mb-5 text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest">
            <Clock size={12} className="text-emerald-600 dark:text-accent" /> {data.readTime}
          </div>
          <div className="w-[1px] h-3 bg-zinc-200 dark:bg-zinc-800" />
          <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest">
            <User size={12} /> {data.author}
          </div>
        </div>

        <h3 className="text-2xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white leading-[0.9] mb-4 group-hover:text-emerald-600 dark:group-hover:text-accent transition-colors">
          {data.title}
        </h3>
        
        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed font-bold uppercase tracking-tight mb-8 line-clamp-2 opacity-70">
          {data.excerpt}
        </p>

        {/* Card Footer */}
        <div className="mt-auto pt-6 border-t border-zinc-200/50 dark:border-zinc-800/50 flex items-center justify-between">
          <span className="font-mono text-[10px] text-zinc-400 dark:text-zinc-500 font-bold tracking-widest">
            [{data.date}]
          </span>
          <div className="flex items-center gap-2 text-zinc-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-accent transition-all">
            <span className="text-[10px] font-black uppercase tracking-widest">
              {t("blog.card.read_more", "Decrypt Intel")}
            </span>
            <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>
    </Link>
  );
};

export default BlogCard;