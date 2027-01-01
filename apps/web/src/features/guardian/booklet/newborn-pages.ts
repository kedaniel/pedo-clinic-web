// Chapter 1, newborn: the card "Burping" (4), with Dr. Samuel's answer of 2027-01-01 (method 4 is on the mother's
// chest). The others wait for the doctor (docs/rules/booklet-pages.md).
import type { BookletPage } from "./types.ts";

const burping: BookletPage = {
  id: "burping",
  chapter: "newborn",
  title: ["التجشؤ", "Burping"],
  subtitle: ["راحة لطفلك.. وطمأنينة لكِ", "Comfort for your baby, peace of mind for you"],
  ages: { from: 0, to: 6 },
  blocks: [
    {
      title: ["متى أجشئ طفلي؟", "When do I burp my baby?"],
      list: [
        ["بعد كل رضاعة.", "After every feed."],
        ["إذا توقف عن الرضاعة قبل أن يكمل.", "If your baby stops feeding before finishing."],
        [
          "إذا كان كثير البكاء أو يبدو منزعجًا أثناء الرضاعة.",
          "If your baby cries a lot or seems uncomfortable while feeding.",
        ],
        ["بعد كل 60 – 90 مل من الحليب.", "After every 60 – 90 ml of milk."],
      ],
      foot: [
        "ملاحظة: ليس كل الأطفال يتجشؤون بعد كل رضاعة، وهذا طبيعي.",
        "Note: not all babies burp after every feed, and this is normal.",
      ],
    },
    {
      title: ["لماذا يحتاج البيبي للتجشؤ؟", "Why does a baby need to burp?"],
      text: [
        [
          "أثناء الرضاعة يبتلع الطفل بعض الهواء مع الحليب، ويتجمع في المعدة على شكل فقاعات، مما قد يسبب له الانزعاج أو المغص.",
          "While feeding, the baby swallows some air with the milk. It gathers in the stomach as bubbles, which may cause discomfort or colic.",
        ],
      ],
      groups: [
        {
          title: ["فوائد التجشؤ", "Benefits of burping"],
          list: [
            ["يجعل الرضاعة أكثر فاعلية.", "Makes feeding more effective."],
            ["يمنع ارتجاع الحليب والتقيؤ.", "Prevents milk coming back up and vomiting."],
            ["يساعد على راحة البيبي.", "Helps the baby feel comfortable."],
            ["يقلل من الغازات والانزعاج.", "Reduces gas and discomfort."],
          ],
        },
      ],
    },
    {
      title: ["طرق التجشؤ", "Ways to burp"],
      text: [["جربي أكثر من طريقة لتعرفي ما يناسب طفلك.", "Try more than one way to find out what suits your baby."]],
      groups: [
        {
          title: ["1. فوق الكتف", "1. Over the shoulder"],
          picture: "/booklet/burping-shoulder.webp",
          list: [
            [
              "ضعي الطفل على كتفك، واجعلي ذقنه فوق كتفك، واصفي ظهره بلطف بحركات دائرية.",
              "Put the baby on your shoulder with the chin above your shoulder, and pat the back gently in circles.",
            ],
          ],
        },
        {
          title: ["2. جلوسًا على الحضن", "2. Sitting on your lap"],
          picture: "/booklet/burping-sitting.webp",
          list: [
            [
              "اجعلي الطفل يجلس مواجهة لك مستندًا على يدك، واصفي ظهره بلطف.",
              "Sit the baby facing you, leaning on your hand, and pat the back gently.",
            ],
          ],
        },
        {
          title: ["3. مستلقيًا على حضنك", "3. Lying on your lap"],
          picture: "/booklet/burping-lap.webp",
          list: [
            [
              "ضعي الطفل على بطنه على حضنك، واصفي ظهره بلطف بيدك الحرة.",
              "Put the baby on the tummy on your lap, and pat the back gently with your free hand.",
            ],
          ],
        },
        {
          title: ["4. على صدرك", "4. On your chest"],
          picture: "/booklet/burping-chest.webp",
          list: [
            [
              "اجعلي الطفل مستندًا على صدرك وأميليه قليلًا إلى الأمام، واصفي ظهره بلطف.",
              "Let the baby lean on your chest, tilt the baby slightly forward, and pat the back gently.",
            ],
          ],
        },
      ],
    },
    {
      title: ["نصائح مهمة", "Important tips"],
      list: [
        ["بعد التجشؤ يمكنك إكمال الرضاعة.", "After burping you can carry on feeding."],
        ["تأكدي من تدفق الحليب بشكل مريح (وليس سريعًا جدًا).", "Make sure the milk flows comfortably (not very fast)."],
        ["كوني لطيفة وصبورة، ولا تضغطي على طفلك.", "Be gentle and patient, and do not press on your baby."],
        ["خذي وقتك، قد يستغرق التجشؤ من 5 – 10 دقائق.", "Take your time: burping may take 5 – 10 minutes."],
      ],
    },
    {
      title: ["كيف أعرف أنه تجشأ؟", "How do I know the baby has burped?"],
      list: [
        ["تسمعين صوت «ههه» أو فقاعة.", "You hear a “hah” sound or a bubble."],
        ["ترين ارتخاءً في جسده.", "You see the body relax."],
        ["يهدأ ويبدو أكثر راحة.", "The baby calms down and looks more comfortable."],
        ["قد يخرج قليل من الحليب، وهذا طبيعي.", "A little milk may come out, and this is normal."],
      ],
    },
    {
      title: ["متى أستشير الطبيب؟", "When do I ask the doctor?"],
      tone: "warn",
      list: [
        ["إذا كان الطفل يتقيأ بكثرة أو بعنف.", "If the baby vomits a lot or forcefully."],
        ["إذا كان لا يكتسب وزنًا جيدًا.", "If the baby is not gaining weight well."],
        ["إذا كان يبكي كثيرًا بعد الرضاعة باستمرار.", "If the baby keeps crying a lot after feeds."],
        ["إذا كان هناك دم في القيء أو في البراز.", "If there is blood in the vomit or in the stool."],
      ],
    },
  ],
  closing: [
    [
      "تذكري دائمًا: التجشؤ ليس فقط لإخراج الهواء.. بل هو لحظة راحة لطفلك وأمان في كل رضعة.",
      "Always remember: burping is not only for letting air out. It is a moment of comfort for your baby, and of safety in every feed.",
    ],
  ],
  source: ["دليل الأم الجديدة 4", "New Mom Handbook 4"],
};

export const NEWBORN_PAGES: BookletPage[] = [burping];
