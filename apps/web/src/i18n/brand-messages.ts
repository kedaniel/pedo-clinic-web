// Words on the staff header and the welcome band (Karen, 2026-12-11), English and Arabic.

export const brandEn = {
  "brand.morning": "Good morning, {name}",
  "brand.evening": "Good evening, {name}",
  "brand.counters": "Filter the queue",
  "brand.signedInAs": "Signed in as {name}",
};

export const brandAr: Record<keyof typeof brandEn, string> = {
  "brand.morning": "صباح الخير، {name}",
  "brand.evening": "مساء الخير، {name}",
  "brand.counters": "تصفية قائمة اليوم",
  "brand.signedInAs": "تم تسجيل الدخول باسم {name}",
};
