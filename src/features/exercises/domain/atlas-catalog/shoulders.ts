import type { ExerciseInput } from "@/features/exercises/domain/catalog";
import {
  ATLAS_PROVENANCE_BASE,
  defineAtlasExercise,
} from "@/features/exercises/domain/atlas-catalog/taxonomy";

export const shouldersExercises: ExerciseInput[] = [
  defineAtlasExercise({
    code: "barbell-overhead-press",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "anterior-deltoid", role: "primary" },
      { code: "lateral-deltoid", role: "primary" },
      { code: "triceps-brachii", role: "secondary" },
      { code: "upper-trapezius", role: "secondary" },
      { code: "abdominals", role: "secondary" },
    ],
    equipment: [["barbell", "squat-rack"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Strict standing vertical barbell press training overhead strength and full-body bracing.`,
    sources: [
      "https://www.nsca.com/education/articles/",
      "https://exrx.net/WeightExercises/DeltoidAnterior/BBMilitaryPress",
    ],
    translations: {
      en: {
        name: "Barbell overhead press",
        description:
          "A strict standing vertical barbell press that develops overhead strength across the anterior and lateral deltoids, triceps, and upper trapezius while requiring rigid trunk bracing. Pressing along a vertical line over the midfoot preserves shoulder and lumbar alignment.",
        instructions: [
          "Unrack the barbell from collarbone height with hands just outside shoulder width, forearms vertical, and glutes and abdominals braced tightly.",
          "Tuck the chin slightly to clear the bar path and press the bar straight upward.",
          "Once the bar passes the forehead, bring the head gently through so the bar finishes stacked directly over the shoulders and midfoot.",
          "Lower the bar smoothly back to the upper chest under full control before starting the next repetition.",
        ],
        cautions:
          "Do not lean backward into excessive lumbar extension to finish a repetition; keep knees straight for strict reps and reduce load if overhead mobility restricts ribcage control.",
      },
      az: {
        name: "Ayaqüstə baş üzərindən ştanq jimi",
        description:
          "Ayaqüstə yerinə yetirilən klassik şaquli ştanq jimi ön və orta deltayabənzər əzələləri, trisepsləri və üst trapesiyanı gücləndirir, eyni zamanda bütün gövdədən sabitlik tələb edir. Şaquli trayektoriya çiyin və bel oynaqlarını qoruyur.",
        instructions: [
          "Ştanqı dayaqdan körpücük sümükləri səviyyəsində götürün, əllər çiyin enindən bir az geniş, ön qollar şaquli olsun; qarın və sağrı əzələlərini sıxın.",
          "Qrifin yolunu açmaq üçün çənəni yüngül geri çəkin və ştanqı düz yuxarı itələyin.",
          "Qrif alını keçdikdən sonra başı yüngül önə verin ki, yuxarı nöqtədə ştanq çiyinlər və pəncə mərkəzi ilə bir şaquli xətdə dayansın.",
          "Növbəti təkrardan əvvəl ştanqı nəzarətlə yuxarı sinə səviyyəsinə endirin.",
        ],
        cautions:
          "Təkrarı tamamlamaq üçün beli həddindən artıq arxaya əyməyin; qabırğaların qalxmasına və beldə sıxılmaya yol verməyən çəki seçin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "seated-dumbbell-shoulder-press",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "anterior-deltoid", role: "primary" },
      { code: "lateral-deltoid", role: "primary" },
      { code: "triceps-brachii", role: "secondary" },
      { code: "upper-trapezius", role: "secondary" },
    ],
    equipment: [["dumbbell", "weight-bench"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Back-supported overhead dumbbell press operating in the joint-friendly scapular plane.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/DeltoidAnterior/DBShoulderPress",
    ],
    translations: {
      en: {
        name: "Seated dumbbell shoulder press",
        description:
          "A seated overhead press with independent dumbbells performed slightly in front of the frontal plane (the scapular plane) to load the anterior and lateral deltoids comfortably. Back support eliminates lower-body drive for clean shoulder hypertrophy.",
        instructions: [
          "Set a weight bench upright or one notch below vertical, rest your upper back solidly on the pad, and lift the dumbbells to ear level.",
          "Angle the elbows roughly 30 degrees forward of the torso with wrists stacked straight above the forearms.",
          "Press both dumbbells smoothly overhead until the elbows reach controlled extension without clashing the weights together.",
          "Lower the dumbbells under control until they return near ear or collarbone level.",
        ],
        cautions:
          "Keep the lower back braced against the bench pad rather than arching away, and avoid dropping heavy dumbbells directly to the floor from overhead.",
      },
      az: {
        name: "Oturaraq qantellə çiyin jimi",
        description:
          "Dayaqlı skamyada müstəqil qantellərlə kürək müstəvisində yerinə yetirilən bu şaquli jim ön və orta deltayabənzər əzələləri çiyin oynağı üçün rahat trayektoriyada yükləyir. Kürək dayağı bədən ətalətini aradan qaldırır.",
        instructions: [
          "Skamyanı dik və ya şaqulidən bir pillə maili vəziyyətə gətirin, kürəyi dayağa möhkəm söykəyin və qantelləri qulaq səviyyəsinə qaldırın.",
          "Dirsəkləri gövdədən təxminən 30 dərəcə önə yönəldin və biləkləri ön qolun düz üstündə saxlayın.",
          "Yuxarıda qantelləri bir-birinə vurmadan hər iki qolu rəvan şəkildə baş üzərindən yuxarı itələyin.",
          "Qantelləri nəzarətlə qulaq və ya çiyin səviyyəsinə geri endirin.",
        ],
        cautions:
          "Beli dayaqdan aşırı qoparmayın; yanaşmanı bitirdikdən sonra ağır qantelləri yuxarıdan atmadan əvvəlcə çiyinə, sonra budlarınıza endirin.",
      },
    },
  }),
  defineAtlasExercise({
    code: "dumbbell-lateral-raise",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [
      { code: "lateral-deltoid", role: "primary" },
      { code: "upper-trapezius", role: "secondary" },
      { code: "anterior-deltoid", role: "secondary" },
    ],
    equipment: [["dumbbell"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Standing shoulder abduction isolation directly targeting the lateral deltoid.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/DeltoidLateral/DBLateralRaise",
    ],
    translations: {
      en: {
        name: "Dumbbell lateral raise",
        description:
          "A standing single-joint shoulder abduction movement that isolates the lateral deltoid to build shoulder width and overhead stability. Raising the arms slightly forward in the scapular plane reduces subacromial crowding.",
        instructions: [
          "Stand tall holding a pair of light-to-moderate dumbbells at your sides with elbows softly bent and torso braced.",
          "Raise the arms out and slightly forward of the body until the upper arms reach roughly shoulder height.",
          "Keep the palms facing downward with thumbs level rather than tilted aggressively downward.",
          "Lower the dumbbells slowly to the sides while resisting gravity and avoiding body swing.",
        ],
        cautions:
          "Do not internally rotate the shoulders by tilting the pinky high above the thumb, and avoid shrugging the upper traps or swinging the hips to move excessive weight.",
      },
      az: {
        name: "Qantellə qolların yanlara qaldırılması",
        description:
          "Ayaqüstə yerinə yetirilən bu bir-oynaqlı hərəkət orta deltayabənzər əzələni təcrid edərək çiyin enini və oynaq sabitliyini inkişaf etdirir. Qolların gövdədən yüngül önə doğru qaldırılması çiyin oynağında sıxılmanı azaldır.",
        instructions: [
          "Yüngül və ya orta çəkili qantelləri yanlarda tutub dik durun, dirsəkləri azca yumşaq saxlayın və gövdəni sabitləyin.",
          "Qolları yanlara və yüngülcə önə doğru üst qollar çiyin səviyyəsinə çatana qədər qaldırın.",
          "Ovucları yerə baxacaq şəkildə neytral saxlayın, baş barmaqları aşağı çevirməyin.",
          "Gövdəni yelləmədən qantelləri cazibəyə müqavimət göstərərək yavaş aşağı endirin.",
        ],
        cautions:
          "Çeçələ barmağı yuxarı çevirərək çiyini daxilə burmayın; həddindən artıq ağır çəki götürüb trapesiya və ya bel ətaləti ilə qaldırmayın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "cable-lateral-raise",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "single_joint",
    laterality: "unilateral",
    muscles: [
      { code: "lateral-deltoid", role: "primary" },
      { code: "upper-trapezius", role: "secondary" },
    ],
    equipment: [["cable-machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Unilateral constant-tension cable shoulder abduction loading the lateral deltoid from the bottom stretch.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/DeltoidLateral/CBLateralRaise",
    ],
    translations: {
      en: {
        name: "Cable lateral raise",
        description:
          "A unilateral cable abduction exercise that maintains meaningful resistance right from the stretched bottom position where dumbbells offer minimal torque. Setting the pulley near wrist height creates a smooth resistance curve across the lateral deltoid.",
        instructions: [
          "Set a single cable pulley near wrist or mid-thigh height and stand sideways to the machine holding the handle in your outer hand.",
          "Stabilize your torso with the free hand resting lightly on the frame or hip and keep a slight bend in the working elbow.",
          "Sweep the arm outward in the scapular plane until the hand reaches shoulder height.",
          "Lower the handle slowly across the body under continuous cable tension, then switch sides after completing the set.",
        ],
        cautions:
          "Avoid leaning excessively away from the pulley or jerking the cable off the stack; maintain steady control through the full arc.",
      },
      az: {
        name: "Blok trenajorunda qolun yana qaldırılması",
        description:
          "Təkqol blokda yerinə yetirilən bu hərəkət qanteldə boş qalan aşağı gərilmə fazasından etibarən orta deltayabənzər əzələyə fasiləsiz gərginlik verir. Blokun bilək səviyyəsində qurulması hamar müqavimət əyrisi yaradır.",
        instructions: [
          "Tək bloku bilək və ya orta bud səviyyəsinə quraşdırın, trenajora yan dönün və tutacağı uzaq əlinizlə götürün.",
          "Boş əlinizlə çərçivəyə yüngülcə söykənib gövdəni sabitləyin, işləyən qolun dirsəyini azca bükülü saxlayın.",
          "Əl çiyin səviyyəsinə çatana qədər qolu kürək müstəvisində rəvan şəkildə yana qaldırın.",
          "Kabel gərginliyini itirmədən əli yavaş aşağı qaytarın; yanaşma bitdikdə digər qola keçin.",
        ],
        cautions:
          "Blokdan uzağa həddindən artıq əyilməyin və yükü başlanğıcdan kəskin dartmayın; bütün qövs boyunca nəzarəti qoruyun.",
      },
    },
  }),
  defineAtlasExercise({
    code: "reverse-pec-deck",
    tracking: "load_reps",
    resistance: "external",
    movement: "pull",
    mechanics: "single_joint",
    laterality: "bilateral",
    muscles: [
      { code: "posterior-deltoid", role: "primary" },
      { code: "scapular-retractors", role: "secondary" },
      { code: "lateral-deltoid", role: "secondary" },
    ],
    equipment: [["machine"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Chest-supported horizontal shoulder abduction isolating the posterior deltoids.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/DeltoidPosterior/LVRearLateralRaise",
    ],
    translations: {
      en: {
        name: "Reverse pec deck fly",
        description:
          "A seated chest-supported machine exercise executing horizontal shoulder abduction to isolate the posterior deltoids with minimal lumbar or momentum interference. Using a neutral or palms-down grip focuses tension cleanly along the rear shoulder fibers.",
        instructions: [
          "Adjust the seat height so the handles align with shoulder level and sit facing the backrest pad with your chest resting firmly against it.",
          "Grasp the handles with arms extended forward and elbows softly unlocked.",
          "Sweep the arms backward in a wide arc until they align roughly with the torso while keeping the shoulders depressed.",
          "Pause briefly, then return the handles slowly toward the front without letting the stack slam.",
        ],
        cautions:
          "Avoid shrugging the shoulders toward the ears or arching your chest away from the pad; keep the arc controlled rather than jamming the arms far behind the back.",
      },
      az: {
        name: "Trenajorda arxa çiyin üçün qol açma",
        description:
          "Sinə dayaqlı trenajorda yerinə yetirilən üfüqi qol açma hərəkəti gövdə ətaləti olmadan arxa deltayabənzər əzələni dəqiq şəkildə təcrid edir. Düzgün oturacaq hündürlüyü yükü təmiz arxa çiyin liflərinə yönəldir.",
        instructions: [
          "Oturacağı elə tənzimləyin ki, tutacaqlar çiyin səviyyəsində olsun; üzü dayağa tərəf oturub sinənizi yastığa möhkəm söykəyin.",
          "Tutacaqları önə uzadılmış, dirsəkləri yüngül yumşaq qollarla götürün.",
          "Çiyinləri aşağıda saxlayaraq qolları geniş qövs üzrə gövdə xəttinə çatana qədər geriyə açın.",
          "Qısa fasilədən sonra lövhələri vurmadan tutacaqları yavaş-yavaş önə qaytarın.",
        ],
        cautions:
          "Çiyinləri qulaqlara doğru yığmayın və sinəni dayaqdan qoparmayın; qolları kürək xəttindən çox arxaya zorlamayın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "arnold-press",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "anterior-deltoid", role: "primary" },
      { code: "lateral-deltoid", role: "primary" },
      { code: "triceps-brachii", role: "secondary" },
      { code: "upper-trapezius", role: "secondary" },
    ],
    equipment: [["dumbbell", "weight-bench"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Rotational overhead dumbbell press challenging the anterior and lateral deltoids through extended range.`,
    sources: [
      "https://www.acefitness.org/resources/everyone/exercise-library/",
      "https://exrx.net/WeightExercises/DeltoidAnterior/DBArnoldPress",
    ],
    translations: {
      en: {
        name: "Arnold dumbbell press",
        description:
          "A seated rotational dumbbell press transitioning from a palms-in front rack to an overhead palms-forward lockout, keeping continuous tension on the anterior and lateral deltoids. Smooth shoulder rotation demands controlled tempo and moderate loads.",
        instructions: [
          "Sit upright against a supported bench holding two dumbbells in front of your shoulders with palms facing toward you.",
          "Press the dumbbells upward while smoothly rotating the wrists and opening the elbows outward.",
          "Finish overhead with palms facing forward and arms extended comfortably without shrugging.",
          "Reverse the motion slowly, rotating the palms back toward your chest as the elbows return to the front.",
        ],
        cautions:
          "Use lighter loads than a standard dumbbell shoulder press to preserve smooth glenohumeral rotation, and discontinue if anterior shoulder pinching occurs.",
      },
      az: {
        name: "Arnold qantel jimi",
        description:
          "Ovuclar üzə tərəf başlanğıc vəziyyətdən yuxarıda önə fırlanan oturaraq qantel jimi ön və orta deltayabənzər əzələləri geniş diapazonda fasiləsiz yükləyir. Fırlanma komponenti nəzarətli temp və ölçülü çəki tələb edir.",
        instructions: [
          "Dayaqlı skamyada dik oturun və qantelləri ovuclar özünüzə baxacaq şəkildə çiyinlərin önündə saxlayın.",
          "Qantelləri yuxarı itələyərkən dirsəkləri yanlara açın və biləkləri rəvan şəkildə önə çevirin.",
          "Çiyinləri qulaqlara sıxmadan ovuclar önə baxan vəziyyətdə qolları baş üzərində nəzarətlə açın.",
          "Eyni trayektoriyanı əksinə izləyərək qantelləri yavaşca başlanğıc ön mövqeyə qaytarın.",
        ],
        cautions:
          "Çiyin oynağının rəvan fırlanmasını qorumaq üçün klassik qantel jimindən bir qədər yüngül çəki seçin; oynaqda sıxılma hiss etsəniz, hərəkəti dayandırın.",
      },
    },
  }),
  defineAtlasExercise({
    code: "smith-machine-overhead-press",
    tracking: "load_reps",
    resistance: "external",
    movement: "push",
    mechanics: "multi_joint",
    laterality: "bilateral",
    muscles: [
      { code: "anterior-deltoid", role: "primary" },
      { code: "lateral-deltoid", role: "primary" },
      { code: "triceps-brachii", role: "secondary" },
      { code: "upper-trapezius", role: "secondary" },
    ],
    equipment: [["smith-machine", "weight-bench"]],
    provenance: `${ATLAS_PROVENANCE_BASE} Fixed-rail vertical shoulder press enabling stable high-effort deltoid loading.`,
    sources: [
      "https://www.acsm.org/education-resources/",
      "https://exrx.net/WeightExercises/DeltoidAnterior/SMShoulderPress",
    ],
    translations: {
      en: {
        name: "Smith machine overhead press",
        description:
          "A seated overhead press performed on a guided Smith machine track that eliminates horizontal bar stabilization demands. High external stability lets lifters focus intensely on deltoid and triceps output while maintaining safety stops.",
        instructions: [
          "Center a high-incline or upright weight bench beneath the Smith bar so the bar passes cleanly just in front of your chin.",
          "Set the mechanical safety stops at collarbone level, grip the bar slightly wider than shoulder width, and rotate the wrists to unhook the bar.",
          "Lower the bar smoothly to upper-chest or chin height with forearms aligned beneath the rails.",
          "Press the bar steadily overhead to controlled elbow extension, then hook the bar securely when finished.",
        ],
        cautions:
          "Align the bench carefully before loading so the fixed rail never forces the shoulders into awkward angles, and never press behind the neck.",
      },
      az: {
        name: "Smit trenajorunda çiyin jimi",
        description:
          "Yönləndirilmiş Smit trenajoru relslərində oturaraq yerinə yetirilən çiyin jimi üfüqi tarazlıq tələbini aradan qaldırır. Yüksək sabitlik və mexaniki dayaqlar deltayabənzər əzələləri təhlükəsiz şəkildə intensiv yükləməyə şərait yaradır.",
        instructions: [
          "Dik və ya yüksək maili skamyanı Smit qrifinin altında elə yerləşdirin ki, qrif çənənin dərhal önündən rahat keçsin.",
          "Təhlükəsizlik dayaqlarını körpücük sümüyü səviyyəsinə qurun, qrifi çiyin enindən bir az geniş tutub kiliddən açın.",
          "Ön qolları relslərlə eyni müstəvidə saxlayaraq qrifi çənə və ya yuxarı sinə səviyyəsinə rəvan endirin.",
          "Qrifi yuxarıya doğru sabit itələyib dirsəkləri nəzarətlə açın, bitirdikdə isə kilidə etibarlı oturdun.",
        ],
        cautions:
          "Yük yığmazdan əvvəl skamyanın mövqeyini dəqiq yoxlayın ki, sabit rels çiyinləri qeyri-təbii bucağa məcbur etməsin; boyun arxasından jim etməyin.",
      },
    },
  }),
];
