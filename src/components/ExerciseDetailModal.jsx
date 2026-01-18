import React from 'react';
import { X, Play, Activity, Dumbbell, Target } from 'lucide-react';
import { Dialog, DialogContent } from "@/components/ui/shared/dialog";
import { Button } from "@/components/ui/shared/button";
import { Badge } from "@/components/ui/shared/badge";
import { ScrollArea } from "@/components/ui/shared/scroll-area";

const ExerciseDetailModal = ({ isOpen, onClose, exercise }) => {
  if (!exercise) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl p-0 bg-black border border-white/10 text-white overflow-hidden rounded-3xl">
        
        <div className="grid grid-cols-1 md:grid-cols-2 h-[80vh] md:h-[600px]">
          {/* SOL TƏRƏF - MEDIA (GIF/VIDEO) */}
          <div className="relative bg-zinc-900 flex items-center justify-center p-6 border-b md:border-b-0 md:border-r border-white/5">
            {exercise.gifUrl ? (
               <img 
                 src={exercise.gifUrl} 
                 alt={exercise.name} 
                 className="w-full h-auto max-h-[400px] object-contain mix-blend-screen opacity-90"
               />
            ) : (
               <div className="text-zinc-700 flex flex-col items-center">
                  <Play size={64} className="opacity-20 mb-4" />
                  <span className="text-xs font-mono uppercase">No Visual Data</span>
               </div>
            )}
            
            {/* Overlay Gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
            
            <div className="absolute bottom-6 left-6 right-6">
               <h2 className="text-3xl font-black uppercase italic tracking-tighter leading-none mb-2 text-white">
                 {exercise.name}
               </h2>
               <div className="flex flex-wrap gap-2">
                 <Badge className="bg-[#D4F458] text-black hover:bg-[#D4F458] font-bold">
                    {exercise.target}
                 </Badge>
                 <Badge variant="outline" className="text-zinc-400 border-zinc-700">
                    {exercise.equipment}
                 </Badge>
               </div>
            </div>
          </div>

          {/* SAĞ TƏRƏF - DETALLAR */}
          <div className="flex flex-col h-full bg-zinc-950/50">
             {/* Header */}
             <div className="p-6 border-b border-white/5 flex justify-between items-center">
                <div className="flex items-center gap-2 text-primary">
                   <Activity size={18} />
                   <span className="text-xs font-bold uppercase tracking-widest">Exercise Data</span>
                </div>
                <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-white/10">
                   <X size={20} />
                </Button>
             </div>

             {/* Content */}
             <ScrollArea className="flex-1 p-6">
                <div className="space-y-6">
                   
                   {/* Instructions */}
                   <div>
                      <h3 className="text-sm font-bold text-zinc-300 uppercase mb-3 flex items-center gap-2">
                        <Target size={16} className="text-[#D4F458]" /> Execution Protocol
                      </h3>
                      <div className="space-y-3">
                         {exercise.instructions?.map((step, idx) => (
                           <div key={idx} className="flex gap-3 text-sm text-zinc-400">
                              <span className="text-zinc-600 font-mono font-bold">0{idx + 1}</span>
                              <p className="leading-relaxed">{step}</p>
                           </div>
                         ))}
                      </div>
                   </div>

                   {/* Secondary Muscles */}
                   {exercise.secondaryMuscles?.length > 0 && (
                     <div>
                        <h3 className="text-sm font-bold text-zinc-300 uppercase mb-3 flex items-center gap-2">
                          <Dumbbell size={16} className="text-blue-400" /> Synergists
                        </h3>
                        <div className="flex flex-wrap gap-2">
                           {exercise.secondaryMuscles.map(m => (
                             <span key={m} className="px-3 py-1 rounded-md bg-zinc-900 border border-white/5 text-xs text-zinc-400 capitalize">
                               {m}
                             </span>
                           ))}
                        </div>
                     </div>
                   )}

                </div>
             </ScrollArea>

             {/* Footer Actions */}
             <div className="p-6 border-t border-white/5 bg-zinc-900/50">
                <Button className="w-full bg-primary text-black font-bold h-12 rounded-xl hover:bg-white transition-colors">
                   Add to Routine
                </Button>
             </div>
          </div>
        </div>

      </DialogContent>
    </Dialog>
  );
};

export default ExerciseDetailModal;