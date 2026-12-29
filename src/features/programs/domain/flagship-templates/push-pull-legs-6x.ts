import {
  repPrescription,
  type FlagshipTemplate,
} from "@/features/programs/domain/flagship-templates/types";

const enName = "Push / Pull / Legs 6x";
const enDescription =
  "A high-volume six-day Push, Pull, Legs rotation built with distinct A and B sessions so every muscle group receives two varied weekly stimuli. Pairing heavy free-weight openers with targeted cable and machine finishers maximizes hypertrophy while keeping individual workouts focused and efficient.";

export const pushPullLegs6x: FlagshipTemplate = {
  slug: "apexpro-push-pull-legs-6x",
  title: enName,
  description: enDescription,
  objective: "hypertrophy",
  provenance:
    "APEXPRO Editorial Hypertrophy Team — six-day Push/Pull/Legs high-volume hypertrophy architecture calibrated with distinct A/B movement angles across the canonical Exercise Atlas.",
  translations: {
    az: {
      name: "İtələmə / Çəkmə / Ayaqlar 6x",
      description:
        "Fərqli A və B günləri ilə qurulmuş altıgünlük yüksək həcmli İtələmə, Çəkmə və Ayaqlar proqramı. Hər əzələ qrupu həftədə iki dəfə müxtəlif bucaqlardan yüklənir; ağır sərbəst çəki hərəkətləri blok və trenajor tamamlamaları ilə birləşərək səmərəli hipertrofiya yaradır.",
      audience:
        "Həftədə altı məşq günü, kifayət qədər yuxu və qidalanma bərpası olan təcrübəli orta və irəli səviyyəli hipertrofiya idmançıları.",
      limitations:
        "Tam təchizatlı idman zalı (ştanq, qantellər, EZ-qrif, paralel qollar, bloklar, ayaq və arxa çiyin trenajorları) və yüksək bərpa intizamı tələb edir. Başlanğıc idmançılar üçün tövsiyə olunmur; yük seçimi şəxsi RIR hədəfinə əsaslanır.",
      reviewNotes:
        "A və B rotasiyaları sinə, kürək, çiyin, qol və ayaqlar üçün oynaq yüklənməsini şaxələndirir: məsələn, düz və maili ştanq itələmə, arxa və ön çömbəlmə, eləcə də şaquli və üfüqi çəkmələr növbələşir. Bütün yanaşmalar 1–2 RIR aralığında idarə olunur.",
    },
    en: {
      name: enName,
      description: enDescription,
      audience:
        "Experienced intermediate-to-advanced hypertrophy lifters with consistent sleep, nutrition, and capacity to recover from six focused training sessions per week.",
      limitations:
        "Requires full gym equipment including racks, barbells, EZ-bar, dip bars, cables, and lower-body machines. Not recommended for beginners; lifters should insert a rest day after each three-day cycle or deload every 5–6 weeks.",
      reviewNotes:
        "Alternating A and B rotations vary loading angles and axial stress across the week—pairing back squat with front squat, flat bench with incline barbell press, and bent-over row with Pendlay and chest-supported rows—all governed by 1–2 RIR targets.",
    },
  },
  days: [
    {
      name: "Push A",
      nameAz: "İtələmə A",
      exercises: [
        {
          exerciseSlug: "barbell-bench-press",
          prescription: repPrescription(4, 6, 8, 150, 2),
        },
        {
          exerciseSlug: "barbell-overhead-press",
          prescription: repPrescription(3, 6, 8, 150, 2),
        },
        {
          exerciseSlug: "incline-dumbbell-press",
          prescription: repPrescription(3, 8, 12, 120, 2),
        },
        {
          exerciseSlug: "cable-lateral-raise",
          prescription: repPrescription(4, 12, 15, 75, 1),
        },
        {
          exerciseSlug: "ez-bar-skull-crusher",
          prescription: repPrescription(3, 10, 12, 90, 1),
        },
        {
          exerciseSlug: "triceps-rope-pushdown",
          prescription: repPrescription(3, 12, 15, 75, 1),
        },
      ],
    },
    {
      name: "Pull A",
      nameAz: "Çəkmə A",
      exercises: [
        {
          exerciseSlug: "pull-up",
          prescription: repPrescription(4, 6, 10, 120, 2),
        },
        {
          exerciseSlug: "barbell-bent-over-row",
          prescription: repPrescription(4, 6, 8, 150, 2),
        },
        {
          exerciseSlug: "seated-cable-row",
          prescription: repPrescription(3, 10, 12, 120, 2),
        },
        {
          exerciseSlug: "cable-face-pull",
          prescription: repPrescription(3, 12, 15, 75, 1),
        },
        {
          exerciseSlug: "incline-dumbbell-curl",
          prescription: repPrescription(3, 10, 12, 75, 1),
        },
        {
          exerciseSlug: "dumbbell-hammer-curl",
          prescription: repPrescription(3, 10, 14, 75, 1),
        },
      ],
    },
    {
      name: "Legs A",
      nameAz: "Ayaqlar A",
      exercises: [
        {
          exerciseSlug: "barbell-back-squat",
          prescription: repPrescription(4, 6, 8, 180, 2),
        },
        {
          exerciseSlug: "barbell-romanian-deadlift",
          prescription: repPrescription(3, 8, 10, 150, 2),
        },
        {
          exerciseSlug: "leg-press",
          prescription: repPrescription(3, 10, 12, 120, 2),
        },
        {
          exerciseSlug: "seated-leg-curl",
          prescription: repPrescription(3, 10, 14, 90, 1),
        },
        {
          exerciseSlug: "standing-calf-raise",
          prescription: repPrescription(4, 10, 15, 75, 1),
        },
        {
          exerciseSlug: "cable-crunch",
          prescription: repPrescription(3, 12, 15, 60, 2),
        },
      ],
    },
    {
      name: "Push B",
      nameAz: "İtələmə B",
      exercises: [
        {
          exerciseSlug: "incline-barbell-bench-press",
          prescription: repPrescription(4, 6, 8, 150, 2),
        },
        {
          exerciseSlug: "seated-dumbbell-shoulder-press",
          prescription: repPrescription(3, 8, 10, 120, 2),
        },
        {
          exerciseSlug: "chest-dip",
          prescription: repPrescription(3, 8, 12, 120, 2),
        },
        {
          exerciseSlug: "cable-chest-fly",
          prescription: repPrescription(3, 12, 15, 75, 1),
        },
        {
          exerciseSlug: "dumbbell-lateral-raise",
          prescription: repPrescription(4, 12, 16, 75, 1),
        },
        {
          exerciseSlug: "overhead-cable-triceps-extension",
          prescription: repPrescription(3, 10, 14, 75, 1),
        },
      ],
    },
    {
      name: "Pull B",
      nameAz: "Çəkmə B",
      exercises: [
        {
          exerciseSlug: "lat-pulldown",
          prescription: repPrescription(4, 8, 10, 120, 2),
        },
        {
          exerciseSlug: "pendlay-row",
          prescription: repPrescription(4, 6, 8, 150, 2),
        },
        {
          exerciseSlug: "chest-supported-row",
          prescription: repPrescription(3, 10, 12, 120, 2),
        },
        {
          exerciseSlug: "reverse-pec-deck",
          prescription: repPrescription(3, 12, 16, 75, 1),
        },
        {
          exerciseSlug: "barbell-shrug",
          prescription: repPrescription(3, 10, 12, 90, 2),
        },
        {
          exerciseSlug: "cable-biceps-curl",
          prescription: repPrescription(3, 10, 14, 75, 1),
        },
      ],
    },
    {
      name: "Legs B",
      nameAz: "Ayaqlar B",
      exercises: [
        {
          exerciseSlug: "barbell-front-squat",
          prescription: repPrescription(4, 6, 8, 180, 2),
        },
        {
          exerciseSlug: "barbell-hip-thrust",
          prescription: repPrescription(4, 8, 12, 120, 2),
        },
        {
          exerciseSlug: "bulgarian-split-squat",
          prescription: repPrescription(3, 8, 10, 120, 2),
        },
        {
          exerciseSlug: "leg-extension",
          prescription: repPrescription(3, 12, 15, 90, 1),
        },
        {
          exerciseSlug: "standing-calf-raise",
          prescription: repPrescription(4, 12, 15, 75, 1),
        },
        {
          exerciseSlug: "hanging-leg-raise",
          prescription: repPrescription(3, 10, 14, 75, 2),
        },
      ],
    },
  ],
};
