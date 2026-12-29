import type { ExerciseInput } from "@/features/exercises/domain/catalog";
import {
  ATLAS_PROVENANCE_BASE,
  defineAtlasExercise,
} from "@/features/exercises/domain/atlas-catalog/taxonomy";

export const chestExercises: ExerciseInput[] = [
  defineAtlasExercise({
    code: "barbell-bench-press",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "pectoralis-major", role: "primary" },
      { code: "anterior-deltoid", role: "secondary" },
      { code: "triceps-brachii", role: "secondary" },
    ],
    equipment: [["barbell", "weight-bench", "squat-rack"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Primary horizontal pressing benchmark for upper-body strength.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/PectoralSternal/BBBenchPress",
    ],
    translations: {
      en: {
        name: "Barbell bench press",
        description:
          "A bilateral horizontal barbell press performed supine on a flat bench to develop maximal pressing strength across the pectorals, anterior deltoids, and triceps. Stable scapular retraction establishes a safe mechanical path for heavy loading.",
        instructions: [
          "Lie flat on the bench with eyes beneath the bar, feet planted firmly on the floor, and shoulder blades gently retracted and depressed.",
          "Grip the bar slightly wider than shoulder width with wrists stacked neutrally over the forearms, then unrack it over the shoulder joint.",
          "Lower the bar under control to the mid-to-lower sternum while keeping elbows angled roughly 45 degrees from the torso.",
          "Press the bar upward and slightly back over the shoulders until the elbows reach controlled extension without lifting the hips off the bench.",
        ],
        cautions:
          "Use safety arms or a qualified spotter for challenging loads, never bounce the bar off the sternum, and avoid flaring the elbows directly perpendicular to the shoulders.",
      },
      az: {
        name: "Skamyada ştanq jimi",
        description:
          "Düz skamyada arxası üstə uzanaraq yerinə yetirilən üfüqi ştanq jimi böyük döş əzələsi, ön deltayabənzər əzələ və trisepsin gücünü inkişaf etdirir. Kürək sümüklərinin sabitlənməsi çiyin oynağını qoruyur və ağır yüklərdə düzgün trayektoriya yaradır.",
        instructions: [
          "Düz skamyaya uzanın, gözləriniz qrifin altında olsun; ayaqlarınızı yerə möhkəm dayayın, kürək sümüklərini yüngülcə birləşdirib aşağı sıxın.",
          "Qrifi çiyin enindən bir qədər geniş tutun, biləkləri ön qolla eyni xətt üzərində saxlayıb ştanqı dayaqdan qaldırın.",
          "Dirsəkləri gövdədən təxminən 45 dərəcə bucaq altında saxlayaraq ştanqı nəzarətlə döş qəfəsinin orta-aşağı xəttinə endirin.",
          "Çanağı skamyadan qaldırmadan ştanqı yuxarı və yüngülcə çiyin xəttinə doğru itələyərək dirsəkləri tam nəzarətli açın.",
        ],
        cautions:
          "Ağır çəkilərdə qoruyucu dayaqdan və ya sığortalayıcıdan istifadə edin; qrifi döş qəfəsindən sıçratmayın və dirsəkləri çiyin xəttinə 90 dərəcə açmayın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "incline-barbell-bench-press",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "pectoralis-major", role: "primary" },
      { code: "anterior-deltoid", role: "primary" },
      { code: "triceps-brachii", role: "secondary" },
    ],
    equipment: [["barbell", "weight-bench", "squat-rack"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Incline pressing progression emphasizing the clavicular pectorals and anterior deltoids.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/PectoralClavicular/BBInclineBenchPress",
    ],
    translations: {
      en: {
        name: "Incline barbell bench press",
        description:
          "An inclined barbell press set at 30 to 45 degrees that shifts mechanical demand toward the clavicular head of the pectoralis major and the anterior deltoids. A moderate bench angle preserves shoulder comfort while maximizing upper-chest recruitment.",
        instructions: [
          "Set the weight bench to a 30-to-45-degree incline inside the rack and brace your feet solidly into the floor.",
          "Retract the shoulder blades into the pad, grip the bar slightly wider than shoulder width, and unrack it over the upper chest.",
          "Lower the bar smoothly toward the upper chest just below the collarbones with forearms vertical beneath the wrists.",
          "Drive the bar back up along a steady path until the elbows extend cleanly without losing upper-back contact on the bench.",
        ],
        cautions:
          "Avoid setting the bench steeper than 45 degrees if shoulder impingement occurs, use safety catches for heavy sets, and keep the lower back braced rather than hyperextended.",
      },
      az: {
        name: "Maili skamyada ştanq jimi",
        description:
          "30–45 dərəcə maili skamyada yerinə yetirilən ştanq jimi yükü böyük döş əzələsinin yuxarı (körpücük) liflərinə və ön deltayabənzər əzələyə yönəldir. Orta maililik bucağı çiyin oynaqlarını artıq gərginlikdən qoruyur.",
        instructions: [
          "Skamyanı dayağın daxilində 30–45 dərəcə bucağa quraşdırın və ayaqlarınızı döşəməyə möhkəm dayayın.",
          "Kürək sümüklərini dayağa sabitləyin, qrifi çiyin enindən bir az geniş tutub yuxarı döş xətti üzərinə çıxarın.",
          "Ön qolları şaquli saxlayaraq ştanqı nəzarətlə körpücük sümüklərinin bir qədər altına endirin.",
          "Yuxarı kürək təmasını itirmədən ştanqı sabit trayektoriya ilə başlanğıc vəziyyətə qədər itələyin.",
        ],
        cautions:
          "Çiyin önündə narahatlıq yaranarsa, skamyanın bucağını 45 dərəcədən artıq qaldırmayın; ağır yanaşmalarda təhlükəsizlik dayaqlarından istifadə edin və beli həddindən artıq əyməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "dumbbell-bench-press",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "pectoralis-major", role: "primary" },
      { code: "anterior-deltoid", role: "secondary" },
      { code: "triceps-brachii", role: "secondary" },
    ],
    equipment: [["dumbbell", "weight-bench"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Free-path dumbbell horizontal press allowing natural scapular and glenohumeral convergence.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/PectoralSternal/DBBenchPress",
    ],
    translations: {
      en: {
        name: "Dumbbell bench press",
        description:
          "A flat-bench horizontal press using independent dumbbells that enables a natural converging arc and greater shoulder-joint freedom than a fixed barbell. Independent loading also exposes and corrects left-to-right pressing asymmetries.",
        instructions: [
          "Sit at the edge of the bench with dumbbells on your thighs, then lie back smoothly while bringing the weights to chest level.",
          "Plant both feet firmly, keep shoulder blades tucked beneath the ribcage, and press the dumbbells upward above the chest.",
          "Lower both dumbbells with control until the upper arms reach roughly bench level or a comfortable deep chest stretch.",
          "Press the dumbbells upward along a gentle inward arc without clanking the weights together at the top.",
        ],
        cautions:
          "Avoid dropping the dumbbells from the top position; bring them back onto the thighs to sit up safely, and stop the descent before the front of the shoulders rolls forward.",
      },
      az: {
        name: "Skamyada qantel jimi",
        description:
          "Müstəqil qantellərlə düz skamyada yerinə yetirilən jim təbii yaxınlaşan qövs və çiyin oynaqları üçün daha sərbəst hərəkət diapazonu təmin edir. Ayrı-ayrı yüklənmə sağ və sol qollar arasındakı güc fərqini tarazlaşdırır.",
        instructions: [
          "Skamyanın kənarında oturub qantelləri budlarınızın üzərinə qoyun, sonra onları sinə xəttinə gətirərək arxası üstə uzanın.",
          "Ayaqları yerə möhkəm dayayın, kürək sümüklərini sabitləyin və qantelləri sinə üzərindən yuxarı qaldırın.",
          "Dirsəklər skamya xəttinə və ya döş əzələsində rahat gərilmə nöqtəsinə çatana qədər qantelləri nəzarətlə endirin.",
          "Yuxarı nöqtədə qantelləri bir-birinə vurmadan yüngülcə daxilə doğru qövs üzrə itələyin.",
        ],
        cautions:
          "Yanaşmanı bitirdikdən sonra qantelləri yuxarıdan yerə atmayın — əvvəlcə budlarınıza endirib qalxın; aşağı nöqtədə çiyinlərin önə qatlanmasına yol verməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "incline-dumbbell-press",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "pectoralis-major", role: "primary" },
      { code: "anterior-deltoid", role: "primary" },
      { code: "triceps-brachii", role: "secondary" },
    ],
    equipment: [["dumbbell", "weight-bench"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Upper-chest and anterior-shoulder incline dumbbell press with customizable wrist angle.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/PectoralClavicular/DBInclineBenchPress",
    ],
    translations: {
      en: {
        name: "Incline dumbbell press",
        description:
          "An inclined dumbbell press targeting the upper pectorals and anterior deltoids while letting the wrists rotate slightly inward for joint comfort. The free trajectory promotes deep pectoral stretch under full muscular control.",
        instructions: [
          "Adjust the bench to a 30-degree incline, rest the dumbbells on your thighs, and kick them gently to shoulder level as you lean back.",
          "Keep your upper back and head supported on the pad, with elbows angled slightly forward of the torso.",
          "Lower the dumbbells smoothly outside the upper chest until you feel a controlled stretch across the pectorals.",
          "Press the weights up and slightly inward to full controlled elbow extension, maintaining steady breathing throughout.",
        ],
        cautions:
          "Keep the wrists stacked directly above the elbows to avoid forearm strain, and reduce the range of motion if you feel pinching in the front of the shoulder.",
      },
      az: {
        name: "Maili skamyada qantel jimi",
        description:
          "Yuxarı döş liflərini və ön deltayabənzər əzələni hədəfləyən maili qantel jimi bilək və çiyin oynaqları üçün rahat bucaq seçməyə imkan verir. Sərbəst trayektoriya əzələnin nəzarətli gərilməsini təmin edir.",
        instructions: [
          "Skamyanı 30 dərəcə maili bucağa gətirin, qantelləri budlarınızdan yüngül təkanla çiyin səviyyəsinə qaldırıb arxaya söykənin.",
          "Başınızı və kürəyinizi dayağa tam söykəyin, dirsəkləri gövdədən yüngülcə önə yönəldin.",
          "Döş əzələlərində nəzarətli gərilmə hiss edənə qədər qantelləri yuxarı sinə kənarına doğru yavaş endirin.",
          "Nəfəs ritmini qoruyaraq qantelləri yuxarı və yüngülcə mərkəzə doğru itələyib dirsəkləri sabit şəkildə açın.",
        ],
        cautions:
          "Ön qol gərginliyinin qarşısını almaq üçün biləkləri dirsəklərin düz üstündə saxlayın; çiyin önündə sıxılma hiss etsəniz, enmə dərinliyini azaldın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "chest-dip",
    tracking: "reps",
    resistance: "bodyweight",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "pectoralis-major", role: "primary" },
      { code: "triceps-brachii", role: "primary" },
      { code: "anterior-deltoid", role: "secondary" },
    ],
    equipment: [["dip-bars"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Closed-chain bodyweight vertical-downward press emphasizing sternal pectorals and triceps.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/PectoralSternal/BWChestDip",
    ],
    translations: {
      en: {
        name: "Chest dip",
        description:
          "A closed-chain bodyweight pressing exercise performed on parallel dip bars with a slight forward torso lean to recruit the lower pectoralis major and triceps. Controlled shoulder extension builds strong upper-body pushing stability.",
        instructions: [
          "Grip the parallel bars securely, press yourself to straight arms, and depress your shoulders away from your ears.",
          "Lean the torso forward roughly 20 to 30 degrees with knees slightly bent and core braced.",
          "Bend the elbows to lower your body slowly until the upper arms approach parallel to the floor.",
          "Drive firmly through the palms to return to the top position without shrugging the shoulders.",
        ],
        cautions:
          "Stop the descent before the shoulders roll forward or feel anterior joint strain; avoid deep unweighted bounces if you have a history of shoulder or sternum irritation.",
      },
      az: {
        name: "Paralel qollarda döş jimi",
        description:
          "Paralel qollarda (brus) gövdənin yüngül önə əyilməsi ilə yerinə yetirilən bədən çəkisi jimi aşağı döş liflərini və trisepsləri güclü şəkildə işlədir. Nəzarətli enmə çiyin qurşağının sabitliyini artırır.",
        instructions: [
          "Paralel qollardan möhkəm tutun, qollar düz olana qədər qalxın və çiyinləri qulaqlardan aşağı sıxın.",
          "Qarın əzələlərini gərginləşdirin, dizləri azca bükün və gövdəni təxminən 20–30 dərəcə önə əyin.",
          "Üst qollar yerə paralel vəziyyətə çatana qədər dirsəkləri bükərək bədəni nəzarətlə aşağı endirin.",
          "Çiyinləri yuxarı qaldırmadan ovuclarla qollara möhkəm təzyiq edib başlanğıc vəziyyətə qayıdın.",
        ],
        cautions:
          "Çiyin önündə gərginlik və ya oynağın önə qatlanması yaranmazdan əvvəl enməni dayandırın; çiyin və ya döş sümüyü həssaslığı varsa, həddindən artıq dərinliyə düşməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "converging-chest-press-machine",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "pectoralis-major", role: "primary" },
      { code: "anterior-deltoid", role: "secondary" },
      { code: "triceps-brachii", role: "secondary" },
    ],
    equipment: [["machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Fixed-path converging chest press delivering stable hypertrophy loading for the pectorals.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/PectoralSternal/LVChestPress",
    ],
    translations: {
      en: {
        name: "Converging chest press machine",
        description:
          "A seated machine press whose handles arc inward as you extend the arms, mimicking natural horizontal adduction of the pectoralis major. High external stability lets lifters push close to muscular fatigue safely.",
        instructions: [
          "Adjust the seat height so the handles align with the mid-chest when seated with your back flat against the pad.",
          "Set shoulder blades back and down, grip the handles firmly with neutral wrists, and press forward smoothly.",
          "Extend the elbows to near lockout while squeezing the chest muscles along the converging path.",
          "Return the weight stack slowly with control until the upper arms reach a comfortable stretch without slamming the plates.",
        ],
        cautions:
          "Verify the seat pin is locked before pressing, avoid rounding the shoulders off the backrest at the end of the stroke, and keep the head resting calmly against the pad.",
      },
      az: {
        name: "Trenajorda oturaraq sinə jimi",
        description:
          "Qolları açdıqca tutacaqları daxilə doğru yaxınlaşan trenajor döş əzələsinin təbii hərəkət qövsünü təkrarlayır. Yüksək xarici sabitlik sayəsində yükü təhlükəsiz şəkildə hədəf əzələyə yönəltmək mümkündür.",
        instructions: [
          "Oturacağın hündürlüyünü elə tənzimləyin ki, kürəyiniz dayağa söykənərkən tutacaqlar sinənin orta xətti ilə bərabər olsun.",
          "Kürək sümüklərini dayağa sıxın, tutacaqları düz biləklə tutub irəli doğru rəvan itələyin.",
          "Döş əzələlərini sıxaraq qolları tam kilidləmədən nəzarətli açılış nöqtəsinə çatdırın.",
          "Yük lövhələrini bir-birinə vurmadan tutacaqları yavaş və nəzarətli şəkildə başlanğıc vəziyyətə qaytarın.",
        ],
        cautions:
          "Hərəkətə başlamazdan əvvəl oturacaq kilidinin bərkidildiyini yoxlayın; itələmə sonunda çiyinləri dayağdan qoparmayın və boynu gərginləşdirməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "cable-chest-fly",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [
      { code: "pectoralis-major", role: "primary" },
      { code: "anterior-deltoid", role: "secondary" },
    ],
    equipment: [["cable-machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Constant-tension cable horizontal adduction isolating the pectoralis major.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/PectoralSternal/CBStandingFly",
    ],
    translations: {
      en: {
        name: "Cable chest fly",
        description:
          "A single-joint horizontal adduction exercise performed on a dual-pulley cable machine to maintain continuous tension across the pectoralis major from stretched to fully shortened positions. A staggered stance stabilizes the trunk against cable pull.",
        instructions: [
          "Set both pulleys near shoulder height, grasp the single handles, and step forward into a balanced staggered stance.",
          "Keep a slight, fixed bend in the elbows and lift your chest while bracing the torso.",
          "Sweep both arms forward in a wide hugging arc until your hands meet in front of the sternum.",
          "Control the eccentric return until the elbows align with the torso and you feel a clean pectoral stretch.",
        ],
        cautions:
          "Avoid letting the arms travel far behind the shoulder plane under load, keep elbow bend constant rather than turning the fly into a press, and select a weight you can control smoothly.",
      },
      az: {
        name: "Blok trenajorunda sinə üçün qol açma",
        description:
          "İkitərəfli blok trenajorunda yerinə yetirilən bir-oynaqlı bu hərəkət böyük döş əzələsində gərilmədən tam yığılmaya qədər fasiləsiz gərginlik saxlayır. Addımlı duruş gövdəni kabelin əks dartmasına qarşı sabitləşdirir.",
        instructions: [
          "Hər iki bloku çiyin səviyyəsinə quraşdırın, tək tutacaqları götürüb bir addım önə çıxaraq sabit duruş alın.",
          "Dirsəklərdə sabit və yüngül bükülmə saxlayın, döş qəfəsini açıq tutun və gövdəni sabitləyin.",
          "Geniş qucaqlama qövsü üzrə əlləriniz döş sümüyünün önündə birləşənə qədər qolları irəli gətirin.",
          "Dirsəklər gövdə xəttinə çatana və döş əzələsində təmiz gərilmə hiss edilənə qədər qolları nəzarətlə geri açın.",
        ],
        cautions:
          "Yük altında qolları çiyin xəttindən çox arxaya buraxmayın; hərəkəti jimə çevirməmək üçün dirsək bucağını sabit saxlayın və idarə olunan çəki seçin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "push-up",
    tracking: "reps",
    resistance: "bodyweight",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "pectoralis-major", role: "primary" },
      { code: "triceps-brachii", role: "primary" },
      { code: "anterior-deltoid", role: "secondary" },
      { code: "abdominals", role: "secondary" },
    ],
    optionalEquipment: ["mat"],
    provenance: `${ATLAS_PROVENANCE_BASE} Foundational closed-chain horizontal bodyweight press integrating anterior core bracing.`,
    sources: [
      "https://www.nasm.org/resource-center/exercise-library/push-up",
      "https://www.acsm.org/education-resources/",
    ],
    translations: {
      en: {
        name: "Push-up",
        description:
          "A foundational bodyweight horizontal press that trains the pectorals, triceps, and anterior deltoids while demanding isometric bracing through the abdominals and glutes. Free scapular movement makes it a joint-friendly upper-body staple.",
        instructions: [
          "Place hands slightly wider than shoulder width on the floor and extend your legs so head, torso, and heels form one straight line.",
          "Brace the abdominals and glutes before bending the elbows at roughly a 45-degree angle from the ribcage.",
          "Lower your chest steadily toward the floor while keeping the neck neutral and hips level.",
          "Press the floor away until the arms are fully extended and the shoulder blades gently protract at the top.",
        ],
        cautions:
          "Do not allow the lower back to sag or the hips to pike upward; elevate your hands on a sturdy bench if full floor push-ups compromise trunk alignment.",
      },
      az: {
        name: "Yerdən təkanvermə",
        description:
          "Bədən çəkisi ilə yerinə yetirilən əsas üfüqi itələmə hərəkəti döş, triseps və ön çiyin əzələlərini inkişaf etdirir, eyni zamanda qarın və sağrı əzələlərindən izometrik sabitlik tələb edir.",
        instructions: [
          "Əlləri çiyin enindən bir qədər geniş yerləşdirin, ayaqları açaraq baş, gövdə və dabanları bir düz xətt üzrə saxlayın.",
          "Qarın və sağrı əzələlərini gərginləşdirin, dirsəkləri gövdədən təxminən 45 dərəcə bucaq altında bükün.",
          "Boynu neytral, çanağı isə sabit saxlayaraq sinəni nəzarətlə döşəməyə yaxınlaşdırın.",
          "Qollar tam açılana və kürək sümükləri yuxarıda təbii şəkildə yayılana qədər yerə təzyiq edib qalxın.",
        ],
        cautions:
          "Belin aşağı sallanmasına və ya çanağın yuxarı qalxmasına yol verməyin; gövdə sabitliyi pozularsa, əlləri hündür skamyaya qoyaraq daha yüngül variantdan başlayın.",
      },
    },
  }),
];
