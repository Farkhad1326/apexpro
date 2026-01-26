import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, ChevronRight, User } from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

const BlogCard = ({ data }) => {
  return (
    <Link 
      to={`/blog/${data.id}`}
      className={cx(
        "group relative flex flex-col transition-all duration-500 border rounded-none overflow-hidden",
        "bg-white border-zinc-200 hover:shadow-2xl",
        "dark:bg-zinc-950 dark:border-zinc-900 dark:hover:border-accent"
      )}
    >
      {/* Image Section */}
      <div className="relative aspect-[16/10] overflow-hidden bg-zinc-100 dark:bg-black">
        <img 
          src={data.image} 
          alt={data.title} 
          className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-1000 group-hover:scale-110" 
        />
        <div className="absolute top-0 left-0 w-full h-full bg-accent/5 opacity-0 group-hover:opacity-100 transition-opacity" />
        
        <div className="absolute top-4 left-4">
          <span className="bg-accent text-black px-3 py-0.5 text-[9px] font-black uppercase tracking-[0.2em] italic">
            {data.category}
          </span>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-8 flex flex-col flex-1">
        <div className="flex items-center gap-4 mb-5 text-zinc-400">
          <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest">
            <Clock size={12} className="text-accent" /> {data.readTime}
          </div>
          <div className="w-[1px] h-3 bg-zinc-200 dark:bg-zinc-800" />
          <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest">
            <User size={12} /> {data.author}
          </div>
        </div>

        <h3 className="text-2xl font-black italic uppercase tracking-tighter text-zinc-900 dark:text-white leading-[0.9] mb-4 group-hover:text-accent transition-colors">
          {data.title}
        </h3>
        
        <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed font-bold uppercase tracking-tight mb-8 line-clamp-2 opacity-70">
          {data.excerpt}
        </p>

        {/* Card Footer */}
        <div className="mt-auto pt-6 border-t border-zinc-100 dark:border-zinc-900 flex items-center justify-between">
          <span className="font-mono text-[10px] text-zinc-300 dark:text-zinc-600 font-bold tracking-widest">
            [{data.date}]
          </span>
          <div className="flex items-center gap-2 text-zinc-900 dark:text-white group-hover:text-accent transition-all">
            <span className="text-[10px] font-black uppercase tracking-widest">Decrypt Intel</span>
            <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>
    </Link>
  );
};

export default BlogCard;