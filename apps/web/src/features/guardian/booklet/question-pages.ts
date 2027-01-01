// Chapter 5, mothers' questions: the cards "Teeth, potty, screens and teething" and "Sea, sunblock and sun".
import type { BookletPage } from "./types.ts";

const everyday: BookletPage = {
  id: "teeth-potty-screens",
  chapter: "questions",
  title: ["الأسنان والبوتي والشاشات والتسنين", "Teeth, potty, screens and teething"],
  subtitle: ["أسئلة الأمهات وإجابات مهمة", "Mothers' questions and important answers"],
  ages: { from: 4, to: 24 },
  blocks: [
    {
      title: ["1. إمتى أغسل أسنان الطفل؟", "1. When do I brush my child's teeth?"],
      text: [
        [
          "بمجرد ظهور أول سنة، باستخدام فرشاة ناعمة وكمية صغيرة جدًا من معجون الأسنان المحتوي على الفلورايد (بحجم حبة أرز).",
          "As soon as the first tooth appears, with a soft brush and a very small amount of fluoride toothpaste (the size of a grain of rice).",
        ],
      ],
    },
    {
      title: ["2. إمتى الطفل يقعد على الـ Potty؟", "2. When does a child sit on the potty?"],
      text: [
        [
          "عادة بين 18–24 شهرًا عندما تظهر علامات الاستعداد، وليس قبل ذلك بشكل روتيني.",
          "Usually between 18–24 months, when the signs of being ready appear, and not routinely before that.",
        ],
      ],
      groups: [
        {
          title: ["علامات الاستعداد:", "Signs of being ready:"],
          list: [
            ["يبقى حفاضه جافًا لفترات أطول", "The nappy stays dry for longer"],
            ["يخبرك عند التبول أو البراز", "Tells you about passing urine or stool"],
            ["يقلد الكبار", "Copies adults"],
            ["يستطيع الجلوس والثبات", "Can sit and stay steady"],
          ],
        },
      ],
    },
    {
      title: ["3. هل ينفع يشوف موبايل أو تلفزيون؟", "3. Is it all right to watch a phone or television?"],
      text: [
        [
          "أقل من 18 شهرًا: يفضل تجنب الشاشات تمامًا (باستثناء مكالمات الفيديو مع العائلة).",
          "Under 18 months: it is better to avoid screens completely (except video calls with the family).",
        ],
      ],
    },
    {
      title: ["4. هل التسنين يسبب حرارة؟", "4. Does teething cause a fever?"],
      text: [
        [
          "التسنين قد يسبب ارتفاعًا بسيطًا في الحرارة وعدم راحة الطفل، لكنه لا يسبب حرارة مرتفعة أو إسهالًا شديدًا.",
          "Teething may cause a slight rise in temperature and discomfort, but it does not cause a high fever or severe diarrhoea.",
        ],
      ],
    },
    {
      title: ["إذا تجاوزت الحرارة 38°C", "If the temperature goes above 38°C"],
      tone: "warn",
      text: [
        [
          "أو ظهرت أعراض أخرى، يجب البحث عن سبب آخر واستشارة الطبيب.",
          "Or if other symptoms appear, look for another cause and see the doctor.",
        ],
      ],
    },
  ],
  closing: [
    [
      "كل خطوة صغيرة في رعايتك اليومية تصنع فرقًا كبيرًا في صحة وسعادة طفلك",
      "Every small step in your daily care makes a big difference to your child's health and happiness",
    ],
  ],
  signed: true,
  source: ["دليل تغذية الطفل: أسئلة الأمهات", "Child nutrition guide: mothers' questions"],
};

const seaAndSun: BookletPage = {
  id: "sea-and-sun",
  chapter: "questions",
  title: ["البحر وواقي الشمس والشمس", "Sea, sunblock and sun"],
  subtitle: [
    "أسئلة الأمهات وإجابات مهمة، للحفاظ على صحة وسلامة طفلك",
    "Mothers' questions and important answers, to keep your child healthy and safe",
  ],
  ages: { from: 0, to: 60 },
  blocks: [
    {
      title: ["1. إمتى ينفع الطفل ينزل البحر أو الـ Pool؟", "1. When can my child go in the sea or the pool?"],
      groups: [
        {
          title: ["بعد عمر 6 أشهر يمكن نزوله إذا:", "After 6 months it is possible if:"],
          list: [
            ["مع وجود إشراف مباشر طوال الوقت", "There is direct supervision all the time"],
            ["درجة حرارة الجو والمياه مناسبة", "The air and water temperature are suitable"],
            ["المياه نظيفة وآمنة", "The water is clean and safe"],
            ["الطفل بصحة جيدة", "The child is in good health"],
          ],
        },
      ],
      foot: [
        "يفضل أن تكون أول مرة لمدة 10–15 دقيقة ثم تزداد تدريجيًا حسب تحمل الطفل.",
        "The first time is best kept to 10–15 minutes, then longer little by little as your child tolerates it.",
      ],
    },
    {
      title: ["قبل عمر 6 أشهر", "Before 6 months"],
      tone: "warn",
      text: [
        [
          "لا يُنصح عادة (ولكن من الممكن) بنزول البحر أو حمام السباحة قبل عمر 6 أشهر.",
          "Going in the sea or a swimming pool is not usually advised (but is possible) before 6 months.",
        ],
      ],
    },
    {
      title: ["2. إمتى أستخدم الـ Sunblock؟", "2. When do I use sunblock?"],
      groups: [
        {
          title: ["بعد عمر 6 أشهر", "After 6 months"],
          list: [
            ["استخدم واقي شمس واسع الطيف SPF 30 أو أكثر.", "Use a broad-spectrum sunscreen, SPF 30 or more."],
            [
              "يفضل الأنواع المعدنية المحتوية على Titanium Dioxide أو Zinc Oxide.",
              "Mineral types with titanium dioxide or zinc oxide are better.",
            ],
            ["يوضع قبل الخروج بـ 15–30 دقيقة.", "Put it on 15–30 minutes before going out."],
            ["يُعاد كل ساعتين وبعد السباحة أو التعرق.", "Repeat every two hours, and after swimming or sweating."],
          ],
        },
        {
          title: ["قبل عمر 6 أشهر", "Before 6 months"],
          list: [
            ["يفضل تجنب التعرض المباشر للشمس.", "It is better to avoid direct sun."],
            ["الاعتماد على الظل والملابس والقبعة.", "Rely on shade, clothes and a hat."],
            [
              "إذا تعذر توفير الظل أو الملابس الواقية، يمكن وضع كمية صغيرة من واقي شمس معدني على المناطق المكشوفة بعد استشارة الطبيب أو عند الضرورة.",
              "If shade or protective clothes are not possible, a small amount of mineral sunscreen can go on the uncovered areas, after asking the doctor or when necessary.",
            ],
          ],
        },
      ],
    },
    {
      title: ["3. إمتى أفضل وقت للشمس؟", "3. When is the best time for sun?"],
      text: [
        ["أفضل وقت: قبل الساعة 10 صباحًا أو بعد الساعة 4 عصرًا.", "The best time: before 10 am or after 4 pm."],
        ["وتجنب التعرض للشمس وقت الذروة (10 صباحًا – 4 عصرًا).", "Avoid the sun at its strongest (10 am – 4 pm)."],
      ],
    },
  ],
  closing: [
    [
      "حماية طفلك من الشمس والمياه النظيفة خطوة مهمة لنموه بصحة وسلامة.",
      "Protecting your child from the sun, and clean water, are an important step to growing up healthy and safe.",
    ],
  ],
  signed: true,
  source: ["أسئلة الأمهات وإجابات مهمة", "Mothers' questions and important answers"],
};

export const QUESTION_PAGES: BookletPage[] = [everyday, seaAndSun];
