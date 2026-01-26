// client/pages/exercises/lib/helpers.js

/**
 * Hərəkətin çətinlik dərəcəsinə görə Cyber Lime sistem rənglərini qaytarır.
 */
export const getDifficultyStyles = (difficulty) => {
  switch (difficulty) {
    case "Beginner":
      return "bg-emerald-500 text-white shadow-[0_0_10px_rgba(16,185,129,0.3)]";
    case "Intermediate":
      return "bg-[#D4F458] text-black shadow-[0_0_10px_rgba(212,244,88,0.4)]";
    case "Advanced":
      return "bg-red-600 text-white shadow-[0_0_10px_rgba(220,38,38,0.3)]";
    default:
      return "bg-zinc-500 text-white";
  }
};

/**
 * Uzun avadanlıq siyahılarını (məs: "Barbell, Bench, Rack") qısaldır.
 */
export const formatEquipment = (equipment) => {
  if (!equipment) return "N/A";
  const items = equipment.split(', ');
  return items.length > 1 ? `${items[0]} +${items.length - 1}` : items[0];
};

/**
 * Body part-lar üçün texniki kodlar yaradır.
 */
export const getBodyPartCode = (part) => {
  const codes = {
    "Chest": "CH-01",
    "Back": "BK-02",
    "Legs": "LG-03",
    "Shoulders": "SH-04",
    "Arms": "AM-05",
    "Core": "CR-06",
    "Cardio": "CD-07"
  };
  return codes[part] || "UX-00";
};