import { AppwriteException } from "node-appwrite";

/** Turns an Appwrite / runtime error into a short Arabic message for the UI. */
export function arabicError(e: unknown, fallback = "صار خطأ غير متوقع، حاول مرة ثانية"): string {
  if (e instanceof Error && e.message === "APPWRITE_NOT_CONFIGURED") {
    return "المنصة غير مربوطة بـ Appwrite بعد. أكمل ملف .env.local حسب دليل الإعداد.";
  }
  if (e instanceof AppwriteException) {
    switch (e.type) {
      case "user_invalid_credentials":
        return "البريد أو رقم الهاتف أو كلمة المرور غير صحيحة";
      case "user_already_exists":
      case "user_email_already_exists":
      case "user_phone_already_exists":
        return "هذا البريد أو رقم الهاتف مسجّل من قبل";
      case "user_invalid_token":
      case "user_invalid_code":
        return "الكود غير صحيح أو انتهت صلاحيته، اطلب كوداً جديداً";
      case "user_blocked":
        return "هذا الحساب موقوف";
      case "general_rate_limit_exceeded":
        return "محاولات كثيرة، انتظر قليلاً ثم حاول";
      case "row_already_exists":
      case "document_already_exists":
        return "هذا العنصر موجود من قبل";
      case "team_invite_already_exists":
      case "membership_already_confirmed":
        return "هذا الشخص عضو في المدرسة من قبل";
      case "storage_file_type_unsupported":
        return "نوع الملف غير مسموح";
      case "storage_invalid_file_size":
        return "حجم الملف أكبر من المسموح";
      case "function_not_found":
        return "دالة توليد الشعار غير موجودة على Appwrite. شغّل سكربت الإعداد.";
      case "user_unauthorized":
        return "ليست لديك صلاحية لهذا الإجراء";
    }
    if (e.code === 401) return "انتهت الجلسة، سجّل دخولك مرة ثانية";
    if (e.code === 404) return "العنصر غير موجود أو ليست لديك صلاحية عليه";
    if (e.code === 409) return "هذا العنصر موجود من قبل";
  }
  return fallback;
}
