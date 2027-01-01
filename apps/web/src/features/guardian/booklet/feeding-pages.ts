// Chapter 2, feeding: the card "Constipation and food" (4), with Dr. Samuel's answers of 2027-01-01: no stool for 5
// days instead of 7, and extra fluids only over 6 months. The others wait for the doctor
// (docs/rules/booklet-pages.md).
import type { BookletPage } from "./types.ts";

const constipation: BookletPage = {
  id: "constipation",
  chapter: "feeding",
  title: ["الإمساك الغذائي", "Constipation and food"],
  subtitle: ["حركة سهلة .. راحة لطفلك", "Easy movement, comfort for your child"],
  ages: { from: 4, to: 36 },
  intro: [
    [
      "الإمساك شائع عند الأطفال، وغالبًا ما يتحسن بتعديل النظام الغذائي والسوائل.",
      "Constipation is common in children, and it usually gets better by changing the food and fluids.",
    ],
  ],
  blocks: [
    {
      title: ["ما هو الإمساك؟", "What is constipation?"],
      text: [
        [
          "هو صعوبة أو قلة التبرز، أو براز جاف وصلب يؤلم الطفل أثناء الإخراج.",
          "It is difficult or infrequent stools, or dry, hard stools that hurt the child when they pass.",
        ],
      ],
    },
    {
      title: ["أعراض الإمساك عند الطفل", "Signs of constipation in a child"],
      list: [
        ["قلة عدد مرات التبرز (أقل من 3 مرات في الأسبوع).", "Few stools (fewer than 3 a week)."],
        ["براز صلب وجاف.", "Hard, dry stools."],
        ["ألم أو بكاء أثناء التبرز.", "Pain or crying while passing stool."],
        ["انتفاخ البطن أو صلابته.", "A swollen or hard tummy."],
        ["فقدان الشهية أو التهيج.", "Loss of appetite or irritability."],
      ],
      foot: [
        "إذا استمرت الأعراض أو صاحبها قيء أو دم في البراز، الرجاء مراجعة الطبيب.",
        "If the signs continue, or come with vomiting or blood in the stool, please see the doctor.",
      ],
    },
    {
      title: ["أسباب الإمساك الغذائي الشائعة", "Common causes related to food"],
      list: [
        [
          "الإكثار من الألبان: قد يسبب الإمساك عند بعض الأطفال.",
          "Too much dairy: may cause constipation in some children.",
        ],
        [
          "كثرة الأطعمة النشوية، مثل: الأرز الأبيض، المعكرونة، البطاطس، الموز غير الناضج.",
          "Too many starchy foods, such as white rice, pasta, potatoes and unripe bananas.",
        ],
        [
          "قلة السوائل: عدم شرب كميات كافية من الماء (للأكبر من 6 أشهر).",
          "Not enough fluids: not drinking enough water (over 6 months).",
        ],
        [
          "تأخير التبرز: حبس البراز لفترات طويلة (خاصة بعد الألم).",
          "Putting off passing stool: holding it in for a long time (especially after pain).",
        ],
        [
          "بداية إدخال الأطعمة الصلبة قبل نضوج الجهاز الهضمي.",
          "Starting solid foods before the digestive system is mature.",
        ],
        [
          "قلة الألياف: قلة تناول الخضروات والفواكه والحبوب الكاملة.",
          "Not enough fibre: eating few vegetables, fruits and whole grains.",
        ],
      ],
    },
    {
      title: ["ماذا يمكنك فعله؟", "What can you do?"],
      list: [
        [
          "زيادة السوائل (للأكبر من 6 أشهر فقط): قدمي الماء بشكل كافٍ طوال اليوم.",
          "More fluids (only over 6 months): offer enough water all day.",
        ],
        [
          "أزيدي الألياف في الطعام، مثل: الخضروات الورقية، القرنبيط، البروكلي، الفواكه الطرية (خوخ، كمثرى، برقوق).",
          "Add more fibre to the food, such as leafy vegetables, cauliflower, broccoli and soft fruits (peach, pear, plum).",
        ],
        [
          "استخدمي الحبوب الكاملة، مثل الشوفان، البرغل، خبز الحبوب الكاملة.",
          "Use whole grains, such as oats, bulgur and wholegrain bread.",
        ],
        ["شجعي الحركة والنشاط البدني.", "Encourage movement and physical activity."],
        [
          "يمكن إضافة الأطعمة الغنية بالبروبيوتيك، مثل الزبادي.",
          "You can add foods rich in probiotics, such as yoghurt.",
        ],
        [
          "تدليك البطن بلطف في اتجاه عقارب الساعة يساعد على تحفيز حركة الأمعاء.",
          "Rubbing the tummy gently in a clockwise direction helps the bowels to move.",
        ],
      ],
    },
    {
      title: ["متى يجب مراجعة الطبيب فورًا؟", "When must you see the doctor at once?"],
      tone: "warn",
      list: [
        ["لم يتبرز الطفل أكثر من 5 أيام.", "No stool for more than 5 days."],
        ["حمى.", "Fever."],
        ["ألم شديد ومتواصل.", "Severe, continuous pain."],
        ["نقص في الوزن أو عدم نمو.", "Losing weight or not growing."],
        ["قيء متكرر.", "Repeated vomiting."],
        ["وجود دم في البراز.", "Blood in the stool."],
      ],
    },
  ],
  closing: [
    [
      "نصيحة مهمة: الصبر والروتين الغذائي الصحي يساعدان طفلك على تحسين حركة أمعائه بشكل طبيعي وآمن.",
      "Important advice: patience and a healthy food routine help your child's bowels to move better, naturally and safely.",
    ],
  ],
  source: ["دليل الأم الجديدة، تغذية الطفل 4", "New Mom Handbook, feeding 4"],
};

export const FEEDING_PAGES: BookletPage[] = [constipation];
