import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { blogData } from '../data/blogPosts';
import { 
  ArrowLeft, 
  Clock, 
  User, 
  Share2, 
  ShieldAlert, 
  Download, 
  Calendar,
  ChevronRight
} from 'lucide-react';
import { cx } from "@/client/features/store/lib/helpers";

const BlogPost = () => {
  const { id } = useParams();
  const post = blogData.find(p => p.id === id);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!post) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <h2 className="text-4xl font-black italic text-zinc-300 uppercase tracking-tighter mb-4">
          404: Intel_Not_Found
        </h2>
        <Link to="/blog" className="text-accent font-mono text-xs uppercase tracking-widest hover:underline">
          // Return_to_Base
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background transition-colors duration-500 pb-24">
      
      {/* --- IMMERSIVE HERO HEADER --- */}
      <div className="relative h-[75vh] w-full overflow-hidden">
        {/* Post Image with Blur Transition */}
        <div className="absolute inset-0 z-0">
          <img 
            src={post.image} 
            alt={post.title} 
            className="w-full h-full object-cover animate-slow-zoom" 
          />
          <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />
        </div>

        {/* Hero Content */}
        <div className="absolute inset-0 container mx-auto px-6 flex flex-col justify-end pb-24 z-10">
          <Link 
            to="/blog" 
            className="group flex items-center gap-3 text-accent text-[10px] font-black uppercase tracking-[0.4em] mb-16 w-fit transition-all"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-2 transition-transform" /> 
            // BACK_TO_INTEL_HUB
          </Link>
          
          <div className="max-w-5xl">
            <div className="flex flex-wrap items-center gap-6 mb-8">
              <span className="bg-accent text-black px-4 py-1 text-[10px] font-black uppercase tracking-widest italic shadow-[0_0_20px_rgba(212,244,88,0.3)]">
                {post.category}
              </span>
              <div className="flex items-center gap-2 font-mono text-[10px] text-zinc-400 uppercase tracking-widest font-bold">
                <Calendar size={12} className="text-accent" /> {post.date}
              </div>
            </div>
            
            <h1 className="text-5xl md:text-8xl lg:text-9xl font-black italic uppercase tracking-tighter leading-[0.85] text-white drop-shadow-2xl">
              {post.title}
            </h1>
          </div>
        </div>
      </div>

      {/* --- BRIEFING BODY --- */}
      <div className="container mx-auto px-6 -mt-12 relative z-20">
        <div className="grid lg:grid-cols-12 gap-16">
          
          {/* Main Article Segment */}
          <article className="lg:col-span-8 bg-white dark:bg-zinc-950 p-8 md:p-16 lg:p-24 border border-zinc-100 dark:border-zinc-900 shadow-[0_30px_60px_rgba(0,0,0,0.1)] dark:shadow-[0_30px_60px_rgba(0,0,0,0.3)]">
            
            {/* Meta Stats Bar */}
            <div className="flex flex-wrap items-center gap-8 mb-16 pb-10 border-b border-zinc-100 dark:border-zinc-900">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-none bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center">
                  <Clock size={16} className="text-accent" />
                </div>
                <div>
                  <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Read_Time</p>
                  <p className="text-xs font-black text-zinc-900 dark:text-zinc-100 uppercase">{post.readTime}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-none bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center">
                  <User size={16} className="text-accent" />
                </div>
                <div>
                  <p className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Source_Unit</p>
                  <p className="text-xs font-black text-zinc-900 dark:text-zinc-100 uppercase">{post.author}</p>
                </div>
              </div>
            </div>

            {/* --- THE CONTENT (Rich Text Rendering) --- */}
            <div 
              className="prose prose-zinc dark:prose-invert max-w-none 
                         prose-headings:font-black prose-headings:italic prose-headings:uppercase prose-headings:tracking-tighter prose-headings:text-zinc-900 dark:prose-headings:text-white
                         prose-h3:text-2xl prose-h3:md:text-4xl prose-h3:mt-16 prose-h3:mb-8 prose-h3:border-l-4 prose-h3:border-accent prose-h3:pl-6
                         prose-p:text-zinc-600 dark:prose-p:text-zinc-400 prose-p:leading-relaxed prose-p:text-lg prose-p:font-medium prose-p:mb-8
                         prose-strong:text-accent prose-strong:font-black
                         prose-ul:list-none prose-ul:pl-0 prose-ul:my-10
                         prose-li:border-l prose-li:border-zinc-200 dark:prose-li:border-zinc-800 prose-li:pl-8 prose-li:py-4 prose-li:mb-2 prose-li:font-bold prose-li:uppercase prose-li:text-sm prose-li:tracking-wide prose-li:flex prose-li:items-center prose-li:gap-4 group"
              dangerouslySetInnerHTML={{ __html: post.content }} 
            />
          </article>

          {/* --- TACTICAL SIDEBAR --- */}
          <aside className="lg:col-span-4 space-y-10">
            
            {/* Warning / Status Box */}
            <div className="p-8 border-l-[6px] border-accent bg-zinc-50 dark:bg-zinc-900/40 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-2 opacity-5">
                <ShieldAlert size={80} />
              </div>
              <div className="flex items-center gap-3 mb-6 text-accent">
                <ShieldAlert size={20} className="animate-pulse" />
                <h4 className="text-[10px] font-black uppercase tracking-[0.3em]">Operational_Security</h4>
              </div>
              <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase leading-relaxed italic">
                This briefing contains high-threshold training protocols. Execute with precision. Failure to adhere to mechanical cues increases structural risk.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 gap-4">
              <button className="h-16 border border-accent/30 text-zinc-500 dark:text-zinc-400 hover:border-accent hover:text-accent transition-all font-black uppercase tracking-widest text-[10px] flex items-center justify-between px-8 group">
                Download_Protocol_PDF <Download size={16} className="group-hover:translate-y-1 transition-transform" />
              </button>
              
              <button className="h-16 bg-zinc-900 dark:bg-zinc-800 text-white hover:bg-accent hover:text-black transition-all font-black uppercase tracking-widest text-[10px] flex items-center justify-between px-8 group">
                Distribute_Intelligence <Share2 size={16} className="group-hover:rotate-12 transition-transform" />
              </button>
            </div>

            {/* Related/Quick Links (Optional) */}
            <div className="pt-10 border-t border-zinc-100 dark:border-zinc-900">
               <h5 className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-400 mb-6">Related_Directives</h5>
               <div className="space-y-4">
                 {blogData.filter(p => p.id !== post.id).slice(0, 3).map(related => (
                   <Link key={related.id} to={`/blog/${related.id}`} className="block group">
                      <p className="text-[9px] font-black text-accent uppercase mb-1 tracking-widest">{related.category}</p>
                      <h6 className="text-sm font-black uppercase italic tracking-tighter text-zinc-900 dark:text-zinc-300 group-hover:text-accent transition-colors">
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