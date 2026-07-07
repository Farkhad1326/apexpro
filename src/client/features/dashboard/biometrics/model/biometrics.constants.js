export const BIOMETRICS_LS_KEY = "apexpro.biometrics.v1";

// Fəaliyyət Səviyyəsi (Activity Multipliers)
export const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,      // Passiv (Masa arxası iş)
  light: 1.375,        // Həftədə 1-3 gün yüngül məşq
  moderate: 1.55,      // Həftədə 3-5 gün orta məşq
  active: 1.725,       // Həftədə 6-7 gün ağır məşq
  athlete: 1.9         // Gündə 2 dəfə professional məşq
};

// Hədəfə görə kalori adaptasiyası
export const GOAL_ADJUSTMENTS = {
  cut: -500,           // Yağ yandırmaq
  maintain: 0,         // Çəkini saxlamaq
  bulk: 500,           // Əzələ yığmaq
  recomp: -200         // Yüngül defisitlə əzələ yığmaq (Taktiki)
};

// Default (Boş) Datalar
export const DEFAULT_BIOMETRICS = {
  age: 25,
  gender: "Male",
  height: 180,
  weight: 80,
  activity: "moderate",
  goal: "recomp",
};