import type { ExerciseInput } from "@/features/exercises/domain/catalog";
import {
  ATLAS_PROVENANCE_BASE,
  defineAtlasExercise,
} from "@/features/exercises/domain/atlas-catalog/taxonomy";

export const legsExercises: ExerciseInput[] = [
  defineAtlasExercise({
    code: "barbell-back-squat",
    tracking: "load_reps",
    resistance: "external",
    movement: "squat",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "quadriceps", role: "primary" },
      { code: "gluteus-maximus", role: "primary" },
      { code: "hip-adductors", role: "secondary" },
      { code: "spinal-extensors", role: "secondary" },
      { code: "abdominals", role: "secondary" },
    ],
    equipment: [["barbell", "squat-rack"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Primary bilateral lower-body strength movement loaded across the upper back.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/Quadriceps/BBSquat",
    ],
    translations: {
      en: {
        name: "Barbell back squat",
        description:
          "A foundational bilateral compound squat performed with a barbell secured across the upper back to develop maximal leg, glute, and trunk strength. Coordinated hip and knee flexion maintains a balanced bar path directly over the midfoot.",
        instructions: [
          "Set the barbell in the squat rack at upper-chest height, position the bar securely across the upper traps, and step back into a balanced shoulder-width stance.",
          "Take a braced breath into the abdomen, keep your chest proud, and bend hips and knees simultaneously.",
          "Descend smoothly until thighs reach at least parallel or your deepest controlled neutral-spine position, tracking knees in line with the toes.",
          "Drive through the entire foot to stand tall, keeping the bar path centered over the midfoot.",
        ],
        cautions:
          "Always set safety pins inside the squat rack before heavy sets, avoid caving the knees inward under load, and never sacrifice lumbar neutrality for extra depth.",
      },
      az: {
        name: "Çiyinlərdə ştanqla çömbəlmə",
        description:
          "Yuxarı kürək üzərində yerləşdirilmiş ştanqla yerinə yetirilən bu əsas kompleks çömbəlmə ayaq, sağrı və gövdə gücünü ən yüksək səviyyədə inkişaf etdirir. Bud-çanaq və diz oynaqlarının sinxron bükülməsi ştanqı pəncə mərkəzi üzərində sabit saxlayır.",
        instructions: [
          "Ştanqı dayaqda yuxarı sinə səviyyəsinə quraşdırın, qrifi üst trapesiya əzələlərinə etibarlı yerləşdirib geri addım ataraq çiyin enində duruş alın.",
          "Qarına möhkəm nəfəs alıb gövdəni sabitləyin, sinəni açıq saxlayaraq çanağı və dizləri eyni anda bükün.",
          "Dizləri pəncə istiqamətində saxlayaraq budlar yerə paralel olana və ya onurğanı neytral qoruya bildiyiniz dərinliyə enin.",
          "Ayaq pəncəsinin tam səthi ilə yerə təzyiq edərək ştanqı düz şaquli xətt üzrə yuxarı qaldırın.",
        ],
        cautions:
          "Ağır yanaşmalardan əvvəl dayaqda qoruyucu təhlükəsizlik çubuqlarını mütləq quraşdırın; dizlərin içəri yığılmasına və dərinlik naminə belin yuvarlaqlaşmasına yol verməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "barbell-front-squat",
    tracking: "load_reps",
    resistance: "external",
    movement: "squat",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "quadriceps", role: "primary" },
      { code: "gluteus-maximus", role: "secondary" },
      { code: "abdominals", role: "secondary" },
      { code: "spinal-extensors", role: "secondary" },
    ],
    equipment: [["barbell", "squat-rack"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Anterior-loaded barbell squat emphasizing knee extension and upright thoracic posture.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/Quadriceps/BBFrontSquat",
    ],
    translations: {
      en: {
        name: "Barbell front squat",
        description:
          "An anterior-loaded barbell squat held across the front deltoids that encourages an upright torso and places high mechanical emphasis on the quadriceps and upper-back extensors. High elbows keep the bar balanced cleanly over the center of mass.",
        instructions: [
          "Rest the bar across the front of the deltoids using a clean rack grip or crossed-arm grip, lifting the elbows high to create a stable shelf.",
          "Step back from the squat rack into a comfortable stance with toes slightly turned out and brace the torso upright.",
          "Squat straight down between the hips while keeping the elbows elevated and heels planted firmly.",
          "Drive upward with elbows leading to prevent the chest from pitching forward.",
        ],
        cautions:
          "Use rack safety arms and avoid forcing a painful wrist position; switch to a crossed-arm or strap-assisted front rack if wrist mobility is limited.",
      },
      az: {
        name: "Ön tərəfdə ştanqla çömbəlmə",
        description:
          "Ştanqın ön deltayabənzər əzələlər üzərində saxlandığı bu çömbəlmə gövdənin daha dik qalmasını təmin edir və yükü əsasən budun dördbaşlı əzələsinə yönəldir. Dirsəklərin yuxarıda tutulması ştanqın sürüşməsinin qarşısını alır.",
        instructions: [
          "Qrifi klassik ön tutuşla və ya çarpaz qollarla ön çiyinlər üzərinə yerləşdirin, dirsəkləri yuxarı qaldıraraq sabit dayaq yaradın.",
          "Dayaqdan geri addım atın, ayaq pəncələrini yüngülcə xaricə çevirin və gövdəni dik sabitləyin.",
          "Dirsəkləri yuxarıda, dabanları isə yerə möhkəm basılı saxlayaraq dik trayektoriya ilə aşağı enin.",
          "Gövdənin önə əyilməməsi üçün dirsəkləri yuxarı istiqamətləndirərək güclü şəkildə ayağa qalxın.",
        ],
        cautions:
          "Dayaqda qoruyucu çubuqlardan istifadə edin; bilək elastikliyi kifayət etmirsə, biləkləri zorlamadan çarpaz qol tutuşunu seçin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "goblet-squat",
    tracking: "load_reps",
    resistance: "external",
    movement: "squat",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "quadriceps", role: "primary" },
      { code: "gluteus-maximus", role: "primary" },
      { code: "abdominals", role: "secondary" },
      { code: "hip-adductors", role: "secondary" },
    ],
    equipment: [["dumbbell"], ["kettlebell"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Front-counterbalanced squat accessible for all skill levels with strong trunk-bracing feedback.`,
    sources: [
      "https://www.nasm.org/resource-center/exercise-library/goblet-squat",
      "https://www.acefitness.org/resources/everyone/exercise-library/",
    ],
    translations: {
      en: {
        name: "Goblet squat",
        description:
          "A front-loaded squat holding a single dumbbell or kettlebell at chest height that naturally counterbalances the torso and promotes deep, upright squat mechanics. It develops quadriceps, glute, and anterior core strength safely.",
        instructions: [
          "Hold a dumbbell vertically by one head or a kettlebell by its horns close to the sternum with elbows tucked downward.",
          "Stand with feet slightly wider than shoulder width and toes angled outward comfortably.",
          "Lower the hips smoothly between the knees while keeping your chest lifted and heels grounded.",
          "Push evenly through both feet to stand tall without letting the weight pull your shoulders forward.",
        ],
        cautions:
          "Select a load you can keep tightly against the chest without rounding the upper back, and descend only to a depth where your spine stays neutral.",
      },
      az: {
        name: "Sinə önündə yüklə çömbəlmə",
        description:
          "Sinə önündə bir qantel və ya girya tutularaq yerinə yetirilən çömbəlmə gövdəni tarazlayır və dik, dərin texnikanın mənimsənilməsini asanlaşdırır. Budun dördbaşlı əzələsi, sağrı və qarın sabitliyini təhlükəsiz inkişaf etdirir.",
        instructions: [
          "Bir qanteli şaquli şəkildə başlığından və ya giryanı tutacaqlarından sinəyə sıx tutun, dirsəkləri aşağı yönəldin.",
          "Ayaqları çiyin enindən bir az geniş qoyun və pəncələri rahat şəkildə yüngül xaricə çevirin.",
          "Dabanları yerdən qaldırmadan və sinəni açıq saxlayaraq çanağı dizlərin arasına doğru nəzarətlə endirin.",
          "Ağırlığın çiyinləri önə çəkməsinə yol vermədən hər iki ayaqla yerə təzyiq edib dik qalxın.",
        ],
        cautions:
          "Kürəyin yuxarı hissəsini bükmədən sinəyə sıx tuta bildiyiniz çəki seçin və onurğanın neytral qaldığı dərinliklə kifayətlənin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "bodyweight-squat",
    tracking: "reps",
    resistance: "bodyweight",
    movement: "squat",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "quadriceps", role: "primary" },
      { code: "gluteus-maximus", role: "primary" },
      { code: "abdominals", role: "secondary" },
      { code: "hip-adductors", role: "secondary" },
    ],
    provenance: `${ATLAS_PROVENANCE_BASE} Fundamental unloaded lower-body squat pattern for movement mastery and muscular endurance.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/",
      "https://www.acsm.org/education-resources/",
    ],
    translations: {
      en: {
        name: "Bodyweight squat",
        description:
          "An unloaded bilateral squat that trains coordinated knee and hip extension alongside ankle and hip mobility. It serves as both a foundational strength exercise and an effective movement warm-up.",
        instructions: [
          "Stand with feet roughly shoulder-width apart, weight distributed evenly across the heel and ball of each foot.",
          "Initiate by sitting the hips slightly back while bending the knees in line with the toes.",
          "Descend smoothly to a comfortable, controlled depth while extending the arms forward if helpful for balance.",
          "Drive through your feet to return to a full upright standing posture.",
        ],
        cautions:
          "Avoid letting the heels lift off the floor or the knees collapse inward; adjust stance width and depth to match your joint mobility.",
      },
      az: {
        name: "Bədən çəkisi ilə çömbəlmə",
        description:
          "Əlavə yük olmadan yerinə yetirilən çömbəlmə diz və bud-çanaq oynaqlarının koordinasiyalı işini, eyni zamanda oynaq hərəkətliliyini inkişaf etdirir. Həm əsas güc hərəkəti, həm də isinmə üçün uyğundur.",
        instructions: [
          "Ayaqları təxminən çiyin enində yerləşdirin və çəkini pəncə ilə daban arasında bərabər paylayın.",
          "Çanağı yüngülcə geriyə verərək dizləri ayaq barmaqları istiqamətində bükün.",
          "Tarazlıq üçün qolları önə uzadaraq nəzarət edə bildiyiniz rahat dərinliyə enin.",
          "Ayaqlarınızla yerə təzyiq edərək tam dik başlanğıc vəziyyətə qayıdın.",
        ],
        cautions:
          "Dabanların yerdən qalxmasına və dizlərin içəri yığılmasına imkan verməyin; duruş enini və dərinliyi oynaq hərəkətliliyinizə uyğun seçin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "barbell-romanian-deadlift",
    tracking: "load_reps",
    resistance: "external",
    movement: "hinge",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "hamstrings", role: "primary" },
      { code: "gluteus-maximus", role: "primary" },
      { code: "spinal-extensors", role: "secondary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["barbell"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Top-down eccentric-accentuated barbell hip hinge prioritizing hamstring and glute hypertrophy.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/Hamstrings/BBRomanianDeadlift",
    ],
    translations: {
      en: {
        name: "Barbell Romanian deadlift",
        description:
          "A top-down barbell hip hinge performed with softly bent knees to load the hamstrings and glutes heavily through their lengthened range. Keeping the bar gliding along the thighs maintains mechanical efficiency and spinal safety.",
        instructions: [
          "Hold the barbell at hip height with a shoulder-width overhand grip, brace the core, and unlock the knees slightly.",
          "Push the hips straight backward while letting the bar trace closely down the front of the thighs and shins.",
          "Stop the descent as soon as hip travel finishes and you feel a deep stretch across the hamstrings with a flat back.",
          "Contract the glutes to drive the hips forward and return cleanly to upright standing.",
        ],
        cautions:
          "Do not reach for the floor by rounding the lower back; stop each repetition at your active hamstring end range and avoid overextending at the top.",
      },
      az: {
        name: "Ştanqla Rumın dartması",
        description:
          "Yüngül bükülmüş dizlərlə yuxarıdan başlayan ştanqla Rumın dartması budun arxa əzələlərini və sağrını tam uzanma diapazonunda güclü yükləyir. Ştanqın ayaqlara yaxın hərəkəti bel üçün təhlükəsiz mexanika yaradır.",
        instructions: [
          "Ştanqı çiyin enində üst tutuşla çanaq səviyyəsində saxlayın, qarın əzələlərini sıxın və dizləri azca yumşaldın.",
          "Ştanqı bud və baldırların ön səthinə yaxın saxlayaraq çanağı düz geriyə aparın.",
          "Kürək düz qalmaq şərtilə çanağın geriyə hərəkəti bitdikdə və budun arxasında aydın gərilmə hiss etdikdə enməni dayandırın.",
          "Sağrı əzələlərini sıxaraq çanağı önə gətirin və dik vəziyyətə qayıdın.",
        ],
        cautions:
          "Qrifi yerə çatdırmaq üçün beli yuvarlaqlaşdırmayın; hər təkrarı budun arxa əzələsinin aktiv elastiklik həddində saxlayın və yuxarıda beli arxaya əyməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "dumbbell-romanian-deadlift",
    tracking: "load_reps",
    resistance: "external",
    movement: "hinge",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "hamstrings", role: "primary" },
      { code: "gluteus-maximus", role: "primary" },
      { code: "spinal-extensors", role: "secondary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["dumbbell"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Accessible dumbbell hip hinge emphasizing posterior-chain stretch and neutral spinal control.`,
    sources: [
      "https://www.nasm.org/resource-center/exercise-library/dumbbell-romanian-deadlift",
      "https://exrx.net/WeightExercises/Hamstrings/DBRomanianDeadlift",
    ],
    translations: {
      en: {
        name: "Dumbbell Romanian deadlift",
        description:
          "A bilateral hip hinge holding two dumbbells close to the legs to strengthen the hamstrings, glutes, and spinal stabilizers. Independent dumbbells permit a natural shoulder-friendly hand position along the sides or front of the thighs.",
        instructions: [
          "Stand hip-width apart holding a dumbbell in each hand against the thighs, with shoulder blades set back and knees slightly bent.",
          "Send the hips backward in a smooth hinge while sliding the dumbbells closely down the legs.",
          "Pause briefly at mid-shin or wherever hip backward movement ends with a neutral spine.",
          "Drive the hips forward to stand upright without swinging the weights or shrugging the shoulders.",
        ],
        cautions:
          "Keep the dumbbells close to your center of mass at all times; letting them drift forward increases lower-back torque unnecessarily.",
      },
      az: {
        name: "Qantellə Rumın dartması",
        description:
          "Hər əldə bir qantellə yerinə yetirilən bud-çanaq əyilməsi budun arxa əzələlərini, böyük sağrını və onurğa sabitləşdiricilərini gücləndirir. Müstəqil qantellər çiyin və əllər üçün təbii mövqe seçməyə imkan verir.",
        instructions: [
          "Ayaqları çanaq enində qoyub hər əldə bir qanteli budlara yaxın saxlayın, kürək sümüklərini yığın və dizləri yüngül bükün.",
          "Qantelləri ayaqlara yaxın xətt üzrə aşağı sürüşdürərək çanağı rəvan şəkildə geriyə verin.",
          "Onurğa düz qalmaqla çanağın geriyə hərəkəti bitdiyi nöqtədə — adətən baldırın ortasında qısa fasilə verin.",
          "Qantelləri yelləmədən və çiyinləri qaldırmadan çanağı önə verib başlanğıc vəziyyətə qalxın.",
        ],
        cautions:
          "Qantelləri həmişə ayaqlarınıza yaxın saxlayın; onların gövdədən önə uzaqlaşması bel nahiyəsinə artıq yük salır.",
      },
    },
  }),
  defineAtlasExercise({
    code: "bulgarian-split-squat",
    tracking: "load_reps",
    resistance: "external",
    movement: "squat",
    mechanics: "multi_joint",
    laterality: "unilateral",
    muscles: [
      { code: "quadriceps", role: "primary" },
      { code: "gluteus-maximus", role: "primary" },
      { code: "gluteus-medius", role: "secondary" },
      { code: "hip-adductors", role: "secondary" },
      { code: "abdominals", role: "secondary" },
    ],
    equipment: [
      ["dumbbell", "weight-bench"],
      ["kettlebell", "weight-bench"],
    ],
    provenance: `${ATLAS_PROVENANCE_BASE} Rear-foot-elevated unilateral squat targeting single-leg strength, hip stability, and balance.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/Quadriceps/DBSingleLegSplitSquat",
    ],
    translations: {
      en: {
        name: "Bulgarian split squat",
        description:
          "A rear-foot-elevated unilateral squat that loads the front leg deeply across the quadriceps and glutes while challenging frontal-plane hip stability. Single-leg loading builds strong lower-body symmetry with lower axial spinal stress.",
        instructions: [
          "Stand roughly two feet in front of a weight bench holding dumbbells or kettlebells at your sides, and place the top of one foot lightly on the bench behind you.",
          "Keep your torso upright or angled slightly forward and square your hips before descending.",
          "Bend the front knee and hip to lower your back knee smoothly toward the floor under control.",
          "Drive through the full front foot to return to standing, completing all repetitions before switching legs.",
        ],
        cautions:
          "Avoid placing excessive weight on the back foot or letting the front knee cave inward; choose a bench height below knee level if hip flexors feel strained.",
      },
      az: {
        name: "Bolqar təkayaq çömbəlməsi",
        description:
          "Arxa ayağın skamya üzərində yüksəldildiyi təkayaq çömbəlmə ön ayağın dördbaşlı və sağrı əzələlərini dərindən işlədir, eyni zamanda çanaq sabitliyini artırır. Onurğaya az şaquli təzyiq salmaqla ayaqlar arasındakı güc fərqini düzəldir.",
        instructions: [
          "Əllərdə qantel və ya girya tutaraq skamyadan iki addım öndə durun və bir ayağın üst hissəsini arxadakı skamyaya yüngülcə yerləşdirin.",
          "Çanağı düz saxlayın, gövdəni dik və ya yüngül önə əyilmiş vəziyyətdə sabitləyin.",
          "Ön diz və bud-çanaq oynağını bükərək arxa dizi nəzarətlə döşəməyə doğru endirin.",
          "Ön ayaq pəncəsinin tam səthi ilə təzyiq edib qalxın; yanaşmanı bitirdikdən sonra ayağı dəyişin.",
        ],
        cautions:
          "Çəkini arxa ayağa yığmayın və ön dizin içəri yığılmasına yol verməyin; bud-çanaq bükücülərində dartılma çoxdursa, daha alçaq dayaq seçin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "leg-press",
    tracking: "load_reps",
    resistance: "external",
    movement: "squat",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "quadriceps", role: "primary" },
      { code: "gluteus-maximus", role: "primary" },
      { code: "hip-adductors", role: "secondary" },
      { code: "hamstrings", role: "secondary" },
    ],
    equipment: [["machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Back-supported sled squat enabling high lower-body output without spinal compression.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/Quadriceps/SL45LegPress",
    ],
    translations: {
      en: {
        name: "Leg press",
        description:
          "A back-supported lower-body press performed on a sled or seated machine that allows heavy quadriceps and glute loading without axial spinal fatigue. Controlled knee tracking and pelvic stability ensure joint-safe execution.",
        instructions: [
          "Sit firmly in the machine with your lower back and glutes pressed into the pad and feet positioned shoulder-width apart near the center of the platform.",
          "Extend the legs to release the safety catches while keeping a soft micro-bend at the knees.",
          "Lower the sled steadily toward your chest until the knees reach deep flexion while your pelvis remains flat on the seat.",
          "Press evenly through the midfoot and heels to extend the legs smoothly, then lock the safety handles before finishing.",
        ],
        cautions:
          "Never hyperextend or snap-lock the knees under heavy load, never place your hands on your knees to push, and stop the descent before the lower back curls off the pad.",
      },
      az: {
        name: "Trenajorda ayaq jimi",
        description:
          "Kürək dayaqlı trenajorda yerinə yetirilən ayaq jimi onurğaya şaquli sıxılma vermədən budun dördbaşlı və sağrı əzələlərini yüksək çəki ilə yükləməyə imkan yaradır. Çanağın sabit qalması bel və diz təhlükəsizliyini təmin edir.",
        instructions: [
          "Bel və sağrını dayağa tam sıxaraq oturun, ayaqları platformanın mərkəzində çiyin enində yerləşdirin.",
          "Ayaqları itələyib təhlükəsizlik kilidlərini açın, lakin dizləri tam kilidləmədən yüngül yumşaq saxlayın.",
          "Çanaq oturacaqdan qalxmayana qədər platformanı nəzarətlə sinəyə doğru endirin.",
          "Ayaq pəncəsinin ortası və dabanlarla bərabər təzyiq edərək ayaqları rəvan açın, bitirdikdə kilidləri bağlayın.",
        ],
        cautions:
          "Ağır çəkidə dizləri kəskin tam kilidləməyin, əllərinizlə dizlərdən itələməyin və belin dayaqdan qopmasına qədər enməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "leg-extension",
    tracking: "load_reps",
    resistance: "external",
    movement: "squat",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [{ code: "quadriceps", role: "primary" }],
    equipment: [["machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Open-chain single-joint knee extension isolating all four heads of the quadriceps.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/Quadriceps/LVLegExtension",
    ],
    translations: {
      en: {
        name: "Leg extension",
        description:
          "A seated single-joint isolation exercise that directly loads knee extension through the quadriceps, including the rectus femoris which is under-stimulated in compound squats. Smooth tempo control maximizes muscular tension while protecting the patellar tendon.",
        instructions: [
          "Adjust the backrest so your knee joints align with the machine's pivot axis and position the shin pad just above the ankles.",
          "Hold the side handles firmly to anchor your hips against the seat.",
          "Extend the knees smoothly until the legs are straight, pausing briefly to contract the quadriceps fully.",
          "Lower the pad slowly under eccentric control without letting the weight stack bounce at the bottom.",
        ],
        cautions:
          "Avoid kicking the pad upward with momentum and reduce range of motion or load if anterior knee discomfort occurs.",
      },
      az: {
        name: "Trenajorda oturaraq diz açma",
        description:
          "Oturaraq yerinə yetirilən bu bir-oynaqlı təcrid hərəkəti kompleks çömbəlmələrdə az yüklənən düz bud əzələsi də daxil olmaqla budun dördbaşlı əzələsinin bütün başlarını hədəfləyir. Rəvan temp diz oynağını qoruyur.",
        instructions: [
          "Arxa dayağı diz oynaqlarınız trenajorun fırlanma oxu ilə üst-üstə düşəcək şəkildə tənzimləyin, yastığı topuqların dərhal üstünə qoyun.",
          "Çanağı oturacaqda sabit saxlamaq üçün yan tutacaqlardan möhkəm tutun.",
          "Dördbaşlı əzələni tam sıxaraq ayaqlar düz olana qədər dizləri rəvan açın və yuxarıda qısa saxlayın.",
          "Yük lövhələrini vurmadan yastığı yavaş və nəzarətli şəkildə geri endirin.",
        ],
        cautions:
          "Yastığı ətalətlə kəskin təpikləyərək qaldırmayın; diz önündə narahatlıq hiss olunarsa, çəkini və ya hərəkət bucağını azaldın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "seated-leg-curl",
    tracking: "load_reps",
    resistance: "external",
    movement: "hinge",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [
      { code: "hamstrings", role: "primary" },
      { code: "calves", role: "secondary" },
    ],
    equipment: [["machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Hip-flexed single-joint knee flexion training the hamstrings at long muscle lengths.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/Hamstrings/LVSeatedLegCurl",
    ],
    translations: {
      en: {
        name: "Seated leg curl",
        description:
          "A seated single-joint knee flexion machine exercise that trains the hamstrings from a hip-flexed, pre-stretched position for high hypertrophic stimulus. Securing the lap pad keeps the pelvis anchored throughout each repetition.",
        instructions: [
          "Align the knee joint with the machine pivot point, place the back of the lower calves against the roller pad, and secure the thigh restraint firmly.",
          "Sit upright against the backrest with toes pulled neutrally toward the shins.",
          "Flex the knees smoothly to draw the roller back beneath the seat until full hamstring contraction.",
          "Control the return slowly to full knee extension while maintaining continuous tension.",
        ],
        cautions:
          "Lock the thigh pad securely so the hips cannot lift during the curl, and avoid jerking heavy loads out of the stretched bottom position.",
      },
      az: {
        name: "Trenajorda oturaraq diz bükmə",
        description:
          "Oturaraq çanağın bükülü vəziyyətində yerinə yetirilən bu bir-oynaqlı hərəkət budun arxa əzələlərini uzanmış uzunluqdan güclü yükləyərək effektiv inkişaf yaradır. Bud kilidi çanağın tərpənməsinin qarşısını alır.",
        instructions: [
          "Diz oynaqlarını trenajorun fırlanma oxu ilə bərabərləşdirin, baldırın aşağı arxa hissəsini yastığa qoyub bud kilidini sıx bərkidin.",
          "Kürəyinizi dayağa tam söykəyin və pəncələri neytral vəziyyətdə saxlayın.",
          "Budun arxa əzələlərini tam yığaraq yastığı oturacağın altına doğru rəvan çəkin.",
          "Gərginliyi itirmədən dizlər tam açılana qədər yastığı yavaş-yavaş geri qaytarın.",
        ],
        cautions:
          "Hərəkət zamanı çanağın qalxmaması üçün bud dayağını möhkəm sıxın; uzanmış başlanğıc nöqtəsindən çəkini kəskin dartmayın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "barbell-hip-thrust",
    tracking: "load_reps",
    resistance: "external",
    movement: "hinge",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "gluteus-maximus", role: "primary" },
      { code: "hamstrings", role: "secondary" },
      { code: "gluteus-medius", role: "secondary" },
      { code: "abdominals", role: "secondary" },
    ],
    equipment: [["barbell", "weight-bench"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Horizontal hip extension movement maximizing peak gluteus maximus loading at full hip lockout.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/GluteusMaximus/BBHipThrust",
    ],
    translations: {
      en: {
        name: "Barbell hip thrust",
        description:
          "A horizontal hip-extension exercise pivoted across a weight bench that applies peak mechanical tension to the gluteus maximus at full hip extension. Maintaining a ribcage-down posture focuses the effort on the glutes instead of the lumbar spine.",
        instructions: [
          "Sit on the floor with your upper back resting just below the shoulder blades against a stable bench and roll a padded barbell over the hip crease.",
          "Plant both feet flat roughly shoulder-width apart so the shins will be vertical at the top of the lift.",
          "Tuck the chin slightly, brace the ribs down, and drive through the heels to extend the hips until torso and thighs form a level bridge.",
          "Squeeze the glutes firmly for one second at the top, then lower the hips under control.",
        ],
        cautions:
          "Use a barbell pad to protect the pelvis, anchor the bench against a rack or wall so it cannot slide, and avoid arching the lower back above a neutral bridge.",
      },
      az: {
        name: "Skamyada ştanqla çanaq qaldırma",
        description:
          "Skamyaya söykənərək yerinə yetirilən üfüqi bud-çanaq açılması tam açılış nöqtəsində böyük sağrı əzələsinə maksimal gərginlik verir. Qabırğaların aşağı sabitlənməsi yükü beldən sağrıya yönəldir.",
        instructions: [
          "Yerdə oturun, kürək sümüklərinin dərhal alt hissəsini sabit skamyaya söykəyin və yumşaldılmış ştanqı çanaq büküşünün üzərinə yerləşdirin.",
          "Yuxarı nöqtədə baldırlar şaquli olacaq məsafədə ayaqları çiyin enində yerə möhkəm dayayın.",
          "Çənəni yüngülcə sinəyə yaxınlaşdırın, qabırğaları sabitləyin və dabanlarla təzyiq edərək gövdə ilə budlar düz xətt əmələ gətirənə qədər çanağı qaldırın.",
          "Yuxarıda sağrı əzələlərini bir saniyə möhkəm sıxın, sonra çanağı nəzarətlə geri endirin.",
        ],
        cautions:
          "Çanaq sümüyünü qorumaq üçün ştanq yastığından istifadə edin, skamyanın sürüşməməsi üçün onu divara və ya dayağa söykəyin və beli həddindən artıq yuxarı əyməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "standing-calf-raise",
    tracking: "load_reps",
    resistance: "external",
    movement: "locomotion",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [{ code: "calves", role: "primary" }],
    equipment: [["machine"], ["smith-machine"], ["dumbbell"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Straight-knee ankle plantarflexion targeting the gastrocnemius and soleus musculature.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/Gastrocnemius/LVStandingCalfRaise",
    ],
    translations: {
      en: {
        name: "Standing calf raise",
        description:
          "A straight-knee plantarflexion exercise that loads the gastrocnemius and soleus through their full ankle range of motion. Pausing briefly at the bottom stretch removes Achilles tendon bounce and enhances muscular recruitment.",
        instructions: [
          "Position the balls of your feet securely on the calf block or platform with heels free to descend and knees straight but not hyperextended.",
          "Lower the heels slowly into a deep, controlled stretch and pause briefly at the bottom.",
          "Press powerfully through the balls of the feet to rise as high onto your toes as possible.",
          "Hold the peak contraction briefly before lowering steadily back into the stretch.",
        ],
        cautions:
          "Avoid bouncing rapidly at the bottom of the movement, keep the ankles tracking straight rather than rolling onto the outer edges, and ensure the platform surface is slip-free.",
      },
      az: {
        name: "Ayaqüstə baldır qaldırma",
        description:
          "Düz dizlə yerinə yetirilən topuq qaldırma hərəkəti baldır əzələlərini (xüsusilə ikibaşlı baldır əzələsini) tam hərəkət diapazonunda yükləyir. Aşağı nöqtədə qısa fasilə Axill vətərinin ətalətini aradan qaldırır.",
        instructions: [
          "Ayaq pəncələrinin ön hissəsini platformaya etibarlı yerləşdirin, dabanlar sərbəst enə bilsin; dizləri düz, lakin həddindən artıq kilidləmədən saxlayın.",
          "Dabanları nəzarətlə dərin gərilmə nöqtəsinə endirin və aşağıda qısa fasilə verin.",
          "Pəncələrin ön hissəsi ilə güclü təzyiq edərək barmaq uclarına mümkün qədər yüksək qalxın.",
          "Yuxarı yığılma nöqtəsində bir anlıq saxlayıb yavaş-yavaş başlanğıc gərilməyə qayıdın.",
        ],
        cautions:
          "Aşağı nöqtədə sürətli sıçrayış etməyin, topuqların kənara əyilməsinə imkan verməyin və dayaq səthinin sürüşkən olmadığını yoxlayın.",
      },
    },
  }),
];
