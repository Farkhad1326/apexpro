import React, { useState } from 'react';
import { X, Scale, Camera, Upload, Ruler, Save } from 'lucide-react';
import { Button } from '@/shared/ui/shared/button';
import { useTracker } from '../model/TrackerContext'; // Context-i çağırırıq

const LogEntryModal = ({ isOpen, onClose }) => {
  const { addNewEntry } = useTracker(); // Funksiyanı götürürük
  const [activeTab, setActiveTab] = useState('metrics');

  // FORM DATA STATE
  const [formData, setFormData] = useState({
    weight: '',
    bodyFat: '',
    chest: '',
    waist: '',
    arms: '',
    thighs: ''
  });

  if (!isOpen) return null;

  // Input dəyişəndə State-i yeniləyən funksiya
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // SAVE FUNKSİYASI
  const handleSave = () => {
    // Validasiya: Boşdursa icazə vermə
    if (!formData.weight || !formData.bodyFat) {
      alert("Please enter at least Weight and Body Fat!");
      return;
    }

    // Context-ə göndər
    addNewEntry(formData);
    
    // Formu təmizlə və bağla
    setFormData({ weight: '', bodyFat: '', chest: '', waist: '', arms: '', thighs: '' });
    onClose();
  };

  // Reusable Input Component (Yeniləndi: props qəbul edir)
  const MetricInput = ({ label, unit, placeholder, icon: Icon, name, value, onChange }) => (
    <div className="group">
      <label className="text-[10px] uppercase font-bold text-zinc-500 mb-1.5 flex items-center gap-1 group-focus-within:text-neon-green transition-colors">
        {Icon && <Icon size={12} />}
        {label}
      </label>
      <div className="relative">
        <input 
          type="number" 
          name={name}      // <--- Vacibdir
          value={value}    // <--- Vacibdir
          onChange={onChange} // <--- Vacibdir
          placeholder={placeholder}
          className="w-full bg-zinc-900/50 border border-zinc-800 rounded-sm py-2.5 px-3 pl-3 pr-8 text-sm font-mono text-white placeholder:text-zinc-700 focus:outline-none focus:border-neon-green/50 focus:ring-1 focus:ring-neon-green/50 transition-all"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-zinc-600">
          {unit}
        </span>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      {/* Modal Content */}
      <div className="relative w-full max-w-2xl bg-[#09090b] border border-zinc-800 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        
        {/* Header ... (Eyni qalır) */}
        <div className="flex items-center justify-between p-6 border-b border-white/5 bg-zinc-900/30">
          <div>
             <h2 className="text-xl font-black italic text-white tracking-tighter flex items-center gap-2">
              LOG_ENTRY <span className="text-neon-green text-xs not-italic font-normal px-2 py-0.5 border border-neon-green/30 bg-neon-green/10 rounded-full">v2.4</span>
            </h2>
            <p className="text-xs text-zinc-500 font-mono">Update system data & biometrics</p>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-500 hover:text-white rounded-full"><X size={20} /></button>
        </div>

        {/* Tabs ... (Eyni qalır) */}
        <div className="flex border-b border-white/5">
            {/* ... Tab düymələri eynidir ... */}
            <button onClick={() => setActiveTab('metrics')} className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all relative ${activeTab === 'metrics' ? 'text-white bg-white/5' : 'text-zinc-500'}`}>
                <Scale size={16} /> Body Metrics {activeTab === 'metrics' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-neon-green" />}
            </button>
            <button onClick={() => setActiveTab('visuals')} className={`flex-1 py-4 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all relative ${activeTab === 'visuals' ? 'text-white bg-white/5' : 'text-zinc-500'}`}>
                <Camera size={16} /> Visual Evidence {activeTab === 'visuals' && <div className="absolute bottom-0 left-0 w-full h-[2px] bg-neon-green" />}
            </button>
        </div>

        {/* Body */}
        <div className="p-8">
          {activeTab === 'metrics' ? (
            <div className="space-y-8">
              <div>
                <h3 className="text-xs font-bold text-white mb-4 flex items-center gap-2">
                  <span className="w-1 h-4 bg-neon-green rounded-sm"/> PRIMARY STATS
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <MetricInput 
                    label="Current Weight" unit="KG" placeholder="00.0" icon={Scale} 
                    name="weight" value={formData.weight} onChange={handleInputChange} 
                  />
                  <MetricInput 
                    label="Body Fat" unit="%" placeholder="00.0" icon={Scale} 
                    name="bodyFat" value={formData.bodyFat} onChange={handleInputChange} 
                  />
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-white mb-4 flex items-center gap-2">
                  <span className="w-1 h-4 bg-blue-500 rounded-sm"/> CIRCUMFERENCE MEASUREMENTS
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <MetricInput label="Chest" unit="CM" placeholder="0" icon={Ruler} name="chest" value={formData.chest} onChange={handleInputChange} />
                  <MetricInput label="Waist" unit="CM" placeholder="0" icon={Ruler} name="waist" value={formData.waist} onChange={handleInputChange} />
                  <MetricInput label="Arms (R)" unit="CM" placeholder="0" icon={Ruler} name="arms" value={formData.arms} onChange={handleInputChange} />
                  <MetricInput label="Thighs (R)" unit="CM" placeholder="0" icon={Ruler} name="thighs" value={formData.thighs} onChange={handleInputChange} />
                </div>
              </div>
            </div>
          ) : (
            // Visuals hissəsi hələlik eyni qalır
            <div className="text-center py-8">
                {/* ... Upload UI ... */}
                <p className="text-zinc-500">Visual upload logic coming soon...</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/5 bg-zinc-900/30 flex justify-end gap-3">
          <Button onClick={onClose} variant="outline" className="border-zinc-700 text-zinc-300">Cancel</Button>
          
          {/* SAVE DÜYMƏSİNİ QOŞDUQ */}
          <Button 
            onClick={handleSave} 
            className="bg-neon-green text-black hover:bg-neon-green/90 font-bold px-6"
          >
            <Save size={16} className="mr-2" />
            Save Entry
          </Button>
        </div>

      </div>
    </div>
  );
};

export default LogEntryModal;