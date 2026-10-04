import React, { useState } from 'react';
import { useTracker } from '@/client/features/dashboard/progress-tracker/model/TrackerContext';
import { Camera, ArrowRightLeft, Calendar, Maximize2 } from 'lucide-react';
import { useTranslation } from 'react-i18next'; // ✅ Tərcümə Hook-u

const PhotoGallery = () => {
  const { t } = useTranslation();
  const { gallery } = useTracker();
  
  // Müqayisə üçün 2 şəkil seçimi (Default: İlk və Son)
  const [beforePhoto, setBeforePhoto] = useState(gallery[0]);
  const [afterPhoto, setAfterPhoto] = useState(gallery[gallery.length - 1]);
  
  // Slider mövqeyi (0-100%)
  const [sliderPosition, setSliderPosition] = useState(50);

  // Sürüşdürmə funksiyaları
  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    setSliderPosition((x / rect.width) * 100);
  };

  const handleTouchMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.touches[0].clientX - rect.left, rect.width));
    setSliderPosition((x / rect.width) * 100);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* 1. COMPARISON SLIDER ZONE */}
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2 transition-colors">
              <ArrowRightLeft size={18} className="text-lime-600 dark:text-lime-400" />
              {t("dashboard.progress.gallery.comparison_title")}
            </h3>
            <span className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest">
              {t("dashboard.progress.gallery.slider_hint")}
            </span>
          </div>

          {/* Slider Container */}
          <div 
            className="relative w-full aspect-[4/3] bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden cursor-col-resize select-none group shadow-sm dark:shadow-none"
            onMouseMove={handleMouseMove}
            onTouchMove={handleTouchMove}
          >
            {/* AFTER Image (Background) */}
            <img 
              src={afterPhoto.photoUrl} 
              alt="After" 
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-bold text-lime-400 border border-lime-400/30">
              {t("dashboard.progress.gallery.after")}: {afterPhoto.label} <span className="text-zinc-300">({afterPhoto.weight}kg)</span>
            </div>

            {/* BEFORE Image (Clipped on top) */}
            <div 
              className="absolute inset-0 w-full h-full overflow-hidden border-r-2 border-lime-500 dark:border-lime-400"
              style={{ width: `${sliderPosition}%` }}
            >
              <img 
                src={beforePhoto.photoUrl} 
                alt="Before" 
                className="absolute inset-0 w-full max-w-none h-full object-cover"
                style={{ width: '100%' }} 
              />
              <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-bold text-white border border-white/20">
                {t("dashboard.progress.gallery.before")}: {beforePhoto.label} <span className="text-zinc-300">({beforePhoto.weight}kg)</span>
              </div>
            </div>

            {/* Slider Handle */}
            <div 
              className="absolute top-0 bottom-0 w-0.5 bg-transparent cursor-col-resize flex items-center justify-center pointer-events-none"
              style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
            >
              <div className="w-10 h-10 rounded-full bg-white dark:bg-lime-400 flex items-center justify-center shadow-lg dark:shadow-[0_0_15px_#D4F458] text-lime-600 dark:text-black border-2 border-lime-500 dark:border-transparent">
                <ArrowRightLeft size={16} strokeWidth={3} />
              </div>
            </div>
          </div>
        </div>

        {/* 2. SELECTORS (Right Side) */}
        <div className="flex flex-col gap-6">
            <div className="bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 p-4 rounded-2xl transition-colors">
              <label className="text-[10px] text-zinc-500 font-black uppercase mb-3 block tracking-widest">{t("dashboard.progress.gallery.select_left")}</label>
              <div className="grid grid-cols-2 gap-2">
                {gallery.map((photo) => (
                  <button
                    key={`before-${photo.id}`}
                    onClick={() => setBeforePhoto(photo)}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                      beforePhoto.id === photo.id ? 'border-lime-500 scale-95' : 'border-transparent opacity-50 hover:opacity-80'
                    }`}
                  >
                    <img src={photo.photoUrl} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-zinc-50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 p-4 rounded-2xl transition-colors">
              <label className="text-[10px] text-zinc-500 font-black uppercase mb-3 block tracking-widest">{t("dashboard.progress.gallery.select_right")}</label>
              <div className="grid grid-cols-2 gap-2">
                {gallery.map((photo) => (
                  <button
                    key={`after-${photo.id}`}
                    onClick={() => setAfterPhoto(photo)}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                      afterPhoto.id === photo.id ? 'border-lime-500 scale-95' : 'border-transparent opacity-50 hover:opacity-80'
                    }`}
                  >
                    <img src={photo.photoUrl} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
        </div>
      </div>

      {/* 3. FULL GALLERY GRID */}
      <div className="border-t border-zinc-200 dark:border-zinc-800 pt-8">
         <h3 className="text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2 mb-6 transition-colors">
            <Camera size={18} className="text-zinc-400 dark:text-zinc-600" />
            {t("dashboard.progress.gallery.all_uploads")}
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {gallery.map((photo) => (
              <div key={photo.id} className="group relative aspect-[3/4] bg-zinc-100 dark:bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 hover:border-lime-500 dark:hover:border-zinc-600 transition-all shadow-sm">
                <img src={photo.photoUrl} alt="" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                
                {/* Overlay Info */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                  <p className="text-white font-bold text-sm">{photo.label}</p>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-lime-400 text-xs font-mono">{photo.weight}kg</span>
                    <span className="text-zinc-400 text-[10px] flex items-center gap-1">
                      <Calendar size={10} /> {photo.date}
                    </span>
                  </div>
                </div>

                {/* Hover Icon */}
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white cursor-pointer hover:bg-white/20 transition-colors">
                    <Maximize2 size={14} />
                  </div>
                </div>
              </div>
            ))}
            
            {/* Upload Placeholder */}
            <div className="aspect-[3/4] border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl flex flex-col items-center justify-center text-zinc-400 hover:border-lime-500 dark:hover:border-lime-500 hover:text-lime-600 dark:hover:text-lime-400 hover:bg-lime-50 dark:hover:bg-lime-400/5 transition-all cursor-pointer group">
              <Camera size={32} className="mb-2 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-widest">{t("dashboard.progress.gallery.add_new")}</span>
            </div>
          </div>
      </div>

    </div>
  );
};

export default PhotoGallery;