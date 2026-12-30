// Chapter 4, illness and emergencies: the card "Cradle cap". The others wait for the doctor
// (docs/rules/booklet-pages.md).
import type { BookletPage } from "./types.ts";

const cradleCap: BookletPage = {
  id: "cradle-cap",
  chapter: "illness",
  title: ["كيف تتعاملين مع القشرة الدهنية عند الرضع (Cradle Cap)", "How to care for cradle cap in babies"],
  subtitle: ["نصيحة طبية من دكتورك", "Medical advice from your doctor"],
  ages: { from: 0, to: 12 },
  intro: [
    [
      "القشرة الدهنية (Cradle Cap) حالة شائعة وغير خطيرة تصيب فروة رأس الرضيع.",
      "Cradle cap is a common, harmless condition of a baby's scalp.",
    ],
    [
      "ليست بسبب قلة النظافة، وليست معدية، وغالبًا تختفي تلقائيًا مع الوقت.",
      "It is not caused by poor hygiene, it is not contagious, and it usually goes away by itself with time.",
    ],
  ],
  blocks: [
    {
      title: ["العناية المنزلية (الخطوة الأولى)", "Care at home (the first step)"],
      ordered: true,
      list: [
        [
          "اغسلي فروة الرأس باستخدام شامبو أطفال لطيف 2–3 مرات أسبوعيًا.",
          "Wash the scalp with a gentle baby shampoo 2–3 times a week.",
        ],
        [
          "قبل الحمام بـ 15-30 دقيقة ضعي كمية صغيرة من زيت معدني أو زيت أطفال (Baby oil) أو الفازلين على القشور لتليينها.",
          "15-30 minutes before the bath, put a small amount of mineral oil, baby oil or Vaseline on the scales to soften them.",
        ],
        [
          "بعد التليين استخدمي فرشاة أطفال ناعمة أو مشطًا بأسنان ناعمة لإزالة القشور بلطف. لا تحاولي إزالة كل القشور في جلسة واحدة.",
          "Once they are soft, use a soft baby brush or a soft-toothed comb to remove the scales gently. Do not try to remove all the scales in one go.",
        ],
        [
          "اشطفي الشعر جيدًا وتأكدي من إزالة أي بقايا للزيوت أو الشامبو.",
          "Rinse the hair well and make sure no oil or shampoo is left.",
        ],
      ],
    },
    {
      title: ["راجعي الطبيب إذا لاحظتِ ما يلي", "See the doctor if you notice any of these"],
      tone: "warn",
      list: [
        [
          "امتدت القشور إلى الوجه أو خلف الأذن أو الجسم بشكل ملحوظ.",
          "The scales have clearly spread to the face, behind the ears or the body.",
        ],
        ["احمرار شديد أو تورم.", "Strong redness or swelling."],
        ["خروج صديد أو رائحة كريهة.", "Pus or a bad smell."],
        ["حكة شديدة أو انزعاج واضح للطفل.", "Strong itching, or your baby is clearly uncomfortable."],
        ["عدم تحسن الحالة بعد عدة أسابيع من العناية المنزلية.", "No improvement after several weeks of care at home."],
        ["قشور سميكة جدًا أو متكررة بشكل مستمر.", "Scales that are very thick or keep coming back."],
      ],
    },
    {
      title: ["ممنوعات", "Do not"],
      tone: "warn",
      list: [
        [
          "لا تستخدمي الأظافر أو أي أداة حادة لتقشير القشور؛ حتى لا تسبب جروحًا أو عدوى.",
          "Do not use your nails or anything sharp to peel the scales, so as not to cause wounds or infection.",
        ],
        [
          "لا تستخدمي الزيوت العطرية أو الأعشاب أو الخلطات المنزلية.",
          "Do not use essential oils, herbs or home-made mixtures.",
        ],
        [
          "لا تتركي الزيت على فروة الرأس لفترات طويلة دون غسل، حتى لا يزيد تراكمه المشكلة.",
          "Do not leave oil on the scalp for long without washing, because its build-up can make the problem worse.",
        ],
      ],
    },
    {
      title: ["هل يحتاج علاج دوائي؟", "Does it need medicine?"],
      text: [["في الحالات البسيطة لا يحتاج الطفل لأي علاج دوائي.", "In mild cases the baby needs no medicine."]],
      foot: ["برجاء استشارة الطبيب المعالج", "Please ask your doctor"],
    },
    {
      title: ["معلومة مهمة", "Good to know"],
      text: [
        [
          "قد يعود الـ Cradle Cap مرة أخرى بعد تحسن الحالة. وهذا لا يعني أن العلاج فشل، بل هو جزء من طبيعة الحالة.",
          "Cradle cap may come back after it improves. This does not mean the treatment failed. It is part of the condition.",
        ],
        ["وغالبًا تختفي نهائيًا خلال السنة الأولى من العمر.", "It usually goes away for good during the first year."],
      ],
    },
  ],
  closing: [
    [
      "أنا هنا دائمًا لدعمك والإجابة عن أي استفسار، فلا تترددي في التواصل معي.",
      "I am always here to support you and answer any question, so do not hesitate to contact me.",
    ],
    ["مع خالص اهتمامي بصحة طفلك", "With sincere care for your child's health"],
  ],
  signed: true,
  source: ["بطاقة القشرة الدهنية", "Cradle cap card"],
};

export const ILLNESS_PAGES: BookletPage[] = [cradleCap];
