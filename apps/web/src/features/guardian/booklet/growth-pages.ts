// Chapter 3, growth and development: the cards "Milestones" (15) and "Toys for every age" (16).
import type { Block, BookletPage, Words } from "./types.ts";

const MOVE: Words = ["الحركة والجسم", "Movement and body"];
const TALK: Words = ["اللغة والتواصل", "Language and communication"];
const SOCIAL: Words = ["التفاعل الاجتماعي والمعرفي", "Social and thinking skills"];

const milestone = (title: Words, move: Words[], talk: Words[], social: Words[]): Block => ({
  title,
  groups: [
    { title: MOVE, list: move },
    { title: TALK, list: talk },
    { title: SOCIAL, list: social },
  ],
});

const toys = (title: Words, about: Words, examples: Words[], helps: Words[]): Block => ({
  title,
  text: [about],
  groups: [
    { title: ["أمثلة لألعاب مناسبة", "Examples of suitable toys"], list: examples },
    { title: ["تساعد على", "They help with"], list: helps },
  ],
});

const milestones: BookletPage = {
  id: "milestones",
  chapter: "growth",
  title: ["علامات التطور", "Milestones"],
  subtitle: ["معالم تساعدك على متابعة نمو طفلك", "Signs that help you follow your child's development"],
  ages: { from: 0, to: 24 },
  intro: [
    [
      "كل طفل ينمو بوتيرة خاصة، وقد يختلف التوقيت من طفل لآخر.",
      "Every child grows at their own pace, and the timing can differ from one child to another.",
    ],
    ["إذا كانت لديك أي مخاوف، استشيري الطبيب.", "If you have any worries, ask the doctor."],
  ],
  blocks: [
    milestone(
      ["شهر 1", "1 month"],
      [
        ["يرفع رأسه قليلًا عندما يكون مستلقيًا على بطنه.", "Lifts the head a little when lying on the tummy."],
        ["يحرك الذراعين والساقين.", "Moves the arms and legs."],
      ],
      [
        ["يستجيب للأصوات العالية.", "Reacts to loud sounds."],
        ["يهدأ عند سماع صوتك.", "Calms down on hearing your voice."],
      ],
      [
        ["ينظر إلى وجهك.", "Looks at your face."],
        ["يبدأ في الابتسام الاجتماعي.", "Starts to smile at people."],
      ],
    ),
    milestone(
      ["3 أشهر", "3 months"],
      [
        ["يرفع رأسه وذقنه على الساعدين.", "Lifts the head and chin, leaning on the forearms."],
        ["يفتح يديه ويحول الأشياء.", "Opens the hands and moves things."],
      ],
      [
        ["يبتسم ويضحك.", "Smiles and laughs."],
        ["يصدر أصواتًا مختلفة.", "Makes different sounds."],
      ],
      [
        ["يتابع الأشياء بعينيه.", "Follows things with the eyes."],
        ["يظهر اهتمامًا باللعب.", "Shows interest in playing."],
      ],
    ),
    milestone(
      ["6 أشهر", "6 months"],
      [
        ["يتقلب من البطن إلى الظهر والعكس.", "Rolls from tummy to back and from back to tummy."],
        ["يجلس بمساعدة.", "Sits with help."],
      ],
      [
        ["ينطق مقاطع صوتية مثل (با، دا).", "Says syllables such as “ba” and “da”."],
        ["يستجيب لاسمه.", "Responds to their name."],
      ],
      [
        ["يتعرف على المقربين.", "Recognises people close to them."],
        ["ينقل الأشياء من يد لأخرى.", "Passes things from one hand to the other."],
      ],
    ),
    milestone(
      ["9 أشهر", "9 months"],
      [
        ["يجلس دون دعم.", "Sits without support."],
        ["يبدأ في الزحف.", "Starts to crawl."],
      ],
      [
        ["يقول (ماما)، (بابا).", "Says “mama” and “baba”."],
        ["يفهم كلمات بسيطة.", "Understands simple words."],
      ],
      [
        ["يلوح بيده ويصفق.", "Waves and claps."],
        ["يبحث عن الأشياء المختفية.", "Looks for hidden things."],
      ],
    ),
    milestone(
      ["12 شهرًا", "12 months"],
      [
        ["يقف بمساعدة.", "Stands with help."],
        ["يخطو خطوات قليلة.", "Takes a few steps."],
      ],
      [
        ["يقول 1 – 3 كلمات ذات معنى.", "Says 1 – 3 words with meaning."],
        ["يتبع تعليمات بسيطة.", "Follows simple instructions."],
      ],
      [
        ["يستخدم الإشارة (لا، مع السلامة).", "Uses gestures (no, bye-bye)."],
        ["يظهر استقلالية بسيطة.", "Shows a little independence."],
      ],
    ),
    milestone(
      ["18 شهرًا", "18 months"],
      [
        ["يمشي بثبات.", "Walks steadily."],
        ["يصعد السلالم بمساعدة.", "Climbs stairs with help."],
      ],
      [
        ["يقول 10 – 20 كلمة.", "Says 10 – 20 words."],
        ["يجمع كلمتين معًا.", "Puts two words together."],
      ],
      [
        ["يلعب مع الأطفال الآخرين.", "Plays with other children."],
        ["يقلد أنشطة الكبار.", "Copies what adults do."],
      ],
    ),
    {
      title: ["متى يجب استشارة الطبيب؟", "When should you see the doctor?"],
      tone: "warn",
      list: [
        ["إذا فقد طفلك مهارة سبق أن أجادها.", "If your child loses a skill they had mastered."],
        [
          "إذا لم يصل إلى علامات التطور الأساسية لعمره.",
          "If your child does not reach the basic milestones for their age.",
        ],
        ["إذا كانت لديك أي مخاوف من نموه أو سلوكه.", "If you have any worries about your child's growth or behaviour."],
      ],
    },
    {
      title: ["نصائح تدعم تطور طفلك", "Tips that support your child's development"],
      list: [
        ["اقرئي وتحدثي مع طفلك يوميًا.", "Read and talk to your child every day."],
        ["وفري بيئة آمنة للحركة والاستكشاف.", "Give a safe place to move and explore."],
        ["غني له واستمعي لموسيقاه المفضلة.", "Sing, and listen to your child's favourite music."],
        ["أظهري الحب واهتمي بالتواصل الجسدي.", "Show love, and hold and touch your child often."],
        ["احرصي على مواعيد التطعيمات والزيارات الدورية.", "Keep the vaccination dates and the regular visits."],
      ],
    },
  ],
  closing: [
    [
      "المتابعة المنتظمة مفتاح الاطمئنان ونمو طفلك بشكل صحي وسليم.",
      "Regular follow-up is the key to peace of mind and to your child growing well.",
    ],
    ["كل خطوة صغيرة اليوم .. تبني مستقبل طفلك", "Every small step today builds your child's future"],
  ],
  source: ["دليل الأم الجديدة، الفصل الثالث، بطاقة 15", "New Mom Handbook, chapter three, card 15"],
};

const toysByAge: BookletPage = {
  id: "toys",
  chapter: "growth",
  title: ["ألعاب مناسبة لكل عمر", "Toys for every age"],
  subtitle: [
    "اللعب جزء من النمو .. اختر ما يناسب مرحلة طفلك",
    "Play is part of growing. Choose what suits your child's stage",
  ],
  ages: { from: 0, to: 36 },
  intro: [
    [
      "اللعب الآمن والمناسب يساعد طفلك على التعلم، الاستكشاف، وتنمية مهاراته الجسدية والعقلية والاجتماعية.",
      "Safe and suitable play helps your child learn, explore, and build physical, thinking and social skills.",
    ],
  ],
  blocks: [
    toys(
      ["0 – 3 أشهر", "0 – 3 months"],
      [
        "يبدأ طفلك في رؤية الألوان وسماع الأصوات ويستمتع باللمس والحركة البسيطة.",
        "Your child starts to see colours and hear sounds, and enjoys touch and simple movement.",
      ],
      [
        ["كتب قماشية", "Cloth books"],
        ["خشخيشة خفيفة", "A light rattle"],
        ["معلقات سرير ملونة", "Colourful cot mobiles"],
      ],
      [
        ["الراحة والهدوء", "Comfort and calm"],
        ["تحفيز البصر والسمع", "Stimulating sight and hearing"],
        ["تنمية الحواس", "Developing the senses"],
      ],
    ),
    toys(
      ["4 – 6 أشهر", "4 – 6 months"],
      [
        "يبدأ طفلك في مد يده والإمساك بالأشياء والتفاعل مع ما حوله.",
        "Your child starts to reach out, hold things and respond to what is around.",
      ],
      [
        ["مرايا آمنة", "Safe mirrors"],
        ["كرة ناعمة", "A soft ball"],
        ["عضاضة آمنة", "A safe teether"],
      ],
      [
        ["الفضول والاستكشاف", "Curiosity and exploring"],
        ["التنسيق بين العين واليد", "Hand and eye coordination"],
        ["تنمية العضلات اليدية", "Building the hand muscles"],
      ],
    ),
    toys(
      ["7 – 12 شهرًا", "7 – 12 months"],
      [
        "يبدأ طفلك في الجلوس والزحف والوقوف ويحب الاستكشاف والتجريب.",
        "Your child starts to sit, crawl and stand, and loves to explore and try things.",
      ],
      [
        ["سحب ودفع (عربة صغيرة)", "Pull and push toys (a small cart)"],
        ["مكعبات كبيرة وآمنة", "Large, safe blocks"],
        ["أكواب متداخلة (stacking)", "Stacking cups"],
      ],
      [
        ["تطوير التناسق", "Developing coordination"],
        ["حل المشكلات البسيطة", "Solving simple problems"],
        ["تنمية الحركة الكبرى", "Developing large movements"],
      ],
    ),
    toys(
      ["13 – 18 شهرًا", "13 – 18 months"],
      [
        "يبدأ طفلك في المشي والكلام البسيط ويحب التقليد والتفاعل.",
        "Your child starts to walk and say simple words, and loves to copy and join in.",
      ],
      [
        ["ألعاب دفع وسحب", "Push and pull toys"],
        ["مكعبات تركيب", "Building blocks"],
        ["كتب مصورة متينة", "Sturdy picture books"],
      ],
      [
        ["تحسين التوازن والحركة", "Better balance and movement"],
        ["تنمية الإبداع", "Developing creativity"],
        ["تنمية اللغة", "Developing language"],
      ],
    ),
    toys(
      ["19 – 24 شهرًا (سنتين)", "19 – 24 months (two years)"],
      [
        "يصبح طفلك أكثر استقلالية وفضولًا ويحب اللعب التخيلي.",
        "Your child becomes more independent and curious, and loves pretend play.",
      ],
      [
        ["دمى وحيوانات ناعمة", "Dolls and soft animals"],
        ["ألعاب تركيب (قطع أكبر)", "Building toys (larger pieces)"],
        ["مطبخ لعب وأدوات", "A play kitchen and tools"],
      ],
      [
        ["حل المشكلات والتركيز", "Solving problems and focusing"],
        ["المهارات الاجتماعية", "Social skills"],
        ["تنمية الخيال والإبداع", "Developing imagination and creativity"],
      ],
    ),
    toys(
      ["2 – 3 سنوات", "2 – 3 years"],
      [
        "يحب طفلك الحركة واللعب الجماعي ويبدأ في فهم القواعد.",
        "Your child loves moving and playing with others, and starts to understand rules.",
      ],
      [
        ["ألعاب دور (طبيب، مطبخ ...)", "Role play toys (doctor, kitchen ...)"],
        ["ألغاز بسيطة", "Simple puzzles"],
        ["دراجات ثلاثية", "Tricycles"],
      ],
      [
        ["التفكير والتركيز", "Thinking and focusing"],
        ["تعزيز الثقة بالنفس", "Building self-confidence"],
        ["تنمية المهارات الحركية", "Developing movement skills"],
      ],
    ),
    {
      title: ["سلامة طفلك أولًا", "Your child's safety first"],
      tone: "warn",
      list: [
        ["تجنب الألعاب ذات الحواف الحادة أو القابلة للكسر.", "Avoid toys with sharp edges or that can break."],
        ["راقب طفلك أثناء اللعب دائمًا.", "Always watch your child during play."],
        ["نظف الألعاب بانتظام للحفاظ على صحة طفلك.", "Clean toys regularly to protect your child's health."],
      ],
    },
    {
      title: ["نصائح عند اختيار الألعاب", "Tips for choosing toys"],
      list: [
        ["اختر ألعابًا آمنة ومعتمدة وخالية من الأجزاء الصغيرة.", "Choose safe, certified toys with no small parts."],
        ["تأكد من مناسبتها لعمر طفلك وقدراته.", "Make sure they suit your child's age and abilities."],
        [
          "يفضل الألعاب التي تنمي المهارات وتعزز الإبداع.",
          "Toys that build skills and encourage creativity are better.",
        ],
        ["شارك طفلك اللعب.. وجودك يصنع الفرق.", "Play with your child. Being there makes the difference."],
      ],
    },
  ],
  closing: [
    [
      "اللعب الآمن والمناسب اليوم .. يبني قدرات طفلك لمستقبل أفضل بإذن الله",
      "Safe and suitable play today builds your child's abilities for a better future, God willing",
    ],
  ],
  source: ["دليل الأم الجديدة، الفصل الثالث، بطاقة 16", "New Mom Handbook, chapter three, card 16"],
};

export const GROWTH_PAGES: BookletPage[] = [milestones, toysByAge];
