export function SetupNotice() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="glass max-w-lg p-8 text-center">
        <h1 className="font-display text-3xl gold-text">المنصة غير مربوطة بـ Appwrite</h1>
        <p className="mt-3 text-white/70">
          انسخ الملف <code dir="ltr">.env.example</code> باسم <code dir="ltr">.env.local</code> واكتب فيه بيانات مشروع Appwrite،
          ثم شغّل <code dir="ltr">npm run appwrite:setup</code>. التفاصيل في ملف README.
        </p>
      </div>
    </main>
  );
}
