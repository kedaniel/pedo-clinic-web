// Words of the growth chart (growth.md), English and Arabic. Merged into messages.ts like the staff words.

export const growthEn = {
  "growth.title": "Growth",
  "growth.weight": "Weight",
  "growth.height": "Length / height",
  "growth.head": "Head",
  "growth.bmi": "BMI",
  "growth.unitweight": "kg",
  "growth.unitheight": "cm",
  "growth.unithead": "cm",
  "growth.unitbmi": "kg/m²",
  "growth.months": "{n} m",
  "growth.years": "{n} y",
  "growth.parentCard": "How {name} is growing",
  "growth.none": "No measurements yet. They appear after visits.",
  "growth.latest": "Last: {value} {unit} on {day}, percentile {p}.",
  "growth.chartLabel": "{name}'s {what} on the WHO chart",
  "growth.parentHint":
    "Each dot is a visit. The green band is where most healthy children of the same age are; the line in the middle is the average. Ask the doctor about anything that worries you.",
  "growth.source": "WHO growth standards (to 5 years) and WHO growth reference (5 to 19 years).",
  "visit.height": "Length or height (cm)",
  "visit.head": "Head circumference (cm)",
};

export const growthAr: Record<keyof typeof growthEn, string> = {
  "growth.title": "النمو",
  "growth.weight": "الوزن",
  "growth.height": "الطول",
  "growth.head": "محيط الرأس",
  "growth.bmi": "مؤشر كتلة الجسم",
  "growth.unitweight": "كجم",
  "growth.unitheight": "سم",
  "growth.unithead": "سم",
  "growth.unitbmi": "كجم/م²",
  "growth.months": "{n} ش",
  "growth.years": "{n} س",
  "growth.parentCard": "كيف ينمو {name}",
  "growth.none": "لا توجد قياسات بعد. تظهر بعد الزيارات.",
  "growth.latest": "آخر قياس: {value} {unit} يوم {day}، المئين {p}.",
  "growth.chartLabel": "{what} {name} على منحنى منظمة الصحة العالمية",
  "growth.parentHint":
    "كل نقطة زيارة. المنطقة الخضراء هي حيث يكون معظم الأطفال الأصحاء في نفس العمر، والخط في المنتصف هو المتوسط. اسألي الطبيب عن أي شيء يقلقك.",
  "growth.source": "معايير النمو لمنظمة الصحة العالمية (حتى 5 سنوات) ومرجع النمو (من 5 إلى 19 سنة).",
  "visit.height": "الطول (سم)",
  "visit.head": "محيط الرأس (سم)",
};
