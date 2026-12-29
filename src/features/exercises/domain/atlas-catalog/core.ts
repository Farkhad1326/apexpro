import type { ExerciseInput } from "@/features/exercises/domain/catalog";
import {
  ATLAS_PROVENANCE_BASE,
  defineAtlasExercise,
} from "@/features/exercises/domain/atlas-catalog/taxonomy";

export const coreExercises: ExerciseInput[] = [
  defineAtlasExercise({
    code: "forearm-plank",
    tracking: "duration",
    resistance: "bodyweight",
    movement: "trunk",
    mechanics: "isometric",
    laterality: "bilateral",
    muscles: [
      { code: "abdominals", role: "primary" },
      { code: "obliques", role: "secondary" },
      { code: "gluteus-maximus", role: "secondary" },
      { code: "anterior-deltoid", role: "secondary" },
    ],
    optionalEquipment: ["mat"],
    provenance: `${ATLAS_PROVENANCE_BASE} Isometric anti-extension trunk hold reinforcing neutral lumbopelvic bracing.`,
    sources: [
      "https://www.nasm.org/resource-center/exercise-library/plank",
      "https://www.acsm.org/education-resources/",
    ],
    translations: {
      en: {
        name: "Forearm plank",
        description:
          "An isometric anti-extension trunk hold that trains the abdominals, obliques, and glutes to resist lumbar sagging under gravity. Quality bracing and steady breathing matter more than chasing uncontrolled hold durations.",
        instructions: [
          "Place your forearms on the floor with elbows directly beneath your shoulders and extend your legs onto the balls of your feet.",
          "Squeeze the glutes, draw the ribcage down slightly, and align head, trunk, and heels in a straight line.",
          "Breathe steadily through the hold while maintaining active tension across the entire anterior core.",
          "End the set cleanly before the lower back sags or the shoulders collapse.",
        ],
        cautions:
          "Do not hold your breath or allow the pelvis to drop toward the floor; elevate your forearms on a sturdy bench if floor planks cause lumbar strain.",
      },
      az: {
        name: "Ön qollar üzərində plank",
        description:
          "Ön qollar üzərində yerinə yetirilən izometrik plank qarın, yan qarın və sağrı əzələlərini belin aşağı sallanmasına qarşı sabitlik saxlamağa öyrədir. Nəzarətsiz uzun müddət əvəzinə keyfiyyətli gərginlik və normal nəfəs əsasdır.",
        instructions: [
          "Dirsəklər çiyinlərin düz altında olmaqla ön qolları yerə yerləşdirin və ayaqları barmaq ucları üzərində tam açın.",
          "Sağrı əzələlərini sıxın, qabırğaları yüngül aşağı sabitləyin və baş, gövdə, dabanları bir düz xətt üzrə saxlayın.",
          "Ön gövdədə aktiv gərginliyi qoruyaraq müntəzəm və sakit nəfəs alın.",
          "Bel aşağı düşməzdən və ya çiyinlər çökməzdən əvvəl saxlamanı nəzarətlə bitirin.",
        ],
        cautions:
          "Nəfəsinizi tutmayın və çanağın yerə doğru sallanmasına yol verməyin; beldə gərginlik yaranarsa, ön qolları skamya üzərinə qoyaraq asanlaşdırın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "hanging-leg-raise",
    tracking: "reps",
    resistance: "bodyweight",
    movement: "trunk",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "abdominals", role: "primary" },
      { code: "obliques", role: "secondary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["pull-up-bar"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Suspended spinal and hip flexion exercise challenging anterior core strength and grip.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/RectusAbdominis/BWHangingLegHipRaise",
    ],
    translations: {
      en: {
        name: "Hanging leg raise",
        description:
          "A suspended trunk flexion exercise performed from a pull-up bar that heavily loads the abdominals and obliques when the pelvis curls upward at the top. Strict anti-swing control maximizes core engagement and grip endurance.",
        instructions: [
          "Hang from a pull-up bar with an overhand shoulder-width grip, shoulders lightly engaged, and body completely still.",
          "Raise the legs smoothly upward while curling the pelvis posteriorly toward the ribcage to engage the abdominals.",
          "Pause briefly at the top without swinging backward.",
          "Lower the legs slowly under control to a dead stop before beginning the next repetition.",
        ],
        cautions:
          "Eliminate momentum and pendulum swinging; bend the knees into hanging knee raises if straight-leg raises cause lower-back arching.",
      },
      az: {
        name: "Turnikdə asılı vəziyyətdə ayaq qaldırma",
        description:
          "Turnikdən asılı vəziyyətdə yerinə yetirilən bu hərəkət çanağın yuxarıya doğru bükülməsi ilə qarın və çəp qarın əzələlərini intensiv yükləyir. Yellənməsiz nəzarət həm gövdə, həm də tutuş gücünü artırır.",
        instructions: [
          "Turnikdən çiyin enində üst tutuşla asılın, çiyinləri yüngül aktiv saxlayın və bədənin yellənməsini tam dayandırın.",
          "Qarın əzələlərini işə salmaq üçün ayaqları yuxarı qaldırarkən çanağı qabırğalara doğru bükün.",
          "Arxaya yellənmədən yuxarı nöqtədə qısa fasilə verin.",
          "Növbəti təkrardan əvvəl ayaqları yavaş və tam dayanma ilə aşağı endirin.",
        ],
        cautions:
          "Ətalət və rəqqas kimi yellənmədən çəkinin; düz ayaqlarla beliniz arxaya əyilirsə, dizləri bükərək daha nəzarətli variantı yerinə yetirin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "cable-crunch",
    tracking: "load_reps",
    resistance: "external",
    movement: "trunk",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [
      { code: "abdominals", role: "primary" },
      { code: "obliques", role: "secondary" },
    ],
    equipment: [["cable-machine"]],
    optionalEquipment: ["mat"],
    provenance: `${ATLAS_PROVENANCE_BASE} Progressively loadable weighted spinal flexion isolating the rectus abdominis.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/RectusAbdominis/CBKneelingCrunch",
    ],
    translations: {
      en: {
        name: "Kneeling cable crunch",
        description:
          "A progressively loadable kneeling spinal flexion exercise performed with a high-pulley rope to stimulate abdominal hypertrophy cleanly. Anchoring the hips stationary ensures the work comes from thoracic and lumbar flexion rather than hip hinging.",
        instructions: [
          "Attach a rope to a high pulley, kneel facing the machine with a mat under the knees if desired, and hold the rope ends beside your temples or upper chest.",
          "Keep your hips fixed vertically over your knees throughout the entire set.",
          "Exhale as you round the upper spine downward, bringing the ribs smoothly toward the pelvis.",
          "Control the upward return until the torso reaches a gentle upright extension without losing tension.",
        ],
        cautions:
          "Avoid pulling downward with the arms or sitting the hips back toward the heels; use manageable weight that allows crisp spinal flexion without neck strain.",
      },
      az: {
        name: "Yuxarı blokda diz üstə qarın yığma",
        description:
          "Yuxarı blokda kəndir tutacağı ilə diz üstə yerinə yetirilən bu yüklü qarın yığma hərəkəti qarın əzələlərini mərhələli artan çəki ilə inkişaf etdirir. Çanağın sabit qalması yükün bud-çanaq deyil, sırf qarın əzələsinə düşməsini təmin edir.",
        instructions: [
          "Kəndiri yuxarı bloka taxın, istəyə görə dizlərin altına döşək qoyaraq bloka üzüqoylu diz çökün və kəndir uclarını gicgah və ya yuxarı sinə yanında sabit tutun.",
          "Bütün yanaşma boyunca çanağı dizlərin üzərində hərəkətsiz saxlayın.",
          "Nəfəs verərək onurğanın yuxarı hissəsini bükün və qabırğaları çanağa doğru rəvan yaxınlaşdırın.",
          "Gərginliyi itirmədən gövdəni yavaş-yavaş dik başlanğıc mövqeyə qaytarın.",
        ],
        cautions:
          "Çəkini qollarla aşağı dartmayın və çanağı dabanlara doğru oturtmayın; boynu gərginləşdirmədən təmiz qarın yığılması verən çəki seçin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "dead-bug",
    tracking: "reps",
    resistance: "bodyweight",
    movement: "trunk",
    mechanics: "multi_joint",
    laterality: "alternating",
    muscles: [
      { code: "abdominals", role: "primary" },
      { code: "obliques", role: "secondary" },
    ],
    optionalEquipment: ["mat"],
    provenance: `${ATLAS_PROVENANCE_BASE} Supine contralateral limb-extension drill training deep lumbopelvic anti-extension control.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://www.acsm.org/education-resources/",
    ],
    translations: {
      en: {
        name: "Dead bug",
        description:
          "A supine anti-extension core control exercise where opposite arm and leg extend smoothly while the lower back stays anchored gently against the floor. It builds coordinated anterior core stability with zero compressive spinal load.",
        instructions: [
          "Lie on your back with arms reaching straight toward the ceiling and hips and knees bent at 90 degrees.",
          "Exhale gently to flatten the ribcage down and press the lower back lightly into the floor.",
          "Slowly extend one arm overhead and the opposite leg toward the floor without letting the lower back arch.",
          "Return both limbs smoothly to center and repeat on the opposite diagonal.",
        ],
        cautions:
          "Stop extending the leg the moment your lower back begins to lift off the floor; move slowly and keep breathing evenly.",
      },
      az: {
        name: "Kürək üstə çarpaz qol-ayaq açma",
        description:
          "Arxası üstə uzanaraq əks qol və ayağın nəzarətli açılması ilə yerinə yetirilən bu gövdə hərəkəti beli yerə sabit saxlama qabiliyyətini inkişaf etdirir. Onurğaya şaquli sıxılma salmadan dərin qarın sabitliyi yaradır.",
        instructions: [
          "Arxası üstə uzanın, qolları düz tavana qaldırın, bud-çanaq və diz oynaqlarını 90 dərəcə bucaq altında bükün.",
          "Yüngül nəfəs verərək qabırğaları aşağı sabitləyin və belinizi döşəməyə yüngülcə sıxın.",
          "Belin yerdən qalxmasına imkan vermədən bir qolu baş arxasına, əks ayağı isə yerə doğru yavaş açın.",
          "Hər iki ətrafı rəvan mərkəzə qaytarın və əks diaqonal üzrə təkrarlayın.",
        ],
        cautions:
          "Beliniz döşəmədən qopmağa başladığı nöqtədə ayağın açılmasını dayandırın; tələsmədən və sakit nəfəs alaraq işləyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "side-plank",
    tracking: "duration",
    resistance: "bodyweight",
    movement: "trunk",
    mechanics: "isometric",
    laterality: "unilateral",
    muscles: [
      { code: "obliques", role: "primary" },
      { code: "abdominals", role: "secondary" },
      { code: "gluteus-medius", role: "secondary" },
    ],
    optionalEquipment: ["mat"],
    provenance: `${ATLAS_PROVENANCE_BASE} Lateral anti-flexion isometric hold targeting the obliques and lateral hip stabilizers.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://www.nsca.com/education/articles/",
    ],
    translations: {
      en: {
        name: "Side plank",
        description:
          "A unilateral lateral isometric hold that strengthens the internal and external obliques alongside the gluteus medius to resist lateral trunk collapse. Stacking the shoulder over the elbow protects the supporting joint.",
        instructions: [
          "Lie on one side with your bottom elbow placed directly beneath the shoulder and legs stacked or feet staggered for balance.",
          "Lift your hips off the floor until ankles, hips, and shoulders form a straight diagonal line.",
          "Brace the obliques and glutes while keeping the neck neutral and breathing calmly.",
          "Lower the hips smoothly before alignment slips, then switch to the opposite side.",
        ],
        cautions:
          "Do not let the bottom shoulder shrug toward the ear or the hips drop backward; bend the bottom knee to shorten the lever if shoulder or trunk fatigue limits alignment.",
      },
      az: {
        name: "Yan plank",
        description:
          "Birtərəfli yan izometrik plank qarın çəp əzələlərini və orta sağrı əzələsini gücləndirərək gövdənin yana əyilməsinə qarşı sabitlik yaradır. Çiyinin dirsəyin düz üstündə yerləşməsi dayaq oynağını qoruyur.",
        instructions: [
          "Yan üstə uzanın, alt dirsəyi çiyinin düz altına yerləşdirin və ayaqları üst-üstə və ya tarazlıq üçün ardıcıl qoyun.",
          "Topuqlar, çanaq və çiyinlər düz diaqonal xətt yaradana qədər çanağı yerdən qaldırın.",
          "Boynu neytral saxlayaraq və sakit nəfəs alaraq çəp qarın və sağrı əzələlərini sabit sıxın.",
          "Düz xətt pozulmazdan əvvəl çanağı nəzarətlə endirin və digər tərəfə keçin.",
        ],
        cautions:
          "Alt çiyinin qulağa doğru sıxılmasına və ya çanağın geriyə düşməsinə yol verməyin; çətinlik yaranarsa, alt dizi bükərək yükü yüngülləşdirin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "cable-pallof-press",
    tracking: "load_reps",
    resistance: "external",
    movement: "trunk",
    mechanics: "isometric",
    laterality: "unilateral",
    muscles: [
      { code: "obliques", role: "primary" },
      { code: "abdominals", role: "primary" },
      { code: "gluteus-medius", role: "secondary" },
    ],
    equipment: [["cable-machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Anti-rotation cable press training rotational trunk stiffness under lateral pull.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://www.acefitness.org/resources/everyone/exercise-library/",
    ],
    translations: {
      en: {
        name: "Cable Pallof press",
        description:
          "An anti-rotation core stability exercise where pressing a lateral cable straight out from the sternum challenges the obliques and abdominals to resist twisting. It translates directly to spinal stability during heavy unilateral and athletic movements.",
        instructions: [
          "Set a single cable handle at mid-chest height, stand sideways to the pulley with feet shoulder-width apart, and hold the handle with both hands against the sternum.",
          "Step away to create firm sideward tension, soften the knees slightly, and square shoulders and hips straight ahead.",
          "Press the handle straight out in front of your chest until the arms are extended, resisting any pull toward the machine.",
          "Hold briefly at full extension, draw the handle slowly back to the chest, and switch sides after the set.",
        ],
        cautions:
          "Select a load that allows you to keep shoulders and hips completely square without twisting or leaning away from the pulley.",
      },
      az: {
        name: "Blokda Pallof gövdə sabitləmə jimi",
        description:
          "Yandan dartan kabeli sinə önündən düz irəli itələməklə yerinə yetirilən bu anti-rotasiya hərəkəti qarın çəp əzələlərini və düz qarın əzələsini dönməyə qarşı müqavimət göstərməyə öyrədir. Ağır güc hərəkətlərində onurğa sabitliyini gücləndirir.",
        instructions: [
          "Tək tutacağı sinənin orta səviyyəsinə quraşdırın, bloka yan dönüb çiyin enində durun və tutacağı iki əllə döş sümüyünün önündə saxlayın.",
          "Yandan sabit gərginlik yaranana qədər kənara çəkilin, dizləri azca yumşaldın, çiyin və çanağı düz önə sabitləyin.",
          "Trenajora tərəf dönməyə müqavimət göstərərək qollar tam açılana qədər tutacağı sinə önündən düz irəli itələyin.",
          "Tam açılışda qısa saxlayın, tutacağı yavaş sinəyə qaytarın və yanaşmadan sonra tərəfi dəyişin.",
        ],
        cautions:
          "Çiyin və çanağı blok istiqamətində burmadan və əks tərəfə əyilmədən tam düz saxlamağa imkan verən çəki seçin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "cable-woodchopper",
    tracking: "load_reps",
    resistance: "external",
    movement: "trunk",
    mechanics: "multi_joint",
    laterality: "unilateral",
    muscles: [
      { code: "obliques", role: "primary" },
      { code: "abdominals", role: "secondary" },
      { code: "anterior-deltoid", role: "secondary" },
    ],
    equipment: [["cable-machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Diagonal rotational cable chop developing coordinated oblique torque and hip-to-trunk transfer.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/Obliques/CBWoodChop",
    ],
    translations: {
      en: {
        name: "Cable woodchopper",
        description:
          "A diagonal high-to-low cable rotation pattern that develops dynamic oblique strength and coordinated power transfer between the hips and upper trunk. Pivoting the trail foot protects the knees and lumbar spine during rotation.",
        instructions: [
          "Attach a single handle or rope to a high pulley, stand sideways with feet wider than shoulder width, and grasp the handle with both hands.",
          "Keep arms mostly straight and brace the core before starting the diagonal pull.",
          "Rotate the torso smoothly downward and across toward the outside of the opposite hip while pivoting the rear foot naturally.",
          "Control the eccentric return back to the high starting position without letting the cable yank your shoulders, then switch sides.",
        ],
        cautions:
          "Rotate through the hips and thoracic spine rather than cranking the lower back alone, and keep the return phase slow and controlled.",
      },
      az: {
        name: "Blokda diaqonal gövdə dönməsi",
        description:
          "Yuxarıdan aşağıya diaqonal blok dönməsi qarın çəp əzələlərinin dinamik gücünü və çanaqdan yuxarı gövdəyə enerji ötürülməsini inkişaf etdirir. Arxa ayağın təbii dönməsi diz və bel oynaqlarını qoruyur.",
        instructions: [
          "Tək tutacağı və ya kəndiri yuxarı bloka taxın, bloka yan dönüb çiyin enindən geniş durun və tutacağı hər iki əllə götürün.",
          "Diaqonal dartmaya başlamazdan əvvəl qolları əsasən düz saxlayın və qarın əzələlərini sabitləyin.",
          "Arxa ayağın pəncəsi üzərində təbii dönmə edərək gövdəni yuxarıdan əks çanağın kənarına doğru rəvan çevirin.",
          "Kabelin çiyinləri kəskin geri çəkməsinə yol vermədən başlanğıc vəziyyətə yavaş qayıdın, sonra tərəfi dəyişin.",
        ],
        cautions:
          "Dönməni yalnız bel hesabına deyil, çanaq və döş qəfəsinin uyğunlaşdırılmış hərəkəti ilə edin; geri qayıdış fazasını yavaş nəzarətdə saxlayın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "dumbbell-farmers-carry",
    tracking: "distance_duration",
    resistance: "external",
    movement: "locomotion",
    mechanics: "cyclic",
    laterality: "bilateral",
    muscles: [
      { code: "forearms", role: "primary" },
      { code: "upper-trapezius", role: "primary" },
      { code: "abdominals", role: "secondary" },
      { code: "obliques", role: "secondary" },
      { code: "gluteus-medius", role: "secondary" },
      { code: "calves", role: "secondary" },
    ],
    equipment: [["dumbbell"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Loaded bilateral locomotion conditioning grip, upper traps, and dynamic gait core stability.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://www.acsm.org/education-resources/",
    ],
    translations: {
      en: {
        name: "Dumbbell farmer's carry",
        description:
          "A heavy loaded walking carry holding two dumbbells at your sides that taxes grip endurance, upper trapezius stability, lateral hip control, and dynamic trunk bracing simultaneously. Brisk, controlled steps keep the weights steady without side-to-side sway.",
        instructions: [
          "Deadlift two challenging dumbbells cleanly from the floor using a braced hip hinge and stand tall with shoulders packed down and back.",
          "Brace the abdominals, gaze forward, and walk briskly with short, steady steps along a clear lane.",
          "Keep the dumbbells slightly clear of the thighs and resist leaning side to side with each stride.",
          "Hinge cleanly with a flat back to set both dumbbells down under control at the end of the carry.",
        ],
        cautions:
          "Ensure a clear, dry walking path before picking up heavy weights, never round your lower back when lifting or setting down the dumbbells, and stop before grip failure drops a weight onto your feet.",
      },
      az: {
        name: "Qantellərlə ağır yük daşıma",
        description:
          "Hər iki əldə ağır qantellərlə yerinə yetirilən bu yüklü yeriş eyni anda tutuş dözümlülüyünü, üst trapesiyanı, orta sağrını və dinamik gövdə sabitliyini güclü şəkildə məşq etdirir. Qısa və sabit addımlar yan yellənmənin qarşısını alır.",
        instructions: [
          "Düz kürək və çanaq əyilməsi ilə iki ağır qanteli yerdən təhlükəsiz qaldırın, dik durub çiyinləri geri və aşağı sabitləyin.",
          "Qarın əzələlərini sıxın, önə baxın və maneəsiz xətt üzrə qısa, sabit, çevik addımlarla yeriyin.",
          "Qantellərin budlara vurmasına və addım atdıqca gövdənin yanlara əyilməsinə imkan verməyin.",
          "Məsafəni bitirdikdə düz kürəklə çanağı bükərək qantelləri nəzarətlə yerə qoyun.",
        ],
        cautions:
          "Ağır çəki götürməzdən əvvəl yolun boş və quru olduğundan əmin olun; qantelləri qaldırıb qoyarkən beli yuvarlaqlaşdırmayın və tutuş boşalıb ağırlıq ayağa düşməzdən əvvəl dayanın.",
      },
    },
  }),
];
