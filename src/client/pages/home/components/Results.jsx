import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Import images
import athlete1Before from '@shared/assets/images/results/athlete1-before.jpg';
import athlete1After from '@shared/assets/images/results/athlete1-after.jpg';
import athlete2Before from '@shared/assets/images/results/athlete2-before.jpg';
import athlete2After from '@shared/assets/images/results/athlete2-after.jpg';
import athlete3Before from '@shared/assets/images/results/athlete3-before.jpg';
import athlete3After from '@shared/assets/images/results/athlete3-after.jpg';
import athlete4Before from '@shared/assets/images/results/athlete4-before.jpg';
import athlete4After from '@shared/assets/images/results/athlete4-after.jpg';
import athlete5Before from '@shared/assets/images/results/athlete5-before.jpg';
import athlete5After from '@shared/assets/images/results/athlete5-after.jpg';
import athlete6Before from '@shared/assets/images/results/athlete6-before.jpg';
import athlete6After from '@shared/assets/images/results/athlete6-after.jpg';

// --- ANIMATED TITLE COMPONENT ---
const AnimatedTitle = ({ children, className }) => {
  return (
    <motion.h2
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-100px" }}
      variants={{
        hidden: { 
          opacity: 0, 
          y: 20, 
          filter: 'blur(10px)', 
          scale: 0.95 
        },
        visible: { 
          opacity: 1, 
          y: 0, 
          filter: 'blur(0px)', 
          scale: 1,
          transition: { 
            duration: 0.8, 
            ease: [0.16, 1, 0.3, 1] 
          } 
        }
      }}
      className={className}
    >
      {children}
    </motion.h2>
  );
};

const Results = () => {
  const athletesData = [
    {
      id: 1,
      name: 'Marcus Johnson',
      before: athlete1Before,
      after: athlete1After,
      stats: {
        weight: '95kg → 82kg',
        weightLoss: '-13kg',
        muscle: '+8kg',
        duration: '6 MONTHS'
      }
    },
    {
      id: 2,
      name: 'Sarah Williams',
      before: athlete2Before,
      after: athlete2After,
      stats: {
        weight: '72kg → 65kg',
        weightLoss: '-7kg',
        muscle: '+5kg',
        duration: '4 MONTHS'
      }
    },
    {
      id: 3,
      name: 'David Chen',
      before: athlete3Before,
      after: athlete3After,
      stats: {
        weight: '88kg → 76kg',
        weightLoss: '-12kg',
        muscle: '+10kg',
        duration: '5 MONTHS'
      }
    },
    {
      id: 4,
      name: 'Emma Davis',
      before: athlete4Before,
      after: athlete4After,
      stats: {
        weight: '78kg → 68kg',
        weightLoss: '-10kg',
        muscle: '+4kg',
        duration: '4 MONTHS'
      }
    },
    {
      id: 5,
      name: 'James Wilson',
      before: athlete5Before,
      after: athlete5After,
      stats: {
        weight: '92kg → 80kg',
        weightLoss: '-12kg',
        muscle: '+12kg',
        duration: '6 MONTHS'
      }
    },
    {
      id: 6,
      name: 'Alex Martinez',
      before: athlete6Before,
      after: athlete6After,
      stats: {
        weight: '65kg → 75kg',
        weightLoss: '+10kg',
        muscle: '+10kg',
        duration: '5 MONTHS'
      }
    }
  ];

  // ✅ RESPONSIVE WIDTH LOGIC
  const [cardWidth, setCardWidth] = useState(400); 
  const [offset, setOffset] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [showAfter, setShowAfter] = useState({});
  
  const animationRef = useRef(null);
  const cardGap = 24;
  const totalItemWidth = cardWidth + cardGap;
  const speed = 0.8;

  // Handle Resize for Responsiveness
  useEffect(() => {
    const handleResize = () => {
      setCardWidth(window.innerWidth < 768 ? 300 : 400);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const initialState = {};
    athletesData.forEach(athlete => {
      initialState[athlete.id] = false;
    });
    setShowAfter(initialState);
  }, []);

  useEffect(() => {
    if (!isPaused) {
      const animate = () => {
        setOffset(prev => {
          const newOffset = prev - speed;
          if (Math.abs(newOffset) >= totalItemWidth) {
            return newOffset + totalItemWidth;
          }
          return newOffset;
        });
        animationRef.current = requestAnimationFrame(animate);
      };
      animationRef.current = requestAnimationFrame(animate);
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPaused, totalItemWidth]);

  const handleCardHover = (athleteId, isHovering) => {
    setIsPaused(isHovering);
    setHoveredCard(isHovering ? athleteId : null);
    setShowAfter(prev => ({ ...prev, [athleteId]: isHovering }));
  };

  const infiniteCards = [...athletesData, ...athletesData, ...athletesData, ...athletesData];

  return (
    // ✅ NO BACKGROUND COLOR (Transparent)
    <section className="relative py-12 md:py-24 overflow-hidden">
      
      {/* ARXA FON İŞIĞI SİLİNDİ (Dynamic Background Glow removed) */}

      <div className="container mx-auto px-4 md:px-6 relative z-10">
        {/* Header */}
        <div className="text-center mb-16 md:mb-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-1.5 border border-[#D4F458] rounded-full bg-[#D4F458]/10 mb-6 md:mb-8"
          >
            <span className="w-2 h-2 rounded-full bg-[#D4F458] animate-pulse" />
            <span className="text-xs font-black text-[#D4F458] uppercase tracking-[0.2em]">
              Real Transformations
            </span>
          </motion.div>

          {/* Title */}
          <AnimatedTitle className="text-5xl md:text-8xl font-black italic uppercase leading-tight">
            {/* Outline Text Logic for Light/Dark Mode */}
            <span 
              className="block md:inline mr-2 md:mr-4 text-transparent transition-all duration-500 
              [-webkit-text-stroke:1px_black] dark:[-webkit-text-stroke:2px_white]"
              style={{ color: 'transparent' }}
            >
              PROVEN
            </span>
            <span className="text-[#D4F458]">RESULTS</span>
          </AnimatedTitle>
          
          <motion.p 
            initial={{ opacity: 0, filter: 'blur(5px)' }}
            whileInView={{ opacity: 1, filter: 'blur(0px)' }}
            viewport={{ once: true }}
            transition={{ delay: 0.3, duration: 0.8 }}
            className="mt-6 text-muted-foreground max-w-xl mx-auto text-base md:text-lg"
          >
            Elite precision training. Undeniable proof.
          </motion.p>
        </div>

        {/* Carousel */}
        <div className="relative w-full overflow-hidden -mx-4 md:mx-0">
          <div
            className="flex gap-6 pl-6"
            style={{
              transform: `translateX(${offset}px)`,
              width: 'max-content',
              transition: isPaused ? 'transform 0.3s ease-out' : 'none',
              willChange: 'transform'
            }}
          >
            {infiniteCards.map((athlete, index) => (
              <motion.div
                key={`${athlete.id}-${index}`}
                // KARTIN KÖLGƏSİ SİLİNDİ (shadow-2xl removed)
                className="relative flex-shrink-0 rounded-[2rem] overflow-hidden cursor-pointer group"
                style={{ 
                  width: cardWidth, 
                  height: window.innerWidth < 768 ? '450px' : '550px' 
                }}
                onMouseEnter={() => handleCardHover(athlete.id, true)}
                onMouseLeave={() => handleCardHover(athlete.id, false)}
                animate={{
                  scale: hoveredCard === athlete.id ? 1.02 : 1,
                }}
                transition={{ duration: 0.3 }}
              >
                {/* 1. Full Size Image Background */}
                <div className="absolute inset-0 bg-neutral-900">
                  <AnimatePresence mode="wait">
                    {!showAfter[athlete.id] ? (
                      <motion.img
                        key="before"
                        src={athlete.before}
                        alt="Before"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4 }}
                        className="w-full h-full object-cover grayscale-[30%]"
                      />
                    ) : (
                      <motion.img
                        key="after"
                        src={athlete.after}
                        alt="After"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4 }}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </AnimatePresence>
                  
                  {/* Image Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent opacity-90" />
                </div>

                {/* Tags (Top Left) */}
                <div className="absolute top-6 left-6 flex flex-col gap-2 z-20">
                    <AnimatePresence mode="wait">
                        {!showAfter[athlete.id] ? (
                            <motion.div 
                                key="tag-before"
                                initial={{ x: -20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                exit={{ x: -20, opacity: 0 }}
                                className="px-3 py-1 bg-white/10 backdrop-blur-md border border-white/20 text-white text-xs font-black uppercase italic tracking-wider rounded-md"
                            >
                                Before
                            </motion.div>
                        ) : (
                            <motion.div 
                                key="tag-after"
                                initial={{ x: -20, opacity: 0 }}
                                animate={{ x: 0, opacity: 1 }}
                                exit={{ x: -20, opacity: 0 }}
                                className="px-3 py-1 bg-[#D4F458] text-black text-xs font-black uppercase italic tracking-wider rounded-md shadow-[0_0_15px_rgba(212,244,88,0.5)]"
                            >
                                Result
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* 2. Glassmorphism Card Content (Bottom) */}
                <div className="absolute bottom-0 left-0 right-0 h-[30%] flex flex-col justify-end p-3 z-20">
                    
                    {/* The Glass Panel */}
                    <div className="w-full h-full bg-black/40 backdrop-blur-xl border-t border-white/10 rounded-[1.2rem] p-4 md:p-5 flex flex-col justify-between relative overflow-hidden group-hover:bg-black/50 transition-colors duration-300">
                        
                        {/* Decorative glow */}
                        <div className="absolute -top-10 -right-10 w-32 h-32 bg-[#D4F458]/20 blur-[50px] rounded-full pointer-events-none" />

                        {/* Name & Time */}
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <div className="h-0.5 w-6 bg-[#D4F458]" />
                                <span className="text-[#D4F458] text-[10px] font-bold uppercase tracking-widest">
                                    {athlete.stats.duration}
                                </span>
                            </div>
                            <h3 className="text-xl md:text-2xl font-black text-white italic uppercase tracking-tight truncate">
                                {athlete.name}
                            </h3>
                        </div>

                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 gap-2 mt-2">
                            <div className="bg-white/5 border border-white/5 rounded-lg p-2">
                                <p className="text-[9px] text-zinc-400 uppercase font-bold tracking-wider mb-0.5">Lost</p>
                                <p className="text-lg font-black text-white italic">{athlete.stats.weightLoss}</p>
                            </div>
                            <div className="bg-white/5 border border-white/5 rounded-lg p-2">
                                <p className="text-[9px] text-zinc-400 uppercase font-bold tracking-wider mb-0.5">Gained</p>
                                <p className="text-lg font-black text-[#D4F458] italic">{athlete.stats.muscle}</p>
                            </div>
                        </div>

                    </div>
                </div>

              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default Results;