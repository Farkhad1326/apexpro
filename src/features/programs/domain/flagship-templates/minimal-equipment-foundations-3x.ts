import {
  distanceDurationPrescription,
  durationPrescription,
  repPrescription,
  type FlagshipTemplate,
} from "@/features/programs/domain/flagship-templates/types";

const enName = "Minimal Equipment Foundations 3x";
const enDescription =
  "A practical three-day general fitness template built around dumbbells, a pull-up bar, a resistance band, a basic bench, and bodyweight movements. It develops full-body strength, unilateral stability, grip conditioning, and trunk endurance without requiring barbell racks or cable machines.";

export const minimalEquipmentFoundations3x: FlagshipTemplate = {
  slug: "apexpro-minimal-foundations-3x",
  title: enName,
  description: enDescription,
  objective: "general_fitness",
  provenance:
    "APEXPRO Editorial Coaching Team — home and minimal-gear 3-day full-body foundation program combining loaded, bodyweight, band-assisted, timed core, and loaded carry tracking modes.",
  translations: {
    az: {
      name: "Minimal Avadanlıqla Təməl 3x",
      description:
        "Qantellər, turnik, müqavimət bandı, sadə skamya və bədən çəkisi hərəkətləri üzərində qurulmuş praktik üçgünlük ümumi fitnes proqramı. Ştanq dayağı və ya blok trenajoru olmadan tam bədən gücü, tarazlıq, tutma dayanıqlığı və gövdə dözümlülüyü inkişaf etdirir.",
      audience:
        "Ev şəraitində və ya məhdud avadanlıqlı zalda həftədə üç dəfə məşq edərək əsas hərəkət vərdişləri və ümumi fiziki forma qurmaq istəyən başlanğıc və yenidən başlayan idmançılar.",
      limitations:
        "Tənzimlənən qantellər, turnik, müqavimət bandı və bəzi itələmə-təkayaqlı hərəkətlər üçün sadə düz/maili skamya tələb edir. Qantel çəkisi və band dəstəyi fərdi olaraq proqram qəbul edildikdən sonra seçilir.",
      reviewNotes:
        "Proqram bütün əsas izləmə növlərini düzgün birləşdirir: yük-təkrar (qantel hərəkətləri), bədən çəkisi təkrarları, band dəstəkli turnik (assisted_reps), vaxt əsaslı gövdə sabitliyi (duration) və məsafə-müddətli fermer yürüşü (distance_duration). Bütün gücləndirmə yanaşmaları 2 RIR səviyyəsində təhlükəsizdir.",
    },
    en: {
      name: enName,
      description: enDescription,
      audience:
        "Beginners, returning lifters, and busy athletes training three days per week in a home gym or compact studio who want balanced strength, mobility, and work capacity.",
      limitations:
        "Requires adjustable dumbbells, a pull-up bar, a resistance band, and a basic flat or adjustable bench for pressing and split-squat support. Working dumbbell weights and band tension are chosen individually after adopting the template.",
      reviewNotes:
        "Exercises cover squatting, hinging, horizontal and vertical pushing/pulling, loaded carries, and isometric trunk bracing across load_reps, reps, assisted_reps, duration, and distance_duration tracking contracts with conservative 2 RIR targets.",
    },
  },
  days: [
    {
      name: "Foundation A",
      nameAz: "Təməl A",
      exercises: [
        {
          exerciseSlug: "goblet-squat",
          prescription: repPrescription(3, 8, 12, 120, 2),
        },
        {
          exerciseSlug: "push-up",
          prescription: repPrescription(3, 8, 15, 90, 2),
        },
        {
          exerciseSlug: "band-assisted-pull-up",
          prescription: repPrescription(3, 6, 10, 120, 2),
        },
        {
          exerciseSlug: "dumbbell-romanian-deadlift",
          prescription: repPrescription(3, 10, 12, 120, 2),
        },
        {
          exerciseSlug: "dumbbell-lateral-raise",
          prescription: repPrescription(3, 12, 15, 60, 2),
        },
        {
          exerciseSlug: "forearm-plank",
          prescription: durationPrescription(3, 40, 60),
        },
      ],
    },
    {
      name: "Foundation B",
      nameAz: "Təməl B",
      exercises: [
        {
          exerciseSlug: "bulgarian-split-squat",
          prescription: repPrescription(3, 8, 10, 120, 2),
        },
        {
          exerciseSlug: "dumbbell-bench-press",
          prescription: repPrescription(3, 8, 12, 120, 2),
        },
        {
          exerciseSlug: "pull-up",
          prescription: repPrescription(3, 5, 8, 120, 2),
        },
        {
          exerciseSlug: "arnold-press",
          prescription: repPrescription(3, 8, 12, 90, 2),
        },
        {
          exerciseSlug: "dumbbell-hammer-curl",
          prescription: repPrescription(3, 10, 12, 75, 2),
        },
        {
          exerciseSlug: "dead-bug",
          prescription: repPrescription(3, 10, 12, 60, 2),
        },
      ],
    },
    {
      name: "Foundation C",
      nameAz: "Təməl C",
      exercises: [
        {
          exerciseSlug: "bodyweight-squat",
          prescription: repPrescription(3, 15, 20, 75, 2),
        },
        {
          exerciseSlug: "incline-dumbbell-press",
          prescription: repPrescription(3, 8, 12, 120, 2),
        },
        {
          exerciseSlug: "dumbbell-romanian-deadlift",
          prescription: repPrescription(3, 10, 12, 120, 2),
        },
        {
          exerciseSlug: "dumbbell-farmers-carry",
          prescription: distanceDurationPrescription(3, 30, 45, 90),
        },
        {
          exerciseSlug: "side-plank",
          prescription: durationPrescription(3, 30, 45),
        },
      ],
    },
  ],
};
