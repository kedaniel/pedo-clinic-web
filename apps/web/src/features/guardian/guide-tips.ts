// DRAFT tips for the month guide (Karen, 2026-12-10: "I draft, doctor reviews"). Written from public WHO and
// UNICEF parenting guidance in plain words, with no doses or clinical values. Dr. Samuel reviews every line
// before launch (TODO.md); change the text here, it ships with the next release (content.md 1).
// Order per stage: feeding, sleep, play and growing, safety (TOPICS in guide.ts).

type Words = { en: string; ar: string };

export const TIPS: Record<string, [Words, Words, Words, Words]> = {
  newborn: [
    {
      en: "Breast milk is all your baby needs now. Feed whenever your baby shows hunger, day and night.",
      ar: "لبن الأم هو كل ما يحتاجه طفلك الآن. أرضعيه كلما ظهرت عليه علامات الجوع، ليلًا ونهارًا.",
    },
    {
      en: "Newborns sleep in short stretches. Always lay your baby on the back, on a firm flat bed with nothing loose.",
      ar: "ينام المولود فترات قصيرة. ضعيه دائمًا على ظهره، على سرير ثابت ومستوٍ بلا أغطية أو وسائد سائبة.",
    },
    {
      en: "Hold, cuddle and talk to your baby. Looking at your face is your baby's favourite game.",
      ar: "احضني طفلك وكلّميه كثيرًا. النظر إلى وجهك هو لعبته المفضلة.",
    },
    {
      en: "Support your baby's head when you lift. Never shake a baby, and call the clinic if your baby has a fever.",
      ar: "اسندي رأس طفلك عند حمله، ولا تهزّيه أبدًا. اتصلي بالعيادة إذا أصابته حرارة.",
    },
  ],
  "1-3m": [
    {
      en: "Keep to breast milk only. Growth spurts can make your baby hungrier for a few days, and that is normal.",
      ar: "استمري على لبن الأم فقط. قد يجوع طفلك أكثر لأيام عند طفرات النمو، وهذا طبيعي.",
    },
    {
      en: "Start a calm bedtime routine: a bath, a feed, a song. Back to sleep, every time.",
      ar: "ابدئي روتينًا هادئًا قبل النوم: حمّام ثم رضعة ثم أغنية. ونومه على ظهره دائمًا.",
    },
    {
      en: "Give short tummy times while your baby is awake and you are watching. Smile back when your baby smiles.",
      ar: "ضعيه على بطنه دقائق قليلة وهو مستيقظ وأنتِ بجانبه. وابتسمي له حين يبتسم.",
    },
    {
      en: "Babies start to roll soon. Never leave your baby alone on a bed, sofa or changing table.",
      ar: "سيبدأ طفلك في التقلّب قريبًا. لا تتركيه وحده على سرير أو كنبة أو طاولة تغيير.",
    },
  ],
  "4-6m": [
    {
      en: "Breast milk is still enough until about six months. Ask the doctor before starting any other food.",
      ar: "لبن الأم ما زال كافيًا حتى حوالي ستة أشهر. اسألي الطبيب قبل البدء بأي طعام آخر.",
    },
    {
      en: "Many babies sleep longer at night now. Put your baby down drowsy but awake to learn to settle.",
      ar: "ينام كثير من الأطفال مدة أطول ليلًا الآن. ضعيه في سريره وهو نعسان لكن مستيقظ ليتعلّم النوم وحده.",
    },
    {
      en: "Your baby reaches, grabs and laughs. Offer safe toys to hold and read picture books together.",
      ar: "يمدّ طفلك يده ويمسك ويضحك. قدّمي له ألعابًا آمنة للإمساك واقرئي معه كتب الصور.",
    },
    {
      en: "Everything goes to the mouth now. Keep small objects, coins and batteries out of reach.",
      ar: "كل شيء يذهب إلى الفم الآن. أبعدي الأشياء الصغيرة والعملات والبطاريات عن متناوله.",
    },
  ],
  "7-9m": [
    {
      en: "Keep breastfeeding and add soft mashed foods. Offer one new food at a time and watch how your baby does.",
      ar: "استمري في الرضاعة وأضيفي أطعمة طرية مهروسة. قدّمي صنفًا جديدًا واحدًا كل مرة ولاحظي طفلك.",
    },
    {
      en: "A steady bedtime helps. Some babies wake again at this age; comfort calmly and keep the room dark.",
      ar: "موعد نوم ثابت يساعد. قد يستيقظ بعض الأطفال ليلًا في هذا العمر؛ هدّئيه بهدوء وأبقي الغرفة مظلمة.",
    },
    {
      en: "Sitting, crawling and babbling: name things you see and play peekaboo.",
      ar: "يجلس ويحبو ويناغي: سمّي له الأشياء من حوله والعبي معه لعبة الاختباء.",
    },
    {
      en: "Your baby is on the move. Cover sockets, lock cupboards and block the stairs.",
      ar: "طفلك يتحرك الآن. غطّي مقابس الكهرباء وأغلقي الخزائن وسدّي السلالم.",
    },
  ],
  "10-12m": [
    {
      en: "Offer family foods cut small and soft, three meals a day, and let your baby try to feed alone.",
      ar: "قدّمي أكل العائلة مقطّعًا صغيرًا وطريًا، ثلاث وجبات يوميًا، ودعيه يحاول الأكل بنفسه.",
    },
    {
      en: "Two naps a day is common. Keep the same bedtime routine, even on busy days.",
      ar: "قيلولتان في اليوم أمر شائع. حافظي على روتين النوم نفسه حتى في الأيام المزدحمة.",
    },
    {
      en: "First steps and first words may come soon. Praise each try and talk about what you are doing.",
      ar: "قد تأتي الخطوات والكلمات الأولى قريبًا. امدحي كل محاولة وتكلّمي عمّا تفعلينه.",
    },
    {
      en: "Keep medicines, cleaners and hot drinks up high. Never leave your baby alone near water.",
      ar: "ضعي الأدوية والمنظفات والمشروبات الساخنة في مكان عالٍ. ولا تتركيه وحده قرب الماء أبدًا.",
    },
  ],
  "1-2y": [
    {
      en: "Your toddler eats with the family now. Offer water and a variety of foods; small appetites are normal.",
      ar: "يأكل طفلك مع العائلة الآن. قدّمي الماء وأصنافًا متنوعة؛ قلة الشهية أحيانًا أمر طبيعي.",
    },
    {
      en: "One afternoon nap and a regular bedtime help. Keep screens away before sleep.",
      ar: "قيلولة واحدة بعد الظهر وموعد نوم ثابت يساعدان. أبعدي الشاشات قبل النوم.",
    },
    {
      en: "Read, sing and play every day. Simple choices (this shirt or that one?) build confidence.",
      ar: "اقرئي وغنّي والعبي معه كل يوم. الاختيارات البسيطة (هذا القميص أم ذاك؟) تبني ثقته.",
    },
    {
      en: "Use a car seat on every trip, and keep windows and balconies locked.",
      ar: "استخدمي كرسي السيارة في كل مشوار، وأغلقي النوافذ والشرفات جيدًا.",
    },
  ],
  "2-5y": [
    {
      en: "Three meals and healthy snacks, with fruit and vegetables every day. Sweets and juice are treats, not daily.",
      ar: "ثلاث وجبات ووجبات خفيفة صحية، مع الفاكهة والخضار كل يوم. الحلوى والعصير للمناسبات لا يوميًا.",
    },
    {
      en: "A calm bedtime story and the same wake-up time help your child sleep well.",
      ar: "حكاية هادئة قبل النوم وموعد استيقاظ ثابت يساعدان طفلك على النوم جيدًا.",
    },
    {
      en: "Active play every day: running, climbing, ball games. Limit screen time and watch together.",
      ar: "لعب نشيط كل يوم: جري وتسلّق ولعب بالكرة. قلّلي وقت الشاشات وشاهدي معه.",
    },
    {
      en: "Teach road safety by holding hands, and teach your child their full name and your phone number.",
      ar: "علّميه أمان الطريق بإمساك يده، وعلّميه اسمه الكامل ورقم هاتفك.",
    },
  ],
  "5y+": [
    {
      en: "A good breakfast helps at school. Pack water and fruit instead of sugary drinks.",
      ar: "فطور جيد يساعده في المدرسة. ضعي له الماء والفاكهة بدل المشروبات السكرية.",
    },
    {
      en: "School children need plenty of sleep. Keep phones and tablets out of the bedroom at night.",
      ar: "يحتاج طفل المدرسة إلى نوم كافٍ. أبعدي الهواتف والأجهزة عن غرفة النوم ليلًا.",
    },
    {
      en: "An hour of active play a day keeps bodies and minds strong. Ask about their day and listen.",
      ar: "ساعة من اللعب النشيط يوميًا تقوّي الجسم والعقل. اسأليه عن يومه واستمعي إليه.",
    },
    {
      en: "Helmets for bikes, seat belts in cars, and a grown-up nearby when swimming.",
      ar: "خوذة عند ركوب الدراجة، وحزام الأمان في السيارة، وشخص كبير قريب عند السباحة.",
    },
  ],
};
