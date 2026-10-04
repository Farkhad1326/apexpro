import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next'; // ✅ i18n
import { blogData } from '@/shared/data/blog/blogPosts';
import { 
  ArrowLeft, 
  Clock, 
  User, 
  Share2, 
  ShieldAlert, 
  Download, 
  Calendar
} from 'lucide-react';
import { cx } from "@/shared/lib/helpers";
import { sanitizeHtml } from "@/shared/lib/sanitizeHtml";

const BlogPost = () => {
  const { id } = useParams();
  const { t } = useTranslation(); // ✅ Hook
  const post = blogData.find(p => p.id === id);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!post) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-white">
        <div className="p-10 border border-zinc-800 bg-black/50 text-center">
            <h2 className="text-6xl font-black italic text-zinc-800 uppercase tracking-tighter mb-4 select-none">
              {t("blog.post.error_title", "404")}
            </h2>
            <p className="text-accent font-mono text-xs uppercase tracking-[0.3em] mb-8">
              /// {t("blog.post.error_subtitle", "ERROR: INTEL_NOT_FOUND")}
            </p>
            <Link to="/blog" className="px-8 py-4 bg-zinc-900 border border-zinc-800 hover:border-accent text-white font-black uppercase text-[10px] tracking-widest transition-all">
              {t("blog.post.return_base", "Return_to_Base")}
            </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background transition-colors duration-500 pb-24">
      
      {/* --- IMMERSIVE HERO HEADER (✅ FIXED LAYOUT) --- */}
      {/* relative və min-h verdik, absolute content-i ləğv etdik ki, toqquşma olmasın */}
      <div className="relative min-h-[75vh] w-full flex flex-col justify-between pt-32 pb-32">
        
        {/* 1. Background Layer */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img 
            src={post.image} 
            alt={post.title} 
            className="w-full h-full object-cover animate-slow-zoom" 
          />
          {/* Gradients for readability */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent opacity-100" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-transparent opacity-90" />
        </div>

        {/* 2. Content Layer (Təbii axınla yerləşdirilib) */}
        <div className="container mx-auto px-6 relative z-10 flex-1 flex flex-col justify-between">
          
          {/* A. Top Section: Back Button */}
          <div className="animate-in fade-in slide-in-from-top-8 duration-700">
            <Link 
              to="/blog" 
              className="group inline-flex items-center gap-3 px-5 py-3 border border-white/20 bg-white/5 backdrop-blur-md text-white hover:bg-emerald-500 dark:hover:bg-accent dark:hover:border-accent hover:border-emerald-500 hover:text-white dark:hover:text-black transition-all w-fit"
            >
              <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> 
              <span className="text-[10px] font-black uppercase tracking-[0.3em]">
                {t("blog.post.abort_return", "Abort_&_Return")}
              </span>
            </Link>
          </div>
          
          {/* B. Bottom Section: Title & Meta */}
          <div className="max-w-5xl mt-20 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            {/* Meta Tags */}
            <div className="flex flex-wrap items-center gap-4 mb-6">
              <span className="bg-emerald-500 dark:bg-accent text-white dark:text-black px-4 py-1.5 text-[10px] font-black uppercase tracking-widest italic shadow-[0_0_20px_rgba(16,185,129,0.4)] dark:shadow-[0_0_20px_rgba(212,244,88,0.4)]">
                {post.category}
              </span>
              <div className="flex items-center gap-2 px-4 py-1.5 border border-white/20 bg-black/20 backdrop-blur-sm">
                <Calendar size={12} className="text-emerald-500 dark:text-accent" /> 
                <span className="font-mono text-[10px] text-zinc-300 uppercase tracking-widest font-bold">{post.date}</span>
              </div>
            </div>
            
            {/* Main Title */}
            <h1 className="text-5xl md:text-7xl lg:text-[5.5rem] font-black italic uppercase tracking-tighter leading-[0.9] text-white drop-shadow-2xl">
              {post.title}
            </h1>
          </div>
        </div>
      </div>

      {/* --- BRIEFING BODY --- */}
      {/* -mt-20 effekti saxlanılıb, amma yuxarıdakı pb-32 sayəsində toqquşmur */}
      <div className="container mx-auto px-6 -mt-20 relative z-20">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16">
          
          {/* Main Article Segment */}
          <article className="lg:col-span-8 bg-white dark:bg-zinc-950 p-8 md:p-14 lg:p-20 border-x border-t border-zinc-100 dark:border-zinc-900 shadow-2xl">
            
            {/* Meta Stats Bar */}
            <div className="flex flex-wrap items-center gap-12 mb-16 pb-10 border-b border-zinc-100 dark:border-zinc-900">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center border border-zinc-100 dark:border-zinc-800">
                  <Clock size={18} className="text-emerald-600 dark:text-accent" />
                </div>
                <div>
                  <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest mb-1">{t("blog.post.duration", "Duration")}</p>
                  <p className="text-xs font-black text-zinc-900 dark:text-zinc-100 uppercase">{post.readTime}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center border border-zinc-100 dark:border-zinc-800">
                  <User size={18} className="text-emerald-600 dark:text-accent" />
                </div>
                <div>
                  <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest mb-1">{t("blog.post.operator", "Operator")}</p>
                  <p className="text-xs font-black text-zinc-900 dark:text-zinc-100 uppercase">{post.author}</p>
                </div>
              </div>
            </div>

            {/* --- THE CONTENT --- */}
            <div 
              className="prose prose-zinc dark:prose-invert max-w-none 
                         prose-headings:font-black prose-headings:italic prose-headings:uppercase prose-headings:tracking-tighter prose-headings:text-zinc-900 dark:prose-headings:text-white
                         prose-h3:text-3xl prose-h3:mt-16 prose-h3:mb-6 prose-h3:border-l-[6px] prose-h3:border-emerald-600 dark:prose-h3:border-accent prose-h3:pl-6
                         prose-p:text-zinc-600 dark:prose-p:text-zinc-400 prose-p:leading-relaxed prose-p:text-lg prose-p:font-medium prose-p:mb-8
                         prose-strong:text-zinc-900 dark:prose-strong:text-white prose-strong:font-black prose-strong:bg-emerald-500/10 dark:prose-strong:bg-accent/10 prose-strong:px-1
                         prose-ul:list-none prose-ul:pl-0 prose-ul:my-10 prose-ul:space-y-4
                         prose-li:border-l-2 prose-li:border-zinc-200 dark:prose-li:border-zinc-800 prose-li:pl-6 prose-li:py-2 prose-li:font-bold prose-li:uppercase prose-li:text-sm prose-li:tracking-wider prose-li:flex prose-li:flex-col
                         hover:prose-a:text-emerald-600 dark:hover:prose-a:text-accent transition-colors"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.content) }} 
            />
          </article>

          {/* --- TACTICAL SIDEBAR (✅ FIXED ALIGNMENT & STICKY) --- */}
          {/* Sticky xüsusiyyəti əlavə edildi */}
          <aside className="lg:col-span-4 space-y-8 pt-10 lg:pt-0 lg:sticky lg:top-32 self-start max-h-[calc(100vh-8rem)] overflow-y-auto no-scrollbar pb-10">
            
            {/* Warning Box */}
            <div className="p-8 border border-emerald-600/20 dark:border-accent/20 bg-emerald-500/5 dark:bg-accent/5 relative overflow-hidden group">
              <div className="absolute -right-4 -top-4 opacity-10 rotate-12 text-emerald-600 dark:text-accent">
                <ShieldAlert size={100} />
              </div>
              <div className="flex items-center gap-3 mb-4 text-emerald-600 dark:text-accent relative z-10">
                <ShieldAlert size={20} className="animate-pulse" />
                <h4 className="text-[10px] font-black uppercase tracking-[0.3em]">
                  {t("blog.post.directive_title", "Operational_Directive")}
                </h4>
              </div>
              <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase leading-relaxed italic relative z-10">
                {t("blog.post.directive_desc", "This briefing contains high-threshold training protocols. Execute with precision.")}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 gap-4">
              <button className="h-14 border border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:border-emerald-600 dark:hover:border-accent hover:text-emerald-600 dark:hover:text-accent hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all font-black uppercase tracking-widest text-[10px] flex items-center justify-between px-6 group cursor-pointer">
                {t("blog.post.download_pdf", "Download_PDF")} <Download size={16} className="group-hover:translate-y-1 transition-transform" />
              </button>
              
              <button className="h-14 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-black hover:bg-emerald-600 dark:hover:bg-accent hover:text-white dark:hover:text-black transition-all font-black uppercase tracking-widest text-[10px] flex items-center justify-between px-6 group cursor-pointer">
                {t("blog.post.share_intel", "Share_Intel")} <Share2 size={16} className="group-hover:rotate-12 transition-transform" />
              </button>
            </div>

            {/* Related Posts */}
            <div className="pt-10 border-t border-zinc-200 dark:border-zinc-800">
               <h5 className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-400 mb-8">
                 {t("blog.post.related_directives", "Related_Directives")}
               </h5>
               <div className="space-y-6">
                 {blogData.filter(p => p.id !== post.id).slice(0, 3).map(related => (
                   <Link key={related.id} to={`/blog/${related.id}`} className="block group">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="w-1.5 h-1.5 bg-emerald-600 dark:bg-accent rounded-none group-hover:scale-150 transition-transform"/>
                        <p className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{related.category}</p>
                      </div>
                      <h6 className="text-sm font-black uppercase italic tracking-tighter text-zinc-900 dark:text-zinc-300 group-hover:text-emerald-600 dark:group-hover:text-accent transition-colors leading-tight">
                        {related.title}
                      </h6>
                   </Link>
                 ))}
               </div>
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
};

export default BlogPost;