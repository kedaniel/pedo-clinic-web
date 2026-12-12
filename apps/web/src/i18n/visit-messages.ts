// Words for the visit screen review (Karen, 2026-12-11): safety chips, Finish visit, the allergy dialog and the
// early-vaccine check. English and Arabic; neutral wording on doctor screens.

export const visitEn = {
  "visit.noAllergies": "No known allergies",
  "comment.visibility": "Who sees this note",
  "visit.measurements": "Today's measurements",
  "visit.suggested": "Suggested",
  "visit.finish": "Finish visit",
  "visit.finishHint": "Marks the child as seen so the desk can collect the bill. Notes stay editable for 24 hours.",
  "visit.finished": "Visit finished. The desk can collect the bill.",
  "visit.backToQueue": "Back to Today's queue",
  "header.weighToday": "Weigh today",
  "rx.allergyTitle": "Allergy warning",
  "rx.allergyBody": "{medicine} or its group is on this child's allergy list. Keep it only if you have checked.",
  "rx.keep": "I checked, keep it",
  "rx.remove": "Remove this medicine",
  "rx.allergyKept": "Allergy checked by the doctor.",
  "vax.notDueYet": "{name} is not due until {day}. Give it today?",
  "vax.giveAnyway": "Yes, give today",
  "queue.finished": "Finished",
  "desk.seen": "Seen",
};

export const visitAr: Record<keyof typeof visitEn, string> = {
  "visit.noAllergies": "لا توجد حساسية معروفة",
  "comment.visibility": "من يرى هذه الملاحظة",
  "visit.measurements": "قياسات اليوم",
  "visit.suggested": "مقترح",
  "visit.finish": "إنهاء الزيارة",
  "visit.finishHint": "يسجّل أن الطفل تم الكشف عليه ليحصّل الاستقبال الفاتورة. تبقى الملاحظات قابلة للتعديل 24 ساعة.",
  "visit.finished": "انتهت الزيارة. يمكن للاستقبال تحصيل الفاتورة.",
  "visit.backToQueue": "العودة إلى قائمة اليوم",
  "header.weighToday": "قياس الوزن اليوم",
  "rx.allergyTitle": "تحذير حساسية",
  "rx.allergyBody": "{medicine} أو مجموعته في قائمة حساسية الطفل. أبقِه فقط بعد المراجعة.",
  "rx.keep": "راجعت، أبقِه",
  "rx.remove": "احذف هذا الدواء",
  "rx.allergyKept": "راجع الطبيب الحساسية.",
  "vax.notDueYet": "موعد {name} يوم {day}. هل تعطيه اليوم؟",
  "vax.giveAnyway": "نعم، أعطه اليوم",
  "queue.finished": "انتهت",
  "desk.seen": "تم الكشف",
};
