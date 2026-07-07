/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState } from "react";

const AssessmentContext = createContext();

export const useAssessment = () => useContext(AssessmentContext);

export const AssessmentProvider = ({ children }) => {
  const [step, setStep] = useState(1);
  const [data, setData] = useState({
    gender: "",
    height: "",
    weight: "",
    goal: "",
    location: "",
    targetRegions: [] // Yeni: Hədəf əzələ bölgələri
  });

  const updateData = (newData) => {
    setData((prev) => ({ ...prev, ...newData }));
  };

  const nextStep = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setStep((prev) => prev + 1);
  };

  const prevStep = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setStep((prev) => prev - 1);
  };

  return (
    <AssessmentContext.Provider value={{ step, data, updateData, nextStep, prevStep }}>
      {children}
    </AssessmentContext.Provider>
  );
};