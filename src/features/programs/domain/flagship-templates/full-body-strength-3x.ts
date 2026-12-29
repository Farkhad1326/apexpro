import {
  durationPrescription,
  repPrescription,
  type FlagshipTemplate,
} from "@/features/programs/domain/flagship-templates/types";

const enName = "Full Body Strength 3x";
const enDescription =
  "A three-day full-body barbell strength template built around squatting, hinging, horizontal and vertical pressing, and rowing on non-consecutive days. Each session prioritizes one primary compound lift followed by balanced unilateral, upper-back, and core stability work for steady, repeatable progression.";

export const fullBodyStrength3x: FlagshipTemplate = {
  slug: "apexpro-full-body-strength-3x",
  title: enName,
  description: enDescription,
  objective: "strength",
  provenance:
    "APEXPRO Editorial Strength Team — evidence-based 3-day full-body linear and double-progression strength framework calibrated to the canonical 54-movement Exercise Atlas.",
  translations: {
    az: {
      name: "Tam Bədən Güc 3x",
      description:
        "Ardıcıl olmayan üç gündə çömbəlmə, çanaq bükülməsi, üfüqi və şaquli itələmə və çəkmə hərəkətləri üzərində qurulmuş tam bədən ştanq güc proqramı. Hər məşq bir əsas baza hərəkətinə fokuslanır və ardınca tarazlaşdırılmış təkayaqlı, kürək və gövdə sabitliyi tapşırıqları ilə davamlı irəliləyiş təmin edir.",
      audience:
        "Həftədə üç gün məşq etməklə əsas ştanq hərəkətlərində texnika və maksimum gücünü inkişaf etdirmək istəyən başlanğıcın yuxarı pilləsi və orta səviyyəli idmançılar.",
      limitations:
        "Ştanq dayağı, skamya, ştanq dəsti, qantellər, blok trenajoru və turnik olan tam təchizatlı zal tələb edir. Ağırlıqlar proqramda sabitlənməyib; şəxsi planınıza əlavə etdikdən sonra ehtiyat təkrar (RIR) hədəfinə uyğun yük seçin.",
      reviewNotes:
        "Hər üç məşq günü itələmə, çəkmə, diz və çanaq dominant hərəkətlər arasında yükü bərabər bölüşdürür. Əsas ştanq yanaşmaları texniki keyfiyyəti qorumaq üçün 2 RIR və 150–210 saniyə istirahət ilə planlaşdırılıb; bütün məşq istinadları APEXPRO Atlas izləmə qaydalarına uyğundur.",
    },
    en: {
      name: enName,
      description: enDescription,
      audience:
        "Novice-to-intermediate lifters training three non-consecutive days per week who want structured barbell strength progression without excessive session fatigue.",
      limitations:
        "Requires access to a squat rack, barbell, weight bench, dumbbells, cable station, and pull-up bar. Working loads are intentionally left unset so each lifter calibrates weight to the prescribed RIR target after adoption.",
      reviewNotes:
        "Weekly volume balances squat, hinge, horizontal and vertical push-pull patterns, and anti-extension/anti-rotation trunk work. Primary barbell sets use 2 RIR with 150–210 seconds rest to preserve bar speed and technical execution across all three sessions.",
    },
  },
  days: [
    {
      name: "Full Body A — Squat & Press Focus",
      nameAz: "Tam Bədən A — Çömbəlmə və İtələmə Fokuslu",
      exercises: [
        {
          exerciseSlug: "barbell-back-squat",
          prescription: repPrescription(4, 5, 6, 180, 2),
        },
        {
          exerciseSlug: "barbell-bench-press",
          prescription: repPrescription(4, 5, 6, 180, 2),
        },
        {
          exerciseSlug: "barbell-bent-over-row",
          prescription: repPrescription(3, 6, 8, 150, 2),
        },
        {
          exerciseSlug: "dumbbell-romanian-deadlift",
          prescription: repPrescription(3, 8, 10, 120, 2),
        },
        {
          exerciseSlug: "dumbbell-lateral-raise",
          prescription: repPrescription(3, 12, 15, 75, 2),
        },
        {
          exerciseSlug: "forearm-plank",
          prescription: durationPrescription(3, 45, 60),
        },
      ],
    },
    {
      name: "Full Body B — Hinge & Overhead Focus",
      nameAz: "Tam Bədən B — Çanaq Bükülməsi və Başüstü İtələmə",
      exercises: [
        {
          exerciseSlug: "conventional-deadlift",
          prescription: repPrescription(3, 4, 5, 210, 2),
        },
        {
          exerciseSlug: "barbell-overhead-press",
          prescription: repPrescription(4, 5, 6, 150, 2),
        },
        {
          exerciseSlug: "lat-pulldown",
          prescription: repPrescription(3, 8, 10, 120, 2),
        },
        {
          exerciseSlug: "incline-dumbbell-press",
          prescription: repPrescription(3, 8, 10, 120, 2),
        },
        {
          exerciseSlug: "ez-bar-biceps-curl",
          prescription: repPrescription(3, 10, 12, 75, 2),
        },
        {
          exerciseSlug: "cable-pallof-press",
          prescription: repPrescription(3, 10, 12, 60, 2),
        },
      ],
    },
    {
      name: "Full Body C — Power & Volume",
      nameAz: "Tam Bədən C — Güc və Həcm",
      exercises: [
        {
          exerciseSlug: "barbell-front-squat",
          prescription: repPrescription(4, 5, 7, 180, 2),
        },
        {
          exerciseSlug: "close-grip-bench-press",
          prescription: repPrescription(3, 6, 8, 150, 2),
        },
        {
          exerciseSlug: "pendlay-row",
          prescription: repPrescription(4, 5, 6, 150, 2),
        },
        {
          exerciseSlug: "bulgarian-split-squat",
          prescription: repPrescription(3, 8, 10, 120, 2),
        },
        {
          exerciseSlug: "cable-face-pull",
          prescription: repPrescription(3, 12, 15, 75, 2),
        },
        {
          exerciseSlug: "hanging-leg-raise",
          prescription: repPrescription(3, 8, 12, 75, 2),
        },
      ],
    },
  ],
};
