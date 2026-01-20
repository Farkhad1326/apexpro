import React from 'react';
import { ShieldAlert, Info, Zap, Flame } from 'lucide-react';

const ProtocolRules = () => {
  const rules = [
    {
      icon: <Zap className="text-neon-green" size={20} />,
      title: "INTENSITY_LOCK",
      desc: "Hər seti limitlərinizə qədər itələyin. Texnikanı qoruyun, amma intensivliyi azaltmayın."
    },
    {
      icon: <Flame className="text-orange-500" size={20} />,
      title: "REST_CONTROL",
      desc: "Setlər arası istirahət vaxtına (adətən 60-90 saniyə) ciddi əməl edin."
    },
    {
      icon: <ShieldAlert className="text-blue-500" size={20} />,
      title: "SAFETY_FIRST",
      desc: "Ağır çəkilərdə mütləq köməkçi (spotter) və ya təhlükəsizlik dayaqlarından istifadə edin."
    }
  ];

  return (
    <section className="container mx-auto px-4 mt-20 mb-10">
      <h3 className="text-xl font-black italic mb-10 flex items-center gap-3 text-white tracking-widest uppercase">
        <span className="text-neon-green">/</span> Execution_Guidelines
      </h3>
      
      <div className="grid md:grid-cols-3 gap-6">
        {rules.map((rule, idx) => (
          <div key={idx} className="bg-zinc-900/30 border border-zinc-800 p-6 rounded-sm group hover:border-neon-green/30 transition-all">
            <div className="mb-4">{rule.icon}</div>
            <h4 className="text-sm font-black text-white mb-2 tracking-tighter uppercase">{rule.title}</h4>
            <p className="text-xs text-zinc-500 leading-relaxed font-light">{rule.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ProtocolRules;