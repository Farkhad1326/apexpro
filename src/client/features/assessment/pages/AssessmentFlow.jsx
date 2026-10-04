import React, { useEffect } from "react";
import { AssessmentProvider, useAssessment } from "@/client/features/assessment/model/AssessmentContext";

// Componentlərin importu
import { StepMetrics } from "@/client/features/assessment/components/StepMetrics";
import { StepGoals } from "@/client/features/assessment/components/StepGoals";
import { StepTargetRegion } from "@/client/features/assessment/components/StepTargetRegion"; 
import { StepLoader } from "@/client/features/assessment/components/StepLoader";
import { TeaserResult } from "@/client/features/assessment/components/TeaserResult";

/**
 * FlowContent - Addımların render olunmasını idarə edən daxili komponent.
 * useAssessment hook-unu istifadə etdiyi üçün Provider daxilində olmalıdır.
 */
const FlowContent = () => {
  const { step } = useAssessment();

  // Hər addım dəyişəndə səhifəni avtomatik yuxarı sürüşdürür (UX)
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  return (
    <div className="w-full relative z-10 py-10">
      {/* 1. Addım: Metriklər (Boy, Çəki, Cinsiyyət) 
      */}
      {step === 1 && <StepMetrics />}

      {/* 2. Addım: Məqsəd (Cut/Bulk) və Məkan (Ev/Zal) 
      */}
      {step === 2 && <StepGoals />}

      {/* 3. Addım: Hədəf Bölgələr (Atlet PNG üzərində seçim) 
      */}
      {step === 3 && <StepTargetRegion />}

      {/* 4. Addım: Taktiki AI Yüklənmə (Analiz animasiyası) 
      */}
      {step === 4 && <StepLoader />}

      {/* 5. Addım: Yekun Hesabat (BMI və Elite Qərarı) 
      */}
      {step === 5 && <TeaserResult />}

      {/* Taktiki Progress İndikatoru (Opsional) */}
      <div className="mt-12 flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((s) => (
          <div
            key={s}
            className={`h-1 rounded-full transition-all duration-500 ${
              s === step 
                ? "w-8 bg-accent" 
                : s < step 
                  ? "w-4 bg-accent/40" 
                  : "w-4 bg-muted"
            }`}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * AssessmentFlow - Əsas Səhifə (Page) komponenti.
 * Bütün sistemi AssessmentProvider ilə əhatə edir.
 */
const AssessmentFlow = () => {
  return (
    <AssessmentProvider>
      <div className="min-h-screen bg-background pt-24 pb-20 px-4 relative overflow-hidden flex items-center justify-center">
        
        {/* Taktiki Arxa Plan Elementləri */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-accent/5 blur-[120px] rounded-full pointer-events-none select-none" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-accent/5 blur-[100px] rounded-full pointer-events-none select-none" />

        {/* Dekorativ Grid Texture */}
        <div className="absolute inset-0 bg-[url('/assets/images/grid-texture.png')] opacity-[0.02] pointer-events-none select-none" />

        <div className="container max-w-5xl mx-auto relative z-10">
          <FlowContent />
        </div>
      </div>
    </AssessmentProvider>
  );
};

export default AssessmentFlow;