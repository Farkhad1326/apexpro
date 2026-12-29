import type { ExerciseInput } from "@/features/exercises/domain/catalog";
import {
  ATLAS_PROVENANCE_BASE,
  defineAtlasExercise,
} from "@/features/exercises/domain/atlas-catalog/taxonomy";

export const backExercises: ExerciseInput[] = [
  defineAtlasExercise({
    code: "conventional-deadlift",
    tracking: "load_reps",
    resistance: "external",
    movement: "hinge",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "gluteus-maximus", role: "primary" },
      { code: "hamstrings", role: "primary" },
      { code: "spinal-extensors", role: "primary" },
      { code: "quadriceps", role: "secondary" },
      { code: "upper-trapezius", role: "secondary" },
      { code: "latissimus-dorsi", role: "secondary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["barbell"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Full posterior-chain bilateral hip hinge pulled from a dead stop on the floor.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/ErectorSpinae/BBDeadlift",
    ],
    translations: {
      en: {
        name: "Conventional deadlift",
        description:
          "A fundamental bilateral barbell hip hinge lifted from the floor that develops maximal posterior-chain strength across the glutes, hamstrings, spinal extensors, and grip. Pulling the slack out of the bar establishes rigid spinal bracing before liftoff.",
        instructions: [
          "Stand with feet hip-width apart and the barbell positioned over the middle of your feet.",
          "Hinge at the hips and bend the knees to grip the bar just outside the shins, then draw the lats tight and flatten the back.",
          "Take a braced breath, push the floor away with your legs, and extend hips and knees smoothly while keeping the bar close to the legs.",
          "Stand tall at lockout without leaning back excessively, then hinge the hips backward to lower the bar under control to the floor.",
        ],
        cautions:
          "Never jerk the bar off the floor with a rounded lumbar spine; reset your brace between repetitions and avoid hyperextending the lower back at lockout.",
      },
      az: {
        name: "Klassik ştanq dartması",
        description:
          "Yerdən sabit başlanğıcla qaldırılan klassik ştanq dartması sağrı, budun arxa əzələləri, onurğanı açan əzələlər və tutuş gücünü hərtərəfli inkişaf etdirir. Qaldırmadan əvvəl qrifdəki boşluğu yığmaq onurğanın sabitliyini təmin edir.",
        instructions: [
          "Ayaqları çanaq enində yerləşdirin və ştanqın qrifini ayaq pəncəsinin tam orta xətti üzərinə gətirin.",
          "Çanağı geriyə verib dizləri bükün, qrifi baldırların dərhal kənarından tutun, kürəyi düzəldib enli kürək əzələlərini sıxın.",
          "Qarına möhkəm nəfəs alıb gövdəni sabitləyin, ayaqlarla yerə təzyiq edərək ştanqı ayaqlara yaxın xətt üzrə yuxarı qaldırın.",
          "Yuxarıda beli arxaya əymədən dik durun, sonra çanağı geriyə apararaq ştanqı nəzarətlə yerə qaytarın.",
        ],
        cautions:
          "Beli qozbel vəziyyətdə saxlayaraq ştanqı kəskin dartmayın; hər təkrarda gövdə sabitliyini yeniləyin və yuxarı nöqtədə beli həddindən artıq arxaya əyməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "pull-up",
    tracking: "reps",
    resistance: "bodyweight",
    movement: "pull",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "latissimus-dorsi", role: "primary" },
      { code: "biceps-brachii", role: "secondary" },
      { code: "scapular-retractors", role: "secondary" },
      { code: "posterior-deltoid", role: "secondary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["pull-up-bar"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Vertical closed-chain bodyweight pull targeting the latissimus dorsi and upper-back musculature.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/LatissimusDorsi/BWPullup",
    ],
    translations: {
      en: {
        name: "Pull-up",
        description:
          "A strict vertical bodyweight pull performed with an overhand grip on a fixed bar to strengthen the latissimus dorsi, scapular stabilizers, biceps, and grip. Initiating each repetition with scapular depression protects the shoulder joint.",
        instructions: [
          "Hang from the bar with a pronated grip slightly wider than shoulder width and engage the core to prevent swinging.",
          "Depress the shoulder blades smoothly, then drive the elbows downward toward the ribs to pull the chest toward the bar.",
          "Continue pulling until the chin clears the bar without craning the neck upward.",
          "Lower yourself slowly to a controlled full-arm hang before initiating the next repetition.",
        ],
        cautions:
          "Avoid kipping, excessive swinging, or dropping abruptly into the bottom hang; use band assistance or lat pulldowns if strict full-range repetitions cannot be maintained.",
      },
      az: {
        name: "Turnikdə dartınma",
        description:
          "Sabit turnikdə üst tutuşla yerinə yetirilən şaquli bədən çəkisi dartınması kürəyin enli əzələsini, kürək sabitləşdiricilərini, biseps və ön qolları gücləndirir. Hər təkrara kürək sümüklərini aşağı çəkməklə başlamaq çiyin oynağını qoruyur.",
        instructions: [
          "Turnikdən çiyin enindən bir qədər geniş üst tutuşla asılın və yellənməmək üçün qarın əzələlərini sabitləyin.",
          "Əvvəlcə kürək sümüklərini aşağı çəkin, sonra dirsəkləri qabırğalara doğru endirərək sinəni turnikə yaxınlaşdırın.",
          "Boynu irəli-yuxarı uzatmadan çənə turnik xəttini keçənə qədər dartının.",
          "Növbəti təkrara başlamazdan əvvəl qollar tam açılana qədər nəzarətlə yavaş aşağı enin.",
        ],
        cautions:
          "Sıçrayışla və ya bədəni yellədərək dartınmayın, aşağı nöqtəyə kəskin düşməyin; təmiz texnika mümkün deyilsə, rezin lent və ya blok dartmasından istifadə edin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "band-assisted-pull-up",
    tracking: "assisted_reps",
    resistance: "assisted",
    movement: "pull",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "latissimus-dorsi", role: "primary" },
      { code: "biceps-brachii", role: "secondary" },
      { code: "scapular-retractors", role: "secondary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["pull-up-bar", "resistance-band"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Progressive assisted vertical pull scaling bodyweight demand via elastic band support.`,
    sources: [
      "https://www.nasm.org/resource-center/exercise-library/band-assisted-pull-up",
      "https://www.acefitness.org/resources/everyone/exercise-library/",
    ],
    translations: {
      en: {
        name: "Band-assisted pull-up",
        description:
          "An assisted vertical pull using a resistance band looped around a pull-up bar to reduce effective bodyweight, especially at the bottom of the movement. It bridges the gap toward strict unassisted pull-ups while reinforcing proper scapular mechanics.",
        instructions: [
          "Anchor a resistance band securely over the pull-up bar and place one foot or knee carefully into the bottom loop.",
          "Grip the bar slightly wider than shoulder width, brace your trunk, and steady the body before pulling.",
          "Drive the elbows down toward your sides to lift your chest smoothly toward the bar.",
          "Lower slowly under full control to extended arms, then step out of the band carefully while maintaining tension.",
        ],
        cautions:
          "Inspect the band for tears before every set and keep your foot centered inside the loop so the elastic cannot slip and recoil unexpectedly.",
      },
      az: {
        name: "Rezin lentin köməyi ilə turnikdə dartınma",
        description:
          "Turnikə bağlanmış müqavimət lenti xüsusilə hərəkətin aşağı hissəsində bədən çəkisinin bir hissəsini azaldaraq şaquli dartınmanı əlçatan edir. Bu variant sərbəst turnikdə dartınmaya keçid üçün düzgün kürək mexanikasını formalaşdırır.",
        instructions: [
          "Müqavimət lentini turnikə etibarlı şəkildə bağlayın və bir ayağınızı və ya dizinizi ehtiyatla aşağı halqaya yerləşdirin.",
          "Turnikdən çiyin enindən bir az geniş tutun, gövdəni sabitləyin və yellənməni dayandırın.",
          "Dirsəkləri yanlara və aşağı çəkərək sinəni rəvan şəkildə turnikə doğru qaldırın.",
          "Qollar tam açılana qədər yavaş enin, bitirdikdən sonra isə lentin gərginliyini nəzarətdə saxlayaraq ehtiyatla çıxın.",
        ],
        cautions:
          "Hər yanaşmadan əvvəl lentdə cırıq və ya çat olmadığını yoxlayın; ayağınızın sürüşüb lentin geri sıçramaması üçün ayağı halqanın mərkəzində sabit saxlayın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "lat-pulldown",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "latissimus-dorsi", role: "primary" },
      { code: "biceps-brachii", role: "secondary" },
      { code: "scapular-retractors", role: "secondary" },
      { code: "posterior-deltoid", role: "secondary" },
    ],
    equipment: [["cable-machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Scalable vertical cable pull offering precise load progression for the latissimus dorsi.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/LatissimusDorsi/CBFrontPulldown",
    ],
    translations: {
      en: {
        name: "Lat pulldown",
        description:
          "A seated vertical cable pull that targets the latissimus dorsi and upper back with smooth, incrementally adjustable resistance. Anchoring the thighs under the pad isolates upper-body pulling mechanics without lower-body momentum.",
        instructions: [
          "Adjust the thigh pad snugly over your legs, grasp the overhead bar wider than shoulder width, and sit tall with a slight backward lean.",
          "Initiate the pull by depressing the shoulder blades down and back rather than shrugging.",
          "Pull the bar smoothly down toward the upper chest while driving the elbows downward in line with the torso.",
          "Return the bar slowly overhead until the arms extend fully and the lats stretch under control.",
        ],
        cautions:
          "Never pull the bar behind the neck, avoid violently swinging the torso backward to heave heavy stacks, and keep the wrists neutral throughout.",
      },
      az: {
        name: "Yuxarı blokun sinəyə dartılması",
        description:
          "Oturaraq yerinə yetirilən şaquli blok dartması kürəyin enli əzələsini və yuxarı kürək əzələlərini dəqiq tənzimlənən çəki ilə işlədir. Bud dayağının sabitlənməsi ətalətsiz və təmiz texnika yaradır.",
        instructions: [
          "Bud dayağını ayaqlarınıza sıx uyğunlaşdırın, tutacağı çiyin enindən geniş götürüb dik oturun və gövdəni yüngülcə arxaya əyin.",
          "Hərəkətə çiyinləri qaldırmadan kürək sümüklərini aşağı və geriyə çəkməklə başlayın.",
          "Dirsəkləri gövdə xətti üzrə aşağı yönəldərək tutacağı rəvan şəkildə sinənin yuxarı hissəsinə dartın.",
          "Kürək əzələlərində nəzarətli gərilmə hiss edilənə qədər qolları yavaş-yavaş yuxarı açın.",
        ],
        cautions:
          "Tutacağı boyun arxasına dartmayın; ağır çəkilərdə gövdəni kəskin geriyə yelləməyin və biləkləri düz vəziyyətdə saxlayın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "barbell-bent-over-row",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "latissimus-dorsi", role: "primary" },
      { code: "scapular-retractors", role: "primary" },
      { code: "posterior-deltoid", role: "secondary" },
      { code: "biceps-brachii", role: "secondary" },
      { code: "spinal-extensors", role: "secondary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["barbell"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Free-weight horizontal barbell row building back thickness and isometric trunk stability.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/BackGeneral/BBBentOverRow",
    ],
    translations: {
      en: {
        name: "Barbell bent-over row",
        description:
          "A free-weight horizontal pulling exercise performed from a braced hip-hinge posture to build thickness across the lats, rhomboids, and mid-trapezius. Maintaining a fixed torso angle also strengthens isometric spinal endurance.",
        instructions: [
          "Stand with feet hip-width apart, hold the barbell with an overhand grip slightly wider than the knees, and hinge forward to roughly 45 degrees.",
          "Brace the abdominals and keep a neutral spine with the bar hanging directly below the shoulders.",
          "Pull the bar cleanly toward the lower ribcage or upper abdomen while squeezing the shoulder blades together.",
          "Lower the bar under control to full arm extension without letting the torso bob up and down.",
        ],
        cautions:
          "Stop the set if the lower back begins to round or fatigue causes excessive torso heaving; choose a load that permits a brief pause at the torso.",
      },
      az: {
        name: "Əyilərək ştanqın qarına dartılması",
        description:
          "Sabit bud-çanaq əyilməsində sərbəst ştanqla yerinə yetirilən üfüqi dartma kürəyin qalınlığını, enli kürək əzələsini və kürək sümüklərini yaxınlaşdıran əzələləri inkişaf etdirir. Eyni zamanda onurğa sabitləşdiricilərinin dözümlülüyünü artırır.",
        instructions: [
          "Ayaqları çanaq enində qoyun, ştanqı dizlərdən bir qədər geniş üst tutuşla götürüb gövdəni təxminən 45 dərəcə önə əyin.",
          "Qarın əzələlərini sıxın, onurğanı neytral saxlayın və ştanqı çiyinlərin düz altında asılı vəziyyətdə tutun.",
          "Kürək sümüklərini bir-birinə yaxınlaşdıraraq ştanqı aşağı qabırğalara və ya yuxarı qarın xəttinə doğru dartın.",
          "Gövdə bucağını dəyişmədən qollar tam açılana qədər ştanqı nəzarətlə geri endirin.",
        ],
        cautions:
          "Bel yorulub qozbelləşməyə başladıqda və ya çəkini qaldırmaq üçün gövdəni silkələməyə ehtiyac yarandıqda yanaşmanı dayandırın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "pendlay-row",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "latissimus-dorsi", role: "primary" },
      { code: "scapular-retractors", role: "primary" },
      { code: "posterior-deltoid", role: "secondary" },
      { code: "biceps-brachii", role: "secondary" },
      { code: "spinal-extensors", role: "secondary" },
      { code: "hamstrings", role: "secondary" },
    ],
    equipment: [["barbell"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Strict dead-stop horizontal barbell row building explosive upper-back pulling power.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://www.acsm.org/education-resources/",
    ],
    translations: {
      en: {
        name: "Pendlay row",
        description:
          "A strict horizontal barbell row initiated from a complete dead stop on the floor with the torso nearly parallel to the ground. Resetting each repetition eliminates stretch-reflex momentum and trains crisp concentric back power.",
        instructions: [
          "Set up with feet hip-width apart and hinge forward until your torso is nearly parallel to the floor with a flat, braced back.",
          "Grip the barbell wider than shoulder width directly over the midfoot and tighten the core before pulling.",
          "Row the bar powerfully to the lower chest or upper abdomen while keeping the torso angle unchanged.",
          "Return the bar under control to rest completely on the floor, re-brace, and repeat.",
        ],
        cautions:
          "Use standard-diameter bumper plates or elevate the bar to mid-shin height so you can reach a neutral spine without lumbar rounding.",
      },
      az: {
        name: "Yerdən Pendley ştanq dartması",
        description:
          "Gövdə yerə demək olar paralel vəziyyətdə olmaqla hər təkrarı yerdən tam dayanma ilə başlayan sərt üfüqi ştanq dartmasıdır. Hər təkrarda ştanqı yerə qaytarmaq ətaləti aradan qaldırır və güclü başlanğıc dartma qüvvəsi formalaşdırır.",
        instructions: [
          "Ayaqları çanaq enində yerləşdirin, düz və sabit kürəklə gövdə yerə demək olar paralel olana qədər önə əyilin.",
          "Ayaq pəncəsinin mərkəzi üzərində olan ştanqı çiyin enindən geniş tutun və qarın əzələlərini möhkəm sıxın.",
          "Gövdə bucağını qaldırmadan ştanqı enerjili şəkildə aşağı sinə və ya yuxarı qarın xəttinə dartın.",
          "Ştanqı nəzarətlə tam yerə qoyun, qısa fasilə ilə gövdəni yenidən sabitləyin və növbəti təkrarı yerinə yetirin.",
        ],
        cautions:
          "Belin yuvarlaqlaşmaması üçün standart diametrli disklərdən istifadə edin və ya ştanqı baldırın orta səviyyəsinə qaldıran dayaq üzərinə qoyun.",
      },
    },
  }),
  defineAtlasExercise({
    code: "seated-cable-row",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "scapular-retractors", role: "primary" },
      { code: "latissimus-dorsi", role: "primary" },
      { code: "posterior-deltoid", role: "secondary" },
      { code: "biceps-brachii", role: "secondary" },
      { code: "spinal-extensors", role: "secondary" },
    ],
    equipment: [["cable-machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Horizontal cable pulling staple targeting scapular retraction and latissimus dorsi strength.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/BackGeneral/CBSeatedRow",
    ],
    translations: {
      en: {
        name: "Seated cable row",
        description:
          "A horizontal cable pull performed seated with constant tension throughout scapular protraction and retraction. It builds balanced mid-back and lat strength while keeping spinal shear low.",
        instructions: [
          "Sit upright on the bench with feet braced against the footplate, knees slightly bent, and spine tall.",
          "Grasp the handle, draw the shoulders down away from the ears, and pull the handle smoothly toward the lower ribcage.",
          "Squeeze the shoulder blades together cleanly for a brief pause without leaning far backward.",
          "Extend the arms slowly forward, letting the shoulder blades glide apart under tension while keeping the lower back neutral.",
        ],
        cautions:
          "Do not rock the torso back and forth to move heavy stacks, and keep the lumbar spine braced rather than slouching forward during the stretch.",
      },
      az: {
        name: "Oturaraq üfüqi blok dartması",
        description:
          "Oturaraq yerinə yetirilən üfüqi blok dartması kürək sümüklərinin açılması və birləşməsi boyunca fasiləsiz gərginlik təmin edir. Onurğaya düşən əlavə yükü azaldaraq orta kürək və enli kürək əzələlərini gücləndirir.",
        instructions: [
          "Skamyada dik oturun, ayaqları dayağa möhkəm yerləşdirin, dizləri azca bükülü və onurğanı düz saxlayın.",
          "Tutacağı götürün, çiyinləri qulaqlardan aşağı sıxın və tutacağı rəvan şəkildə aşağı qabırğalara doğru dartın.",
          "Gövdəni arxaya həddindən artıq əymədən kürək sümüklərini bir anlıq möhkəm birləşdirin.",
          "Beli əymədən qolları yavaş önə açın və kürək sümüklərinin gərginlik altında nəzarətlə açılmasına imkan verin.",
        ],
        cautions:
          "Ağır çəkini çəkmək üçün gövdəni irəli-geri yelləməyin; önə uzanma fazasında belin qozbelləşməsinə yol verməyin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "chest-supported-row",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "scapular-retractors", role: "primary" },
      { code: "latissimus-dorsi", role: "primary" },
      { code: "posterior-deltoid", role: "secondary" },
      { code: "biceps-brachii", role: "secondary" },
    ],
    equipment: [["dumbbell", "weight-bench"], ["machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Torso-supported horizontal row eliminating lumbar fatigue for strict upper-back targeting.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/BackGeneral/DBInclineRow",
    ],
    translations: {
      en: {
        name: "Chest-supported row",
        description:
          "A horizontal row performed prone on an incline bench or chest-supported machine so the lower back is completely unloaded. Removing torso momentum maximizes clean contraction of the rhomboids, middle trapezius, and lats.",
        instructions: [
          "Lie chest-down on a 30-to-45-degree incline bench or chest-supported row pad with feet braced firmly behind you.",
          "Grasp the dumbbells or machine handles with arms hanging straight down and neck aligned neutrally.",
          "Drive the elbows backward and slightly outward while squeezing the shoulder blades firmly together.",
          "Pause briefly at peak contraction, then lower the weights slowly until the arms reach full extension.",
        ],
        cautions:
          "Keep your chest pressed against the pad throughout every repetition rather than lifting your ribcage off the bench to finish the pull.",
      },
      az: {
        name: "Sinə dayaqlı skamyada qantel dartması",
        description:
          "Maili skamyada və ya sinə dayaqlı trenajorda üzüqoylu yerinə yetirilən üfüqi dartma bel nahiyəsindən yükü tam çıxarır. Gövdə ətaləti olmadığı üçün orta kürək və enli kürək əzələləri təmiz şəkildə yığılır.",
        instructions: [
          "30–45 dərəcə maili skamyaya və ya trenajor dayağına sinənizi söykəyib üzüqoylu uzanın, ayaqları yerə möhkəm dayayın.",
          "Qantelləri və ya trenajor tutacaqlarını düz sallanan qollarla götürün, boynu neytral saxlayın.",
          "Dirsəkləri geriyə və yüngülcə yanlara apararaq kürək sümüklərini bir-birinə sıxın.",
          "Yuxarı nöqtədə qısa fasilə verin, sonra qollar tam açılana qədər ağırlığı yavaş geri endirin.",
        ],
        cautions:
          "Hərəkəti tamamlamaq üçün döş qəfəsini dayaqdan qaldırmayın; dartmanı yalnız kürək və qol əzələlərinin nəzarəti ilə yerinə yetirin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "cable-face-pull",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "posterior-deltoid", role: "primary" },
      { code: "scapular-retractors", role: "primary" },
      { code: "upper-trapezius", role: "secondary" },
    ],
    equipment: [["cable-machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} High horizontal cable pull combining scapular retraction and shoulder external rotation.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://www.nsca.com/education/articles/",
    ],
    translations: {
      en: {
        name: "Cable face pull",
        description:
          "A high-pulley horizontal pull combining scapular retraction and shoulder external rotation to strengthen the posterior deltoids, mid-trapezius, and rotator cuff support. It balances high-volume pressing and promotes healthy posture.",
        instructions: [
          "Attach a rope handle to a pulley set at upper-chest to eye height, grip the ends with thumbs pointing back, and step away to create tension.",
          "Brace the core in a staggered stance with ribs stacked over the pelvis.",
          "Pull the rope steadily toward the bridge of the nose or forehead while drawing the elbows wide and externally rotating the forearms.",
          "Hold the retracted end position for one beat, then extend the arms back under full control.",
        ],
        cautions:
          "Use moderate weight that allows external rotation without leaning backward or shrugging the shoulders toward the ears.",
      },
      az: {
        name: "Blokda üzə doğru dartma",
        description:
          "Yuxarı blokda yerinə yetirilən bu dartma kürək sümüklərinin birləşməsini və çiyinin xarici fırlanmasını birləşdirərək arxa deltayabənzər əzələni və kürək sabitləşdiricilərini gücləndirir. Çoxsaylı jim hərəkətləri ilə çiyin balansını qoruyur.",
        instructions: [
          "Kəndir tutacağını yuxarı sinə və ya göz səviyyəsindəki bloka taxın, baş barmaqlar geriyə baxacaq şəkildə tutub gərginlik yaranana qədər geri çəkilin.",
          "Addımlı sabit duruş alın, qabırğaları çanaq üzərində saxlayıb qarın əzələlərini sıxın.",
          "Dirsəkləri geniş açaraq və ön qolları xaricə çevirərək kəndiri burun körpüsü və ya alın xəttinə doğru dartın.",
          "Yığılma nöqtəsində bir anlıq saxlayın, sonra qolları nəzarətlə başlanğıc vəziyyətə qaytarın.",
        ],
        cautions:
          "Çiyinləri qulaqlara qaldırmadan və gövdəni geriyə əymədən təmiz xarici fırlanma etməyə imkan verən orta çəki seçin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "barbell-shrug",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [
      { code: "upper-trapezius", role: "primary" },
      { code: "forearms", role: "secondary" },
    ],
    equipment: [["barbell"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Vertical scapular elevation exercise isolating the upper trapezius and grip endurance.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/TrapeziusUpper/BBShrug",
    ],
    translations: {
      en: {
        name: "Barbell shrug",
        description:
          "A single-joint scapular elevation movement performed standing with a barbell to strengthen the upper trapezius and grip. Straight vertical elevation avoids unnecessary shoulder rolling while maximizing upper-back loading.",
        instructions: [
          "Stand upright holding a barbell in front of your thighs with an overhand shoulder-width grip and arms straight.",
          "Brace your core, keep the chin tucked neutrally, and elevate both shoulders straight up toward the ears.",
          "Pause briefly at peak elevation without bending the elbows or jutting the head forward.",
          "Lower the shoulder girdle smoothly back to a full controlled stretch.",
        ],
        cautions:
          "Do not roll the shoulders in circular motions under load and avoid jerking the bar upward with the knees or lower back.",
      },
      az: {
        name: "Ştanqla çiyin qaldırma",
        description:
          "Ayaqüstə ştanqla yerinə yetirilən bu bir-oynaqlı hərəkət trapesiya əzələsinin üst hissəsini və tutuş dözümlülüyünü hədəfləyir. Çiyinlərin şaquli qaldırılması artıq fırlanma yaratmadan təmiz yük verir.",
        instructions: [
          "Ayaqüstə düz durun, ştanqı çiyin enində üst tutuşla budların önündə düz qollarla saxlayın.",
          "Qarın əzələlərini sabitləyin, başı neytral vəziyyətdə saxlayaraq çiyinləri düz yuxarı — qulaqlara doğru qaldırın.",
          "Dirsəkləri bükmədən və başı önə uzatmadan yuxarı nöqtədə qısa fasilə verin.",
          "Çiyin qurşağını nəzarətlə tam aşağı endirərək əzələni rahat şəkildə uzadın.",
        ],
        cautions:
          "Yük altında çiyinləri dairəvi fırlatmayın; ştanqı dizlər və ya bel hesabına sıçrayışla yuxarı atmayın.",
      },
    },
  }),
];
