/* eslint-disable no-unused-vars */
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';

const AnimatedTitle = ({ children, className }) => {
  return (
    <motion.h2
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-100px" }}
      variants={{
        hidden: { opacity: 0, y: 20, filter: 'blur(10px)' },
        visible: { 
          opacity: 1, 
          y: 0, 
          filter: 'blur(0px)', 
          transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } 
        }
      }}
      className={className}
    >
      {children}
    </motion.h2>
  );
};

const recentPosts = [
  {
    id: 1,
    title: "Post-Workout Nutrition: 5 Golden Rules",
    category: "Nutrition",
    date: "Oct 25, 2025",
    readTime: "5 min",
    image: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=800&auto=format&fit=crop"
  },
  {
    id: 2,
    title: "HIIT vs Steady Cardio: Which Burns Fat Faster?",
    category: "Training",
    date: "Oct 28, 2025",
    readTime: "7 min",
    image: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=800&auto=format&fit=crop"
  },
  {
    id: 3,
    title: "Sleep & Testosterone: The Hidden Link",
    category: "Recovery",
    date: "Nov 01, 2025",
    readTime: "6 min",
    image: "https://images.unsplash.com/photo-1511886929837-354d827aae26?q=80&w=800&auto=format&fit=crop"
  }
];

const LatestBlog = () => {
  return (
    <section className="py-16 md:py-24 overflow-hidden transition-colors duration-300">
      <div className="container mx-auto px-6">
        
        {/* Header Section: Stacked on mobile, side-by-side on md+ */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 md:mb-20 gap-8">
            <div className="space-y-4 md:space-y-6 max-w-4xl">
                {/* Badge Container */}
                <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    className="inline-flex items-center gap-2 px-4 py-1.5 border border-emerald-500/50 dark:border-[#D4F458] rounded-full bg-emerald-500/10 dark:bg-[#D4F458]/10"
                >
                    <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-[#D4F458] animate-pulse" />
                    <span className="text-[10px] md:text-xs font-black text-emerald-600 dark:text-[#D4F458] uppercase tracking-[0.2em]">
                        The Blog
                    </span>
                </motion.div>

                {/* Title Container: Optimized font sizes for each breakpoint */}
                <AnimatedTitle className="text-4xl sm:text-5xl md:text-6xl lg:text-8xl font-black italic uppercase leading-[0.9] tracking-tighter">
                    <span className="text-transparent [-webkit-text-stroke:1px_#1f2937] md:[-webkit-text-stroke:2px_#1f2937] dark:[-webkit-text-stroke:1px_white] dark:md:[-webkit-text-stroke:2px_white] block sm:inline mr-0 sm:mr-4">
                        LATEST
                    </span>
                    <span className="text-emerald-600 dark:text-[#D4F458] transition-colors">INSIGHTS</span>
                </AnimatedTitle>
            </div>

            {/* View All Button */}
            <Link to="/blog" className="w-full md:w-auto">
                <motion.button 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="group relative w-full md:w-auto px-8 py-4 bg-black dark:bg-white text-white dark:text-black rounded-xl font-black uppercase tracking-widest text-[11px] overflow-hidden shadow-2xl"
                >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                        View All Articles <ArrowRight size={16} />
                    </span>
                    <div className="absolute top-0 -left-[100%] w-[200%] h-full bg-gradient-to-r from-transparent via-white/20 dark:via-black/10 to-transparent skew-x-[-20deg] group-hover:translate-x-[200%] transition-transform duration-700 ease-in-out" />
                </motion.button>
            </Link>
        </div>

        {/* Blog Grid: Responsive column count */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-12 md:gap-x-8 lg:gap-x-10">
            {recentPosts.map((post, index) => (
                <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1, duration: 0.5 }}
                >
                    <Link to={`/blog`} className="group flex flex-col h-full cursor-pointer">
                        
                        {/* Image Container: Aspect ratio ensures visual consistency */}
                        <div className="relative aspect-[4/5] sm:aspect-video lg:aspect-[4/5] rounded-[2.5rem] overflow-hidden mb-8 border border-black/5 dark:border-white/10 shadow-lg">
                            <img 
                                src={post.image} 
                                alt={post.title} 
                                className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-1000 ease-out grayscale-[10%] group-hover:grayscale-0"
                            />
                            
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                            {/* Category Badge */}
                            <div className="absolute top-6 left-6">
                                <span className="bg-emerald-500 dark:bg-[#D4F458] text-black text-[9px] font-black uppercase px-4 py-2 rounded-lg tracking-[0.2em] shadow-2xl transition-colors">
                                    {post.category}
                                </span>
                            </div>

                            {/* Floating Arrow (Mobile: Visible, Desktop: Reveals on Hover) */}
                            <div className="absolute bottom-6 right-6 md:translate-y-12 md:opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 ease-out">
                                <div className="w-12 h-12 bg-white dark:bg-black rounded-full flex items-center justify-center shadow-2xl border border-white/20">
                                    <ArrowUpRight size={20} className="text-emerald-600 dark:text-[#D4F458]" />
                                </div>
                            </div>
                        </div>

                        {/* Content Area */}
                        <div className="flex flex-col flex-grow px-2">
                            {/* Meta Info */}
                            <div className="flex items-center gap-4 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] mb-4">
                                <span className="flex items-center gap-1.5 transition-colors">
                                    <Calendar size={12} className="text-emerald-600 dark:text-[#D4F458]" /> {post.date}
                                </span>
                                <span className="w-1 h-1 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                                <span className="flex items-center gap-1.5 transition-colors">
                                    <Clock size={12} className="text-emerald-600 dark:text-[#D4F458]" /> {post.readTime}
                                </span>
                            </div>

                            {/* Title with GymShark Typography */}
                            <h3 className="text-2xl md:text-3xl font-black italic uppercase leading-[1.1] text-zinc-950 dark:text-white mb-6 group-hover:text-emerald-600 dark:group-hover:text-[#D4F458] transition-colors duration-300">
                                {post.title}
                            </h3>

                            {/* Interactive Underline */}
                            <div className="w-12 h-1 bg-zinc-200 dark:bg-zinc-800 mt-auto group-hover:w-full group-hover:bg-emerald-600 dark:group-hover:bg-[#D4F458] transition-all duration-500" />
                        </div>
                    </Link>
                </motion.div>
            ))}
        </div>

      </div>
    </section>
  );
};

export default LatestBlog;