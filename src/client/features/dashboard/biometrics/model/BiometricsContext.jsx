import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { useAuth } from "@/client/features/auth/model/AuthContext";
import { 
  BIOMETRICS_LS_KEY, 
  DEFAULT_BIOMETRICS, 
  ACTIVITY_MULTIPLIERS, 
  GOAL_ADJUSTMENTS 
} from "./biometrics.constants";

const BiometricsContext = createContext();

export const useBiometrics = () => useContext(BiometricsContext);

export const BiometricsProvider = ({ children }) => {
  const { user } = useAuth();
  
  // LocalStorage-dən oxuma və ya Default dəyərlər
  const [metrics, setMetrics] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`${BIOMETRICS_LS_KEY}_${user?.email}`);
      if (saved) return JSON.parse(saved);
    }
    return DEFAULT_BIOMETRICS;
  });

  // Məlumatlar dəyişəndə LocalStorage-ə yaz
  useEffect(() => {
    if (user?.email) {
      localStorage.setItem(`${BIOMETRICS_LS_KEY}_${user.email}`, JSON.stringify(metrics));
    }
  }, [metrics, user?.email]);

  const updateMetrics = (newMetrics) => {
    setMetrics(prev => ({ ...prev, ...newMetrics }));
  };

  // 🧬 MİFFLİN-ST JEOR ALQORİTMİ (Real-Time Hesablama)
  const analysis = useMemo(() => {
    const { weight, height, age, gender, activity, goal } = metrics;
    
    // 1. BMI Hesablanması
    const heightM = height / 100;
    const bmi = (weight / (heightM * heightM)).toFixed(1);
    let bmiStatus = "Normal";
    if (bmi < 18.5) bmiStatus = "Underweight";
    else if (bmi >= 25 && bmi < 29.9) bmiStatus = "Overweight";
    else if (bmi >= 30) bmiStatus = "Obese";

    // 2. BMR (Basal Metabolic Rate)
    let bmr = (10 * weight) + (6.25 * height) - (5 * age);
    bmr = gender === "Male" ? bmr + 5 : bmr - 161;

    // 3. TDEE (Total Daily Energy Expenditure)
    const multiplier = ACTIVITY_MULTIPLIERS[activity] || 1.2;
    const tdee = bmr * multiplier;

    // 4. Target Calories
    const adjustment = GOAL_ADJUSTMENTS[goal] || 0;
    const targetCalories = tdee + adjustment;

    // 5. Macro Split (Taktiki Bölünmə)
    const protein = weight * 2.2; // Hər kg üçün 2.2g Zülal
    const proteinCals = protein * 4;
    const fat = (targetCalories * 0.25) / 9; // Ümumi kalorinin 25%-i Yağ
    const fatCals = fat * 9;
    const carbs = (targetCalories - proteinCals - fatCals) / 4; // Qalanı Karbohidrat

    return {
      bmi: Number(bmi),
      bmiStatus,
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      calories: Math.round(targetCalories),
      macros: {
        protein: Math.round(protein),
        fat: Math.round(fat),
        carbs: Math.round(carbs)
      }
    };
  }, [metrics]);

  return (
    <BiometricsContext.Provider value={{ metrics, updateMetrics, analysis }}>
      {children}
    </BiometricsContext.Provider>
  );
};