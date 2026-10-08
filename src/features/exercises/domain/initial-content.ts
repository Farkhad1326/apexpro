import {
  emptyExercise,
  type ExerciseInput,
} from "@/features/exercises/domain/catalog";

// Original bilingual editorial candidates; source inspection is not human approval.
const translation = (
  name: string,
  description: string,
  instructions: string[],
  cautions: string,
) => ({ name, description, instructions, cautions, approved: false });
const candidate = (
  code: string,
  source: string,
  input: Partial<ExerciseInput>,
): ExerciseInput => ({
  ...emptyExercise(),
  code,
  slug: code,
  sources: [source],
  provenance:
    "APEXPRO Stage 3 editorial candidate, 2026-10-08. Original AZ/EN wording prepared after inspecting the linked technique reference. Muscle roles and tracking are practical editorial conventions, not measured activation or prescription. No clinical validation or native-language human approval is claimed. Requires staff review before publication.",
  ...input,
});
export const initialExercises: ExerciseInput[] = [
  candidate(
    "bodyweight-squat",
    "https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/",
    {
      muscles: [
        { code: "quadriceps", role: "primary" },
        { code: "gluteus-maximus", role: "primary" },
        { code: "abdominals", role: "secondary" },
      ],
      translations: {
        en: translation(
          "Bodyweight squat",
          "A squat using bodyweight, involving the knee and hip extensors.",
          [
            "Stand in a comfortable stance with your feet supported.",
            "Bend your knees and hips together to a controllable depth.",
            "Push through your feet to stand again.",
          ],
          "Adjust depth to your mobility and control. Avoid forcing a fixed stance or depth.",
        ),
        az: translation(
          "Bədən çəkisi ilə çömbəlmə",
          "Diz və bud-çanaq oynaqlarını açan əzələlərin iştirakı ilə bədən çəkisi hesabına çömbəlmə.",
          [
            "Ayaqlarınızı rahat məsafədə yerləşdirib yerə möhkəm dayayın.",
            "Dizləri və bud-çanaq oynaqlarını birlikdə bükərək nəzarət edə bildiyiniz dərinliyə enin.",
            "Ayaqlarınızla yerə təzyiq edərək yenidən qalxın.",
          ],
          "Dərinliyi hərəkətliliyinizə və nəzarətinizə uyğunlaşdırın. Məcburi duruşa və ya dərinliyə çalışmayın.",
        ),
      },
    },
  ),
  candidate(
    "push-up",
    "https://www.nasm.org/resource-center/exercise-library/push-up",
    {
      movement: "push",
      muscles: [
        { code: "pectoralis-major", role: "primary" },
        { code: "triceps-brachii", role: "primary" },
        { code: "anterior-deltoid", role: "secondary" },
        { code: "abdominals", role: "secondary" },
      ],
      translations: {
        en: translation(
          "Push-up",
          "A bodyweight press with the trunk held steady.",
          [
            "Support yourself on your hands and toes with your body aligned.",
            "Bend your elbows to lower your chest with control.",
            "Press the floor away to return.",
          ],
          "Choose a hand position and depth you can control. Use an easier variation if trunk position cannot be maintained.",
        ),
        az: translation(
          "Yerdən təkanvermə",
          "Gövdəni sabit saxlayaraq bədən çəkisi ilə yerinə yetirilən itələmə hərəkəti.",
          [
            "Əllərinizə və ayaq barmaqlarınıza söykənin, bədəni bir xətt üzrə saxlayın.",
            "Dirsəkləri bükərək sinəni nəzarətlə yerə yaxınlaşdırın.",
            "Əllərinizlə yerə təzyiq edib başlanğıc vəziyyətinə qayıdın.",
          ],
          "Əllərin mövqeyini və enmə dərinliyini nəzarətinizə uyğun seçin. Gövdəni sabit saxlamaq çətindirsə, daha asan variantdan istifadə edin.",
        ),
      },
    },
  ),
  candidate(
    "forearm-plank",
    "https://www.nasm.org/resource-center/exercise-library/plank",
    {
      movement: "trunk",
      mechanics: "isometric",
      tracking: "duration",
      optionalEquipment: ["mat"],
      muscles: [
        { code: "abdominals", role: "primary" },
        { code: "gluteus-maximus", role: "secondary" },
      ],
      translations: {
        en: translation(
          "Forearm plank",
          "An isometric trunk exercise resisting loss of body alignment.",
          [
            "Rest on your forearms and toes, with elbows beneath shoulders.",
            "Keep your trunk steady while breathing normally.",
            "End the hold before your position becomes uncontrolled.",
          ],
          "Avoid holding your breath. Reduce the challenge if your lower back sags.",
        ),
        az: translation(
          "Ön qollar üzərində plank",
          "Bədənin düz vəziyyətini qorumağa yönələn izometrik gövdə hərəkəti.",
          [
            "Dirsəklər çiyinlərin altında olmaqla ön qollara və ayaq barmaqlarına söykənin.",
            "Normal nəfəs alaraq gövdəni sabit saxlayın.",
            "Bədənin vəziyyətinə nəzarət itməzdən əvvəl hərəkəti bitirin.",
          ],
          "Nəfəsinizi saxlamayın. Beliniz aşağı sallanırsa, hərəkəti asanlaşdırın.",
        ),
      },
    },
  ),
  candidate(
    "dumbbell-romanian-deadlift",
    "https://www.nasm.org/resource-center/exercise-library/dumbbell-romanian-deadlift",
    {
      movement: "hinge",
      tracking: "load_reps",
      resistance: "external",
      equipment: [["dumbbell"]],
      muscles: [
        { code: "hamstrings", role: "primary" },
        { code: "gluteus-maximus", role: "primary" },
        { code: "spinal-extensors", role: "secondary" },
      ],
      translations: {
        en: translation(
          "Dumbbell Romanian deadlift",
          "A loaded hip hinge emphasizing the hip extensors. The intended setup uses a dumbbell in each hand.",
          [
            "Stand holding two dumbbells close to your thighs, knees slightly bent.",
            "Move your hips backward while lowering the weights near your legs.",
            "Extend your hips to stand, keeping the weights controlled.",
          ],
          "Stop the descent before spinal position changes or control is lost. Reaching the floor is not required.",
        ),
        az: translation(
          "Qantellə Rumın dartması",
          "Bud-çanaq oynaqlarını açan əzələlərə yönələn yüklü əyilmə hərəkəti. Hər əldə bir qantel tutulur.",
          [
            "Dizləri azca bükərək iki qanteli budlarınıza yaxın tutun.",
            "Çanağı geriyə apararaq qantelləri ayaqlara yaxın endirin.",
            "Yüklərə nəzarəti qoruyaraq bud-çanaq oynaqlarını açıb qalxın.",
          ],
          "Onurğanın vəziyyəti dəyişməzdən və nəzarət itmədən enməni dayandırın. Qantelləri yerə çatdırmaq tələb olunmur.",
        ),
      },
    },
  ),
  candidate(
    "band-assisted-pull-up",
    "https://www.nasm.org/resource-center/exercise-library/band-assisted-pull-up",
    {
      movement: "pull",
      tracking: "assisted_reps",
      resistance: "assisted",
      equipment: [["pull-up-bar", "resistance-band"]],
      muscles: [
        { code: "latissimus-dorsi", role: "primary" },
        { code: "biceps-brachii", role: "secondary" },
        { code: "scapular-retractors", role: "secondary" },
      ],
      translations: {
        en: translation(
          "Band-assisted pull-up",
          "A vertical pull with elastic assistance. Band assistance varies through the movement and is not equivalent to a fixed counterweight.",
          [
            "Secure a suitable band to a stable pull-up bar and enter its support carefully.",
            "Pull your body upward with control, avoiding swinging.",
            "Lower slowly and exit the band carefully.",
          ],
          "Inspect the band and attachment first. Elastic recoil and entry or exit require care; use qualified help if unfamiliar.",
        ),
        az: translation(
          "Rezin lentin köməyi ilə turnikdə dartınma",
          "Elastik köməklə şaquli dartınma. Lentin köməyi hərəkət boyu dəyişir və sabit əks çəkiyə bərabər deyil.",
          [
            "Uyğun lenti sabit turnikə bərkidib lentin dəstəyinə ehtiyatla yerləşin.",
            "Yellənmədən bədəni nəzarətlə yuxarı dartın.",
            "Yavaş enin və lentdən ehtiyatla çıxın.",
          ],
          "Əvvəlcə lenti və bərkidilməni yoxlayın. Lentin geri sıçramasına, giriş və çıxışa diqqət edin; təcrübəniz yoxdursa, mütəxəssisdən kömək alın.",
        ),
      },
    },
  ),
  candidate(
    "goblet-squat",
    "https://www.nasm.org/resource-center/exercise-library/goblet-squat",
    {
      tracking: "load_reps",
      resistance: "external",
      equipment: [["dumbbell"], ["kettlebell"]],
      muscles: [
        { code: "quadriceps", role: "primary" },
        { code: "gluteus-maximus", role: "primary" },
        { code: "abdominals", role: "secondary" },
      ],
      translations: {
        en: translation(
          "Goblet squat",
          "A squat holding one dumbbell or kettlebell in front of the chest.",
          [
            "Hold a manageable weight close to your chest in a comfortable stance.",
            "Bend your knees and hips while keeping your feet supported.",
            "Stand again, maintaining control of the weight.",
          ],
          "Choose a load you can securely hold. Adapt squat depth to your capabilities.",
        ),
        az: translation(
          "Sinə önündə yüklə çömbəlmə",
          "Bir qantel və ya giryanı sinə önündə tutaraq çömbəlmə.",
          [
            "Rahat duruşda idarə edə bildiyiniz yükü sinənizə yaxın tutun.",
            "Ayaqları yerə dayayaraq dizləri və bud-çanaq oynaqlarını bükün.",
            "Yükə nəzarəti qoruyaraq yenidən qalxın.",
          ],
          "Etibarlı tuta bildiyiniz yükü seçin. Çömbəlmə dərinliyini imkanlarınıza uyğunlaşdırın.",
        ),
      },
    },
  ),
];
