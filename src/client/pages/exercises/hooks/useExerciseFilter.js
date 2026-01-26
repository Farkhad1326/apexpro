// client/pages/exercises/hooks/useExerciseFilter.js

import { useState, useMemo } from 'react';

export const useExerciseFilter = (initialExercises) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({
    bodyPart: "All",
    equipment: "All",
    mechanics: "All",
    difficulty: "All"
  });

  // Unique dəyərləri avtomatik datadan çıxarırıq (Filter menyusu üçün)
  const metaData = useMemo(() => {
    const bodyParts = [...new Set(initialExercises.map(ex => ex.bodyPart))];
    const equipment = [...new Set(initialExercises.flatMap(ex => ex.equipment.split(', ')))];
    
    return { bodyParts, equipment };
  }, [initialExercises]);

  // Əsas filtrləmə mühərriki
  const filteredExercises = useMemo(() => {
    return initialExercises.filter(ex => {
      const matchesSearch = ex.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesBodyPart = filters.bodyPart === "All" || ex.bodyPart === filters.bodyPart;
      const matchesEquipment = filters.equipment === "All" || ex.equipment.includes(filters.equipment);
      const matchesMechanics = filters.mechanics === "All" || ex.mechanics === filters.mechanics;
      const matchesDifficulty = filters.difficulty === "All" || ex.difficulty === filters.difficulty;
      
      return matchesSearch && matchesBodyPart && matchesEquipment && matchesMechanics && matchesDifficulty;
    });
  }, [initialExercises, searchTerm, filters]);

  const isFilterActive = searchTerm !== "" || 
    Object.values(filters).some(val => val !== "All");

  const resetFilters = () => {
    setSearchTerm("");
    setFilters({
      bodyPart: "All",
      equipment: "All",
      mechanics: "All",
      difficulty: "All"
    });
  };

  const updateFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  return {
    searchTerm,
    setSearchTerm,
    filters,
    updateFilter,
    filteredExercises,
    metaData,
    isFilterActive,
    resetFilters
  };
};