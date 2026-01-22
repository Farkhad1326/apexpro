import React from "react";
import { ShoppingBag } from "lucide-react";

export default function StorePlans() {
  return (
    <div className="w-full">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-11 w-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
          <ShoppingBag className="text-accent" size={20} />
        </div>
        <div>
          <h1 className="text-2xl font-black tracking-tight">Store & Plans</h1>
          <p className="text-sm text-white/50">
            Dashboard daxilində store bölməsi
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-6">
        <p className="text-white/70">
          Burada dashboard üçün xüsusi “mini store” UI quracağıq.
        </p>

        <p className="mt-2 text-white/40 text-sm">
          (İndi sadəcə 404 fix edirik – sonra buranı store widgetlərinə çevirəcəyik.)
        </p>
      </div>
    </div>
  );
}
