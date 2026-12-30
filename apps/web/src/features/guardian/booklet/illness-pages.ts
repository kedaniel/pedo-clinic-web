// Chapter 4, illness and emergencies: the cards "Medicines" and "Cradle cap".
import type { BookletPage } from "./types.ts";

const medicines: BookletPage = {
  id: "medicines",
  chapter: "illness",
  title: ["الأدوية", "Medicines"],
  subtitle: ["دليل مبسط وآمن لعلاج طفلك", "A simple, safe guide to treating your child"],
  ages: { from: 0, to: 216 },
  intro: [
    [
      "الأدوية نعمة كبيرة .. لكن استخدامها الصحيح فقط هو الذي يحمي طفلك.",
      "Medicines are a great blessing, but only using them correctly protects your child.",
    ],
    [
      "لا تعطي أي دواء لطفلك إلا بعد استشارة الطبيب أو الصيدلي.",
      "Do not give your child any medicine without asking the doctor or pharmacist first.",
    ],
  ],
  blocks: [
    {
      title: ["1. خافض الحرارة", "1. Fever medicine"],
      list: [
        ["تُستخدم لخفض الحرارة وتخفيف الألم.", "Used to lower fever and relieve pain."],
        ["الأكثر أمانًا: باراسيتامول.", "The safest: paracetamol."],
        ["الجرعة حسب وزن الطفل وليس العمر.", "The dose goes by the child's weight, not age."],
        ["الالتزام بالجرعة والمدة الموصوفة.", "Keep to the prescribed dose and duration."],
      ],
      foot: ["متى يُعطى؟ عند ارتفاع الحرارة أو الألم.", "When to give it? For fever or pain."],
    },
    {
      title: ["2. المضادات الحيوية", "2. Antibiotics"],
      list: [
        ["تُستخدم لعلاج العدوى البكتيرية وليس الفيروسية.", "Used to treat bacterial infections, not viral ones."],
        ["لا توقف المضاد الحيوي عند التحسن.", "Do not stop the antibiotic when your child gets better."],
        ["أكمل المدة المحددة من الطبيب.", "Complete the duration set by the doctor."],
        ["الاستخدام الخاطئ يؤدي إلى مقاومة البكتيريا.", "Wrong use leads to resistant bacteria."],
      ],
      foot: ["لا تطلب مضادًا حيويًا بدون وصفة طبية.", "Do not ask for an antibiotic without a prescription."],
    },
    {
      title: ["3. فيتامين D", "3. Vitamin D"],
      list: [
        [
          "ضروري لنمو العظام والأسنان وتقوية المناعة.",
          "Needed for growing bones and teeth, and for stronger immunity.",
        ],
        ["يُعطى يوميًا للرضع.", "Given every day to babies."],
        [
          "الجرعة المعتادة: 400 وحدة دولية يوميًا (إلا إذا وصف الطبيب غير ذلك).",
          "The usual dose: 400 international units a day (unless the doctor prescribes otherwise).",
        ],
      ],
      foot: ["يُفضل فيتامين D على هيئة نقط.", "Vitamin D as drops is preferred."],
    },
    {
      title: ["4. الحديد", "4. Iron"],
      list: [
        ["يُعطى للوقاية أو لعلاج فقر الدم.", "Given to prevent or treat anaemia."],
        ["قد يسبب إمساكًا أو تغيير لون البراز.", "May cause constipation or change the colour of the stool."],
        [
          "يُعطى بعد الأكل مع فيتامين C لتحسين الامتصاص.",
          "Given after food with vitamin C, so the body absorbs it better.",
        ],
        ["لا تعطِ الحديد مع الحليب أو الشاي.", "Do not give iron with milk or tea."],
      ],
      foot: ["استشر الطبيب قبل البدء بالحديد.", "Ask the doctor before starting iron."],
    },
    {
      title: ["5. المحاليل", "5. Rehydration solutions (ORS)"],
      list: [
        [
          "تُستخدم لتعويض السوائل والأملاح في حالات الإسهال أو القيء.",
          "Used to replace fluids and salts in diarrhoea or vomiting.",
        ],
        ["أكثر أمانًا من العصائر والمشروبات الغازية.", "Safer than juices and fizzy drinks."],
        [
          "يُحضّر المحلول بكمية الماء المحددة على العبوة.",
          "Prepare the solution with the amount of water stated on the pack.",
        ],
      ],
      foot: ["استمرار الرضاعة الطبيعية مهم جدًا.", "Continuing to breastfeed is very important."],
    },
    {
      title: ["6. البخاخات", "6. Inhalers"],
      list: [
        [
          "تُستخدم في الربو أو الالتهابات التنفسية بإشراف الطبيب.",
          "Used for asthma or chest infections, supervised by the doctor.",
        ],
        ["استخدمها مع الـ Spacer إن وُجد.", "Use it with a spacer if there is one."],
        ["نظف البخاخ بانتظام.", "Clean the inhaler regularly."],
      ],
      foot: ["تأكد من الطريقة الصحيحة مع طبيبك.", "Check the correct way to use it with your doctor."],
    },
    {
      title: ["متى تراجع الطبيب فورًا؟", "When should you see the doctor at once?"],
      tone: "warn",
      list: [
        ["طفح جلدي، تورم في الوجه أو صعوبة في التنفس.", "A skin rash, swelling of the face or difficulty breathing."],
        [
          "قيء مستمر أو إسهال شديد بعد إعطاء الدواء.",
          "Continuous vomiting or severe diarrhoea after giving the medicine.",
        ],
        ["خمول شديد أو تغير غير طبيعي في السلوك.", "Great drowsiness or an unusual change in behaviour."],
      ],
    },
    {
      title: ["نصائح مهمة", "Important tips"],
      list: [
        [
          "احفظ الأدوية في مكان آمن بعيدًا عن متناول الأطفال.",
          "Keep medicines in a safe place, out of children's reach.",
        ],
        ["اقرأ النشرة الداخلية لكل دواء.", "Read the leaflet inside every medicine."],
        ["لا تشارك أدوية طفلك مع طفل آخر.", "Do not share your child's medicines with another child."],
      ],
    },
  ],
  closing: [
    [
      "تذكر دائمًا: سلامة طفلك أولًا .. الالتزام بتعليمات الطبيب والصيدلي هو سر العلاج الناجح.",
      "Always remember: your child's safety first. Following the doctor's and pharmacist's instructions is the secret of successful treatment.",
    ],
  ],
  source: ["دليل الأم الجديدة", "New Mom Handbook"],
};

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

export const ILLNESS_PAGES: BookletPage[] = [medicines, cradleCap];
