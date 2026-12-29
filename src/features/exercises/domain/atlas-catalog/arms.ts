import type { ExerciseInput } from "@/features/exercises/domain/catalog";
import {
  ATLAS_PROVENANCE_BASE,
  defineAtlasExercise,
} from "@/features/exercises/domain/atlas-catalog/taxonomy";

export const armsExercises: ExerciseInput[] = [
  defineAtlasExercise({
    code: "ez-bar-biceps-curl",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [
      { code: "biceps-brachii", role: "primary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["ez-bar"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Standing bilateral elbow flexion using a cambered EZ bar for ergonomic wrist alignment.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/Biceps/BBCurl",
    ],
    translations: {
      en: {
        name: "EZ-bar biceps curl",
        description:
          "A standing bilateral elbow flexion exercise using an angled EZ curl bar to load the biceps brachii heavily while reducing wrist and forearm supination stress. Keeping the upper arms anchored alongside the ribs ensures strict isolation.",
        instructions: [
          "Stand upright holding an EZ bar on the angled outer or inner grips with elbows tucked cleanly near your sides.",
          "Brace the abdominals and glutes to prevent torso sway.",
          "Curl the bar upward through elbow flexion until the biceps reach full contraction without swinging the elbows forward excessively.",
          "Lower the bar slowly under eccentric control to full elbow extension.",
        ],
        cautions:
          "Avoid leaning backward or using hip momentum to lift heavy loads; keep the wrists neutral rather than curling them inward.",
      },
      az: {
        name: "EZ-ştanqla bazu bükmə",
        description:
          "Əyri EZ-ştanqla ayaqüstə yerinə yetirilən bazu bükmə bilək və ön qol oynaqlarındakı gərginliyi azaldaraq bazu ikibaşlı əzələsini effektiv şəkildə yükləyir. Üst qolların gövdə yanında sabit qalması təmiz təcrid yaradır.",
        instructions: [
          "Dik durun, EZ-ştanqı əyri tutacaqlardan rahat enlikdə tutun və dirsəkləri gövdənin yanında sabit saxlayın.",
          "Gövdənin yellənməməsi üçün qarın və sağrı əzələlərini sıxın.",
          "Dirsəkləri irəli atmadan bazu ikibaşlı əzələsi tam yığılana qədər ştanqı yuxarı bükün.",
          "Qollar tam açılana qədər ştanqı yavaş və nəzarətli şəkildə geri endirin.",
        ],
        cautions:
          "Ağır çəkini qaldırmaq üçün beli arxaya əyməyin və bədən ətalətindən istifadə etməyin; biləkləri düz xətdə saxlayın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "incline-dumbbell-curl",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [
      { code: "biceps-brachii", role: "primary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["dumbbell", "weight-bench"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Shoulder-extended dumbbell elbow flexion emphasizing the long head of the biceps brachii.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/Biceps/DBInclineCurl",
    ],
    translations: {
      en: {
        name: "Incline dumbbell curl",
        description:
          "A seated curl performed on an inclined bench with the upper arms hanging slightly behind the torso to pre-stretch the long head of the biceps brachii. Back support removes torso momentum for crisp, lengthened-range tension.",
        instructions: [
          "Set a weight bench to roughly 45 to 60 degrees, sit back with your head and shoulders supported, and let the dumbbells hang straight down with palms forward.",
          "Keep the upper arms vertical and stationary beside the bench.",
          "Curl both dumbbells smoothly upward until the forearms approach the upper arms.",
          "Lower the weights slowly to full straight-arm extension to capture the full stretch.",
        ],
        cautions:
          "Choose a bench angle where the front of the shoulder feels comfortable; avoid letting the elbows drift far forward as fatigue sets in.",
      },
      az: {
        name: "Maili skamyada qantellə bazu bükmə",
        description:
          "Maili skamyada qolların gövdədən bir qədər arxada sərbəst asıldığı bu bazu bükmə bazu ikibaşlı əzələsinin uzun başını uzanmış vəziyyətdə güclü yükləyir. Kürək dayağı bədən ətalətini tam kəsir.",
        instructions: [
          "Skamyanı təxminən 45–60 dərəcə bucağa qurun, baş və kürəyi dayağa söykəyin, qantelləri ovuclar önə baxaraq aşağı sallayın.",
          "Üst qolları skamya yanında şaquli və hərəkətsiz saxlayın.",
          "Ön qollar üst qollara yaxınlaşana qədər hər iki qanteli rəvan şəkildə yuxarı bükün.",
          "Əzələnin tam uzanmasını hiss edərək qollar düzələnə qədər qantelləri yavaş geri endirin.",
        ],
        cautions:
          "Çiyin önündə dartılma ağrısı verməyən skamya bucağı seçin; yorulduqda dirsəkləri önə çəkməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "dumbbell-hammer-curl",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "single_joint",
    laterality: "alternating",
    muscles: [
      { code: "biceps-brachii", role: "primary" },
      { code: "forearms", role: "primary" },
    ],
    equipment: [["dumbbell"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Neutral-grip elbow flexion targeting the brachialis, brachioradialis, and biceps brachii.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/Brachioradialis/DBHammerCurl",
    ],
    translations: {
      en: {
        name: "Dumbbell hammer curl",
        description:
          "A neutral-grip alternating dumbbell curl that heavily recruits the brachioradialis, brachialis, and biceps brachii for complete elbow flexor and forearm strength. Neutral wrist positioning is comfortable for lifters sensitive to full supination.",
        instructions: [
          "Stand upright holding dumbbells at your sides with palms facing inward toward your thighs.",
          "Keep the upper arms quiet at your sides and curl one dumbbell upward while keeping the thumb pointing toward the shoulder.",
          "Squeeze briefly at the top without swinging the elbow forward.",
          "Lower the weight slowly to full extension, then repeat with the opposite arm.",
        ],
        cautions:
          "Avoid rocking the torso side to side during alternating repetitions and maintain a neutral wrist line from start to finish.",
      },
      az: {
        name: "Qantellə çəkic tutuşlu bazu bükmə",
        description:
          "Neytral (çəkic) tutuşla növbəli yerinə yetirilən qantel bazu bükməsi bazu ikibaşlı əzələsi ilə yanaşı ön qol əzələlərini güclü inkişaf etdirir. Neytral bilək mövqeyi bilək oynağı üçün son dərəcə rahatdır.",
        instructions: [
          "Dik durun və qantelləri ovuclar budlara baxacaq (neytral) tutuşla yanlarda saxlayın.",
          "Üst qolu sabit tutaraq baş barmaq çiyinə tərəf istiqamətlənməklə bir qanteli yuxarı bükün.",
          "Dirsəyi önə atmadan yuxarı nöqtədə qısa fasilə ilə əzələni sıxın.",
          "Qanteli yavaş tam aşağı endirin və eyni qayda ilə digər qolla davam edin.",
        ],
        cautions:
          "Növbəli təkrarlar zamanı gövdəni yanlara yelləməyin və bütün hərəkət boyu biləyi düz saxlayın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "cable-biceps-curl",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [
      { code: "biceps-brachii", role: "primary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["cable-machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Low-pulley constant-tension elbow flexion isolating the biceps brachii.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/Biceps/CBCurl",
    ],
    translations: {
      en: {
        name: "Cable biceps curl",
        description:
          "A standing low-pulley curl delivering smooth, constant resistance across the entire elbow flexion arc without dead zones at the top or bottom. Straight or cambered cable attachments let you customize wrist comfort.",
        instructions: [
          "Attach a straight or EZ handle to the lowest pulley, grasp it with an underhand grip, and step back slightly so the cable stays taut at the bottom.",
          "Stand tall with elbows tucked gently alongside the ribcage and shoulders relaxed down.",
          "Curl the handle upward smoothly toward shoulder height while keeping the upper arms anchored.",
          "Control the eccentric lowering until the elbows extend cleanly without letting the weight stack rest.",
        ],
        cautions:
          "Keep the torso steady rather than leaning backward to heave heavy stacks, and avoid flexing the wrists upward at peak contraction.",
      },
      az: {
        name: "Aşağı blokda bazu bükmə",
        description:
          "Aşağı blokda yerinə yetirilən bazu bükmə yuxarı və aşağı nöqtələrdə yük itkisi olmadan bütün dirsək bükülməsi boyunca fasiləsiz gərginlik yaradır. Düz və ya əyri tutacaqla bilək rahatlığı tənzimlənə bilər.",
        instructions: [
          "Düz və ya EZ tutacağını aşağı bloka taxın, alt tutuşla götürüb başlanğıcda kabel tarım olacaq qədər geri addım atın.",
          "Dik durun, çiyinləri aşağıda, dirsəkləri isə gövdənin yanında sabit saxlayın.",
          "Üst qolları tərpətmədən tutacağı çiyin səviyyəsinə doğru rəvan bükün.",
          "Yük lövhələrini dayandırmadan dirsəklər tam açılana qədər tutacağı yavaş geri buraxın.",
        ],
        cautions:
          "Ağır çəkini qaldırmaq üçün geriyə əyilməyin və yuxarı nöqtədə biləkləri daxilə qatlamayın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "close-grip-bench-press",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "triceps-brachii", role: "primary" },
      { code: "pectoralis-major", role: "secondary" },
      { code: "anterior-deltoid", role: "secondary" },
    ],
    equipment: [["barbell", "weight-bench", "squat-rack"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Narrow-grip compound barbell press prioritizing heavy triceps brachii elbow-extension strength.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/Triceps/BBCloseGripBenchPress",
    ],
    translations: {
      en: {
        name: "Close-grip barbell bench press",
        description:
          "A compound barbell press performed with a shoulder-width grip and tucked elbows that increases elbow flexion range to overload the triceps brachii alongside the pectorals. It builds heavy lockout strength that transfers directly to overhead and bench pressing.",
        instructions: [
          "Lie flat on the bench with shoulder blades retracted, grip the bar at roughly shoulder width with wrists straight, and unrack over the chest.",
          "Keep the elbows tucked close to the torso as you lower the bar smoothly to the lower sternum.",
          "Maintain vertical forearms directly under the bar at the bottom.",
          "Drive the bar back up forcefully to full elbow extension while keeping glutes and feet planted.",
        ],
        cautions:
          "Avoid placing the hands narrower than shoulder width, which can torque the wrists and elbows unnecessarily; always use safety arms or a spotter.",
      },
      az: {
        name: "Dar tutuşla skamyada ştanq jimi",
        description:
          "Çiyin enində tutuş və gövdəyə yaxın dirsəklərlə yerinə yetirilən bu kompleks ştanq jimi dirsək bükülməsini artıraraq trisepsi ağır çəkilərlə yükləyir. Həm sinə, həm də çiyin jimlərində yuxarı açılış gücünü artırır.",
        instructions: [
          "Düz skamyaya uzanıb kürək sümüklərini sabitləyin, qrifi təxminən çiyin enində düz biləklə tutub sinə üzərinə çıxarın.",
          "Dirsəkləri gövdəyə yaxın saxlayaraq ştanqı nəzarətlə aşağı döş xəttinə endirin.",
          "Aşağı nöqtədə ön qolların qrifin düz altında şaquli qaldığına diqqət edin.",
          "Çanağı və ayaqları sabit saxlayaraq ştanqı dirsəklər tam açılana qədər güclü şəkildə yuxarı itələyin.",
        ],
        cautions:
          "Bilək və dirsəklərə artıq dönmə yükü salmamaq üçün əlləri çiyin enindən çox dar qoymayın; ağır çəkidə qoruyucu dayaq və ya sığortalayıcıdan istifadə edin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "ez-bar-skull-crusher",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [
      { code: "triceps-brachii", role: "primary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["ez-bar", "weight-bench"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Supine elbow extension loading all three heads of the triceps through a deep stretch.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/Triceps/BBLyingTriExt",
    ],
    translations: {
      en: {
        name: "EZ-bar lying triceps extension",
        description:
          "A supine single-joint elbow extension performed with an EZ bar that heavily loads the long and lateral heads of the triceps brachii across a deep stretched range. Angled upper arms keep continuous tension even at lockout.",
        instructions: [
          "Lie flat on a bench holding an EZ bar with a narrow overhand grip above your chest, then angle the upper arms slightly back behind vertical.",
          "Keep the elbows pointed steadily upward and bend strictly at the elbows to lower the bar behind the forehead or top of the head.",
          "Pause briefly in the stretched bottom position without letting the elbows flare wide.",
          "Extend the elbows smoothly to press the bar back to the angled top position.",
        ],
        cautions:
          "Use controlled loads and clear the forehead carefully; if elbow tendon irritation occurs, angle the upper arms further back or switch to cable extensions.",
      },
      az: {
        name: "EZ-ştanqla uzanaraq fransız jimi",
        description:
          "Skamyada arxası üstə uzanaraq EZ-ştanqla yerinə yetirilən bu bir-oynaqlı hərəkət trisepsin uzun və yan başlarını dərin gərilmə diapazonunda güclü yükləyir. Üst qolların yüngül arxaya meylli olması yuxarıda da gərginliyi saxlayır.",
        instructions: [
          "Düz skamyaya uzanıb EZ-ştanqı dar üst tutuşla sinə üzərində qaldırın, sonra üst qolları şaqulidən bir az baş arxasına doğru meylləndirin.",
          "Dirsəkləri sabit saxlayaraq yalnız dirsək oynağını bükün və ştanqı alının üstündən və ya başın arxasına doğru endirin.",
          "Dirsəkləri yanlara açmadan aşağı gərilmə nöqtəsində qısa fasilə verin.",
          "Trisepsləri sıxaraq dirsəkləri rəvan şəkildə başlanğıc meylli vəziyyətə qədər açın.",
        ],
        cautions:
          "Hərəkəti tam nəzarətli çəki ilə yerinə yetirin və qrifi alın xəttindən ehtiyatla keçirin; dirsək vətərində həssaslıq varsa, yükü azaldın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "triceps-rope-pushdown",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [{ code: "triceps-brachii", role: "primary" }],
    equipment: [["cable-machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} High-pulley elbow extension isolating the lateral and medial heads of the triceps brachii.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/Triceps/CBPushdown",
    ],
    translations: {
      en: {
        name: "Cable rope triceps pushdown",
        description:
          "A high-pulley single-joint elbow extension using a rope attachment to isolate the triceps brachii with smooth, joint-friendly resistance. Spreading the rope slightly at the bottom achieves a clean peak contraction.",
        instructions: [
          "Attach a rope handle to a high pulley, stand tall with a slight forward hip hinge, and pin your upper arms snugly against your sides.",
          "Start with forearms slightly above parallel to the floor and wrists neutral.",
          "Extend the elbows smoothly downward until the arms are straight, drawing the rope ends slightly apart beside the thighs.",
          "Return the forearms slowly back up under control while keeping the elbows fixed in place.",
        ],
        cautions:
          "Avoid leaning over the rope with your bodyweight to push heavy stacks, and keep the shoulders down rather than rolling them forward.",
      },
      az: {
        name: "Yuxarı blokda kəndirlə triseps açma",
        description:
          "Yuxarı blokda kəndir tutacağı ilə yerinə yetirilən bu bir-oynaqlı hərəkət triseps əzələsini oynaqlar üçün təhlükəsiz, hamar gərginliklə təcrid edir. Aşağı nöqtədə kəndirin uclarını yüngül aralamaq tam yığılma yaradır.",
        instructions: [
          "Kəndir tutacağını yuxarı bloka taxın, gövdəni yüngül önə meylləndirin və üst qolları yanlara sıx sabitləyin.",
          "Ön qollar yerə paralel xətdən bir qədər yuxarıda və biləklər neytral vəziyyətdə başlayın.",
          "Qollar tam açılana qədər dirsəkləri aşağı uzadın və aşağı nöqtədə kəndirin uclarını budların yanında yüngülcə yanlara ayırın.",
          "Dirsəkləri yerindən tərpətmədən ön qolları yavaş-yavaş başlanğıc vəziyyətə qaytarın.",
        ],
        cautions:
          "Ağır çəkini itələmək üçün bədən çəkisi ilə kəndirin üstünə əyilməyin; çiyinləri aşağıda və sabit saxlayın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "overhead-cable-triceps-extension",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [{ code: "triceps-brachii", role: "primary" }],
    equipment: [["cable-machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Shoulder-flexed cable elbow extension emphasizing the long head of the triceps brachii at stretched lengths.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/Triceps/CBOverheadTriExt",
    ],
    translations: {
      en: {
        name: "Overhead cable triceps extension",
        description:
          "An overhead cable elbow extension performed facing away from the pulley to position the long head of the triceps brachii in a deeply stretched, mechanically advantageous length. Constant cable tension supports smooth joint loading.",
        instructions: [
          "Set a rope attachment to chest or low-pulley height, turn away from the machine into a staggered stance, and bring the rope behind your head.",
          "Brace the abdominals to keep the ribcage down and angle the upper arms steadily forward and upward.",
          "Extend the elbows smoothly forward and overhead until the arms straighten completely.",
          "Bend the elbows slowly under control until the forearms fold behind the head into a full stretch.",
        ],
        cautions:
          "Do not arch the lower back to counterbalance heavy cable pull, and keep the elbows aligned rather than letting them flare excessively outward.",
      },
      az: {
        name: "Blokda baş arxasından triseps açma",
        description:
          "Bloka arxa dönərək baş üzərindən yerinə yetirilən bu dirsək açma hərəkəti trisepsin uzun başını tam uzanmış vəziyyətdə effektiv şəkildə yükləyir. Fasiləsiz kabel gərginliyi dirsək oynağı üçün hamar trayektoriya yaradır.",
        instructions: [
          "Kəndir tutacağını sinə və ya aşağı blok səviyyəsinə qurun, trenajora arxa dönüb addımlı sabit duruş alın və kəndiri baş arxasına gətirin.",
          "Qabırğaları sabit saxlamaq üçün qarın əzələlərini sıxın, üst qolları irəli-yuxarı bucaqlı mövqedə sabitləyin.",
          "Qollar tam düzələnə qədər dirsəkləri irəli və yuxarı rəvan açın.",
          "Trisepsdə dərin gərilmə hiss edənə qədər dirsəkləri yavaş-yavaş baş arxasına doğru bükün.",
        ],
        cautions:
          "Kabelin əks dartmasına qarşı beli həddindən artıq əyməyin və dirsəklərin yanlara geniş dağılmasına yol verməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "barbell-wrist-curl",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [{ code: "forearms", role: "primary" }],
    equipment: [["barbell", "weight-bench"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Supported wrist flexion exercise isolating the forearm flexors and grip endurance.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/WristFlexors/BBWristCurl",
    ],
    translations: {
      en: {
        name: "Barbell wrist curl",
        description:
          "A forearm-supported single-joint wrist flexion exercise that directly strengthens the forearm flexors and supports grip endurance for heavy pulling lifts. Resting the forearms across a bench isolates wrist motion cleanly.",
        instructions: [
          "Sit beside or astride a flat bench, grip a light barbell with palms facing upward, and rest the backs of your forearms flat across the bench with wrists overhanging the edge.",
          "Allow the bar to roll slowly down toward the fingertips while extending the wrists under full control.",
          "Curl the fingers closed and flex the wrists upward smoothly toward the forearms.",
          "Pause briefly at the top contraction, then lower slowly without lifting the forearms off the bench.",
        ],
        cautions:
          "Use conservative loads and smooth tempo to avoid wrist or medial elbow tendon irritation; stop immediately if sharp tingling occurs in the wrist.",
      },
      az: {
        name: "Ştanqla bilək bükmə",
        description:
          "Skamya dayağı üzərində yerinə yetirilən bu bir-oynaqlı hərəkət ön qol bükücü əzələlərini birbaşa gücləndirir və ağır dartmalarda tutuş dözümlülüyünü artırır. Ön qolların sabitlənməsi yükü təmiz bilək hərəkətinə yönəldir.",
        instructions: [
          "Düz skamyanın yanında oturun, yüngül ştanqı ovuclar yuxarı baxacaq şəkildə tutub ön qolları skamyanın üstünə tam yerləşdirin, biləklər kənardan azad qalsın.",
          "Tam nəzarət altında biləkləri aşağı açaraq qrifi barmaq uclarına doğru yavaş diyirlədin.",
          "Barmaqları yığaraq biləkləri ön qollara doğru rəvan yuxarı bükün.",
          "Ön qolları skamyadan qaldırmadan yuxarıda qısa saxlayın və yavaş başlanğıc vəziyyətə qayıdın.",
        ],
        cautions:
          "Bilək və ya daxili dirsək vətərlərini yükləməmək üçün ölçülü çəki və sakit temp seçin; biləkdə kəskin narahatlıq olarsa, dərhal dayandırın.",
      },
    },
  }),
];
