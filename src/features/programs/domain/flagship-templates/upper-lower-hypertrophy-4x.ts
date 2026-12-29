import {
  repPrescription,
  type FlagshipTemplate,
} from "@/features/programs/domain/flagship-templates/types";

const enName = "Upper / Lower Hypertrophy 4x";
const enDescription =
  "A four-day upper/lower split hitting every major muscle group twice weekly through complementary horizontal, vertical, quad-dominant, and posterior-chain sessions. Compound lifts anchor mechanical tension while machine and cable accessories drive controlled hypertrophy volume.";

export const upperLowerHypertrophy4x: FlagshipTemplate = {
  slug: "apexpro-upper-lower-hypertrophy-4x",
  title: enName,
  description: enDescription,
  objective: "hypertrophy",
  provenance:
    "APEXPRO Editorial Hypertrophy Team — twice-weekly upper/lower muscle-growth template structured around balanced joint planes and double-progression targets from the canonical Exercise Atlas.",
  translations: {
    az: {
      name: "Yuxarı / Aşağı Hipertrofiya 4x",
      description:
        "Hər əsas əzələ qrupunu həftədə iki dəfə üfüqi, şaquli, kvadriseps və arxa zəncir yönümlü məşqlərlə hədəfləyən dördgünlük yuxarı/aşağı proqram. Baza hərəkətləri mexaniki gərginliyi təmin edir, trenajor və blok əlavələri isə nəzarətli əzələ böyüməsi həcmini tamamlayır.",
      audience:
        "Həftədə dörd məşq günü ayıraraq əzələ kütləsini bərabər şəkildə artırmaq və güc göstəricilərini qorumaq istəyən orta səviyyəli idmançılar.",
      limitations:
        "Ştanq, qantellər, blok trenajoru, ayaq presi, ayaq açma-bükülmə, sinə presi və arxa çiyin trenajorları olan kommersiya idman zalı üçün nəzərdə tutulub. Çəkilər istifadəçi tərəfindən fərdi RIR hədəflərinə uyğun təyin edilir.",
      reviewNotes:
        "Həftəlik yanaşma sayı sinə, kürək, çiyin, qollar, ön və arxa bud və baldırlar arasında 10–16 effektiv yanaşma aralığında tarazlanıb. İzolyasiya hərəkətləri 1 RIR, ağır baza hərəkətləri isə oynaq bərpasını qorumaq üçün 2 RIR ilə verilib.",
    },
    en: {
      name: enName,
      description: enDescription,
      audience:
        "Intermediate lifters training four days per week who want balanced muscular hypertrophy across upper and lower body with sustainable recovery between sessions.",
      limitations:
        "Designed for a full commercial gym with barbells, dumbbells, cable stack, leg press, leg curl/extension, chest press, and reverse pec deck machines. Loads remain unset so athletes scale resistance to their target RIR.",
      reviewNotes:
        "Weekly set volume distributes 10–16 hard sets per major muscle group across two distinct stimuli per region. Heavy compound movements stay at 2 RIR for recovery management while stable machine and cable accessories push to 1 RIR.",
    },
  },
  days: [
    {
      name: "Upper A — Horizontal Focus",
      nameAz: "Yuxarı Bədən A — Üfüqi Hərəkətlər",
      exercises: [
        {
          exerciseSlug: "barbell-bench-press",
          prescription: repPrescription(4, 6, 8, 150, 2),
        },
        {
          exerciseSlug: "seated-cable-row",
          prescription: repPrescription(4, 8, 10, 120, 2),
        },
        {
          exerciseSlug: "incline-dumbbell-press",
          prescription: repPrescription(3, 8, 12, 120, 2),
        },
        {
          exerciseSlug: "lat-pulldown",
          prescription: repPrescription(3, 8, 12, 120, 2),
        },
        {
          exerciseSlug: "dumbbell-lateral-raise",
          prescription: repPrescription(4, 12, 15, 75, 1),
        },
        {
          exerciseSlug: "triceps-rope-pushdown",
          prescription: repPrescription(3, 10, 14, 75, 1),
        },
        {
          exerciseSlug: "ez-bar-biceps-curl",
          prescription: repPrescription(3, 10, 12, 75, 1),
        },
      ],
    },
    {
      name: "Lower A — Quad Focus",
      nameAz: "Aşağı Bədən A — Kvadriseps Fokuslu",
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
      name: "Upper B — Vertical Focus",
      nameAz: "Yuxarı Bədən B — Şaquli Hərəkətlər",
      exercises: [
        {
          exerciseSlug: "barbell-overhead-press",
          prescription: repPrescription(4, 6, 8, 150, 2),
        },
        {
          exerciseSlug: "pull-up",
          prescription: repPrescription(3, 6, 10, 120, 2),
        },
        {
          exerciseSlug: "converging-chest-press-machine",
          prescription: repPrescription(3, 8, 12, 120, 1),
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
          exerciseSlug: "overhead-cable-triceps-extension",
          prescription: repPrescription(3, 10, 14, 75, 1),
        },
        {
          exerciseSlug: "dumbbell-hammer-curl",
          prescription: repPrescription(3, 10, 12, 75, 1),
        },
      ],
    },
    {
      name: "Lower B — Posterior Chain Focus",
      nameAz: "Aşağı Bədən B — Arxa Zəncir Fokuslu",
      exercises: [
        {
          exerciseSlug: "conventional-deadlift",
          prescription: repPrescription(3, 5, 6, 210, 2),
        },
        {
          exerciseSlug: "bulgarian-split-squat",
          prescription: repPrescription(3, 8, 10, 120, 2),
        },
        {
          exerciseSlug: "barbell-hip-thrust",
          prescription: repPrescription(3, 8, 12, 120, 2),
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
