import React, { useState } from 'react';
import { useTracker } from '../model/TrackerContext';
import { Camera, ArrowRightLeft, Calendar, Maximize2 } from 'lucide-react';

const PhotoGallery = () => {
  const { gallery } = useTracker();
  
  // Müqayisə üçün 2 şəkil seçimi (Default: İlk və Son)
  const [beforePhoto, setBeforePhoto] = useState(gallery[0]);
  const [afterPhoto, setAfterPhoto] = useState(gallery[gallery.length - 1]);
  
  // Slider mövqeyi (0-100%)
  const [sliderPosition, setSliderPosition] = useState(50);

  // Sürüşdürmə funksiyası
  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const percentage = (x / rect.width) * 100;
    setSliderPosition(percentage);
  };

  const handleTouchMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.touches[0].clientX - rect.left, rect.width));
    const percentage = (x / rect.width) * 100;
    setSliderPosition(percentage);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* 1. COMPARISON SLIDER ZONE */}
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <ArrowRightLeft size={18} className="text-neon-green" />
              BEFORE / AFTER COMPARISON
            </h3>
            <span className="text-[10px] text-zinc-500 font-mono uppercase">
              Interactive Slider
            </span>
          </div>

          {/* Slider Container */}
          <div 
            className="relative w-full aspect-[4/3] bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden cursor-col-resize select-none group"
            onMouseMove={handleMouseMove}
            onTouchMove={handleTouchMove}
          >
            {/* AFTER Image (Background) */}
            <img 
              src={afterPhoto.photoUrl} 
              alt="After" 
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-sm text-xs font-bold text-neon-green border border-neon-green/30">
              {afterPhoto.label} <span className="text-zinc-400">({afterPhoto.weight}kg)</span>
            </div>

            {/* BEFORE Image (Clipped on top) */}
            <div 
              className="absolute inset-0 w-full h-full overflow-hidden border-r-2 border-neon-green bg-zinc-900"
              style={{ width: `${sliderPosition}%` }}
            >
              <img 
                src={beforePhoto.photoUrl} 
                alt="Before" 
                className="absolute inset-0 w-full max-w-none h-full object-cover"
                // Burada şəklin enini containerin eninə bərabər edirik ki, "stretch" olmasın
                style={{ width: '100%' }} 
              />
              <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-sm text-xs font-bold text-white border border-white/20">
                {beforePhoto.label} <span className="text-zinc-400">({beforePhoto.weight}kg)</span>
              </div>
            </div>

            {/* Slider Handle (Ortadakı dairə) */}
            <div 
              className="absolute top-0 bottom-0 w-1 bg-transparent cursor-col-resize flex items-center justify-center"
              style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
            >
              <div className="w-8 h-8 rounded-full bg-neon-green flex items-center justify-center shadow-[0_0_15px_#D4F458] text-black">
                <ArrowRightLeft size={14} strokeWidth={3} />
              </div>
            </div>
          </div>
        </div>

        {/* 2. SELECTORS (Sağ tərəf) */}
        <div className="flex flex-col gap-6">
           {/* Select Before */}
           <div className="bg-zinc-900/30 border border-zinc-800 p-4 rounded-lg">
             <label className="text-[10px] text-zinc-500 font-bold uppercase mb-3 block">Left Image (Before)</label>
             <div className="grid grid-cols-2 gap-2">
               {gallery.map((photo) => (
                 <button
                   key={`before-${photo.id}`}
                   onClick={() => setBeforePhoto(photo)}
                   className={`relative aspect-square rounded-sm overflow-hidden border-2 transition-all ${
                     beforePhoto.id === photo.id ? 'border-neon-green opacity-100' : 'border-transparent opacity-50 hover:opacity-80'
                   }`}
                 >
                   <img src={photo.photoUrl} alt="" className="w-full h-full object-cover" />
                 </button>
               ))}
             </div>
           </div>

           {/* Select After */}
           <div className="bg-zinc-900/30 border border-zinc-800 p-4 rounded-lg">
             <label className="text-[10px] text-zinc-500 font-bold uppercase mb-3 block">Right Image (After)</label>
             <div className="grid grid-cols-2 gap-2">
               {gallery.map((photo) => (
                 <button
                   key={`after-${photo.id}`}
                   onClick={() => setAfterPhoto(photo)}
                   className={`relative aspect-square rounded-sm overflow-hidden border-2 transition-all ${
                     afterPhoto.id === photo.id ? 'border-neon-green opacity-100' : 'border-transparent opacity-50 hover:opacity-80'
                   }`}
                 >
                   <img src={photo.photoUrl} alt="" className="w-full h-full object-cover" />
                 </button>
               ))}
             </div>
           </div>
        </div>
      </div>

      {/* 3. FULL GALLERY GRID (Aşağı hissə) */}
      <div className="border-t border-zinc-800 pt-8">
         <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-6">
            <Camera size={18} className="text-zinc-500" />
            ALL UPLOADS TIMELINE
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {gallery.map((photo) => (
              <div key={photo.id} className="group relative aspect-[3/4] bg-zinc-900 rounded-lg overflow-hidden border border-zinc-800 hover:border-zinc-600 transition-all">
                <img src={photo.photoUrl} alt="" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                
                {/* Overlay Info */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                  <p className="text-white font-bold text-sm">{photo.label}</p>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-neon-green text-xs font-mono">{photo.weight}kg</span>
                    <span className="text-zinc-500 text-[10px] flex items-center gap-1">
                      <Calendar size={10} /> {photo.date}
                    </span>
                  </div>
                </div>

                {/* Hover Icon */}
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white cursor-pointer hover:bg-white/20">
                    <Maximize2 size={14} />
                  </div>
                </div>
              </div>
            ))}
            
            {/* Upload Placeholder */}
            <div className="aspect-[3/4] border-2 border-dashed border-zinc-800 rounded-lg flex flex-col items-center justify-center text-zinc-600 hover:border-neon-green/50 hover:text-neon-green hover:bg-neon-green/5 transition-all cursor-pointer">
              <Camera size={32} className="mb-2" />
              <span className="text-xs font-bold uppercase tracking-widest">Add New</span>
            </div>
          </div>
      </div>

    </div>
  );
};

export default PhotoGallery;