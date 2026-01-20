import React, { createContext, useContext, useState, useMemo } from 'react';
import { mockProgress } from '../data/mockProgress';

const TrackerContext = createContext();

export const TrackerProvider = ({ children }) => {
  // 1. State: İstifadəçinin seçdiyi vaxt aralığı (Default: 6 ay)
  const [timeRange, setTimeRange] = useState('6M'); // '1M', '3M', '6M', '1Y', 'ALL'
  
  // 2. State: Aktiv olan metrika (Default: Weight)
  const [activeMetric, setActiveMetric] = useState('weight');

  // 3. Helper: Datanı vaxta görə filtrələyən funksiya
  const filterDataByRange = (data, range) => {
    if (range === 'ALL') return data;

    const now = new Date(mockProgress.currentStats.date);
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

  // 4. Derived Data (Hesablanmış Data) - Performans üçün useMemo
  const filteredHistory = useMemo(() => {
    return filterDataByRange(mockProgress.weightHistory, timeRange);
  }, [timeRange]);

  const filteredPerformance = useMemo(() => {
    return filterDataByRange(mockProgress.performance, timeRange);
  }, [timeRange]);

  // 5. Total Dəyişim (Məs: Başlanğıcdan bəri nə qədər çəki atıb)
  const statsSummary = useMemo(() => {
    const start = mockProgress.weightHistory[0];
    const current = mockProgress.currentStats;
    
    return {
      totalWeightLost: (start.weight - current.weight).toFixed(1),
      muscleGained: (current.muscleMass - start.muscleMass).toFixed(1),
      bfDrop: (start.bodyFat - current.bodyFat).toFixed(1),
      daysActive: mockProgress.currentStats.hydrationLevel > 0 ? "182" : "0" // Təxmini gün
    };
  }, []);

  const value = {
    // Raw Data
    currentStats: mockProgress.currentStats,
    measurements: mockProgress.measurements,
    gallery: mockProgress.gallery,
    heatmapData: mockProgress.activityHeatmap,
    
    // Filtered Data (Qrafiklər üçün bunu işlədəcəyik)
    chartData: filteredHistory,
    performanceData: filteredPerformance,
    
    // Actions & State
    timeRange,
    setTimeRange,
    activeMetric,
    setActiveMetric,
    statsSummary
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