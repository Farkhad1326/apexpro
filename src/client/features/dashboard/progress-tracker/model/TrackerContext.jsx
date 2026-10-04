import React, { createContext, useContext, useState, useMemo } from 'react';
import { mockProgress } from '@/client/features/dashboard/progress-tracker/data/mockProgress';
import { toast } from 'react-hot-toast'; // Toast bildiriş üçün

const TrackerContext = createContext();

export const TrackerProvider = ({ children }) => {
  const [timeRange, setTimeRange] = useState('6M');
  const [activeMetric, setActiveMetric] = useState('weight');

  // --- 1. DATANI STATE-Ə ÇEVİRİRİK (Mutable olsun deyə) ---
  const [history, setHistory] = useState(mockProgress.weightHistory);
  const [stats, setStats] = useState(mockProgress.currentStats);
  
  // --- 2. YENİ DATA ƏLAVƏ ETMƏ FUNKSİYASI ---
  const addNewEntry = (newData) => {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

    // Yeni qeyd obyekti
    const newRecord = {
      date: today,
      weight: parseFloat(newData.weight),
      bodyFat: parseFloat(newData.bodyFat),
      muscleMass: stats.muscleMass, // Dəyişməyibsə köhnəni saxla
      note: "Manual Entry"
    };

    // 1. Tarixçəni yenilə (Qrafik üçün)
    setHistory(prev => [...prev, newRecord]);

    // 2. İndiki statistikanı yenilə (Kartlar üçün)
    setStats(prev => ({
      ...prev,
      weight: parseFloat(newData.weight),
      bodyFat: parseFloat(newData.bodyFat),
      date: today
    }));

    // 3. Uğurlu bildiriş
    toast.success("Metrics logged successfully!", {
      style: { background: '#09090b', border: '1px solid #22c55e', color: '#fff' }
    });
  };

  // --- Helperlər (Filter function) ---
  const filterDataByRange = (data, range) => {
    if (range === 'ALL') return data;
    const now = new Date();
    const cutoffDate = new Date(now);

    switch (range) {
      case '1M': cutoffDate.setMonth(now.getMonth() - 1); break;
      case '3M': cutoffDate.setMonth(now.getMonth() - 3); break;
      case '6M': cutoffDate.setMonth(now.getMonth() - 6); break;
      case '1Y': cutoffDate.setFullYear(now.getFullYear() - 1); break;
      default: return data;
    }
    return data.filter(item => new Date(item.date) >= cutoffDate);
  };

  // --- Derived Data ---
  // DİQQƏT: Artıq 'mockProgress.weightHistory' yox, 'history' state-ini istifadə edirik
  const filteredHistory = useMemo(() => {
    return filterDataByRange(history, timeRange);
  }, [timeRange, history]); // history dəyişəndə bu da yenilənəcək

  const filteredPerformance = useMemo(() => {
    return filterDataByRange(mockProgress.performance, timeRange);
  }, [timeRange]);

  const statsSummary = useMemo(() => {
    const start = history[0]; // İlk qeyd
    const current = stats;    // Son qeyd
    
    return {
      totalWeightLost: (start.weight - current.weight).toFixed(1),
      muscleGained: (current.muscleMass - start.muscleMass).toFixed(1),
      bfDrop: (start.bodyFat - current.bodyFat).toFixed(1),
      daysActive: "182"
    };
  }, [history, stats]);

  const value = {
    currentStats: stats, // State-dən gəlir
    measurements: mockProgress.measurements,
    gallery: mockProgress.gallery,
    heatmapData: mockProgress.activityHeatmap,
    
    chartData: filteredHistory, // State-dən gəlir
    performanceData: filteredPerformance,
    
    timeRange,
    setTimeRange,
    activeMetric,
    setActiveMetric,
    statsSummary,
    addNewEntry // <--- Bunu çölə ötürürük
  };

  return (
    <TrackerContext.Provider value={value}>
      {children}
    </TrackerContext.Provider>
  );
};

export const useTracker = () => {
  const context = useContext(TrackerContext);
  if (!context) {
    throw new Error('useTracker must be used within a TrackerProvider');
  }
  return context;
};