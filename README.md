# تحدي: منصة المسابقات المدرسية

منصة ويب لإدارة المسابقات بين شعب المدرسة، تعمل على **Next.js 16** و **Appwrite**.

> **المرحلة الحالية: المرحلة 1** (قاعدة البيانات، تسجيل الدخول، المدرسة والصفوف والشعب والمعلمين، وتوليد درع الشعبة تلقائياً).
> المراحل القادمة: 2 بنك الأسئلة، 3 إنشاء المسابقة وشاشة المقدم، 4 شاشة العرض والمؤثرات، 5 الصفحة الرئيسية والإحصائيات.

---

## ما الذي تحتاجه

- Node.js 20 أو أحدث (يفضّل 22).
- حساب Appwrite (Cloud على cloud.appwrite.io أو سيرفر خاص بإصدار 1.9 أو أحدث).

## التشغيل لأول مرة (خطوة بخطوة)

### 1) أنشئ مشروع Appwrite
1. ادخل لوحة Appwrite وأنشئ مشروعاً جديداً.
2. من **Overview** انسخ:
   - **API Endpoint** (مثل `https://fra.cloud.appwrite.io/v1`)
   - **Project ID**
3. من **Overview > Integrations > Platforms** أضف منصة **Web** واكتب اسم الموقع:
   - أثناء التطوير: `localhost`
   - عند النشر: نطاق موقعك.

### 2) أنشئ مفتاح API (يبقى على جهازك فقط)
من **Overview > Integrations > API keys** أنشئ مفتاحاً بالصلاحيات التالية:

| المجموعة | الصلاحيات |
|---|---|
| Auth | `users.read`, `users.write`, `teams.read`, `teams.write` |
| Database | `databases.read`, `databases.write`, `tables.read`, `tables.write`, `columns.read`, `columns.write`, `indexes.read`, `indexes.write`, `rows.read`, `rows.write` |
| Storage | `buckets.read`, `buckets.write`, `files.read`, `files.write` |
| Functions | `functions.read`, `functions.write`, `execution.read`, `execution.write` |

> لا تشارك هذا المفتاح مع أحد ولا ترفعه إلى GitHub. ملف `.env.local` مستثنى من git.

### 3) جهّز ملف البيئة
```bash
cp .env.example .env.local
```
ثم املأ القيم في `.env.local`:
- `NEXT_PUBLIC_APPWRITE_ENDPOINT` و `NEXT_PUBLIC_APPWRITE_PROJECT_ID`: من الخطوة 1.
- `APPWRITE_API_KEY`: المفتاح من الخطوة 2.
- `SUPER_ADMIN_EMAIL`: بريدك أنت (مالك المنصة).
- `SEED_ADMIN_EMAIL` و `SEED_ADMIN_PASSWORD`: بريد وكلمة مرور تختارهما لحساب المدرسة التجريبية (اختياري).

### 4) ثبّت الحزم وابنِ قاعدة البيانات
```bash
npm install
npm run appwrite:setup
```
السكربت ينشئ كل شيء تلقائياً، ويمكن تشغيله أكثر من مرة بأمان (يضيف الناقص فقط):
- قاعدة البيانات `tahaddi` وجداولها التسعة مع الأعمدة والفهارس.
- مخازن الملفات الثلاثة.
- دالة توليد الدرع `generate-section-logo` مع رفع كودها.
- علامة `superadmin` على حسابك إذا كان مسجلاً.

لإعادة رفع كود الدالة بعد تعديله: `npm run appwrite:setup -- --redeploy`

### 5) شغّل المنصة
```bash
npm run dev
```
افتح `http://localhost:3000` ثم:
1. اضغط **حساب جديد** وسجّل ببريدك (نفس `SUPER_ADMIN_EMAIL`).
2. شغّل `npm run appwrite:setup` مرة ثانية حتى يأخذ حسابك صلاحية مالك المنصة.
3. من لوحة التحكم أنشئ مدرستك، ثم الصفوف، ثم الشعب. درع كل شعبة يتولد تلقائياً.

### 6) بيانات تجريبية (اختياري)
```bash
npm run seed
```
ينشئ مدرسة تجريبية في الفلوجة مع حساب مديرها، وثلاثة صفوف (الخامس العلمي، السادس العلمي، الخامس الأدبي)، وأربع شعب لكل صف بدروعها، وقائمة المواد الدراسية.
الأسئلة المئة التجريبية تُضاف لهذا السكربت في المرحلة 2 (بنك الأسئلة).

---

---

## رفع المنصة على الإنترنت عبر Appwrite Sites

المنصة تشتغل على **Appwrite Sites** مباشرة (يدعم Next.js مع السيرفر). كل الخطوات من حسابك، ومفتاح الـ API يبقى داخل إعدادات الموقع في Appwrite.

### الطريقة الأولى: من GitHub (الأسهل، وكل تحديث يرتفع تلقائياً)
1. ارفع مجلد المشروع إلى مستودع **خاص** في GitHub (ملف `.env.local` لا يرتفع لأنه مستثنى).
2. في لوحة Appwrite افتح **Sites** ثم **Create site** واختر **Connect a repository** واربط حساب GitHub واختر المستودع.
3. الإعدادات:
   - Framework: **Next.js**
   - Install command: `npm install`
   - Build command: `npm run build`
   - Runtime: Node 22 (أو أحدث نسخة متاحة)
4. في **Environment variables** أضف نفس متغيرات `.env.local`:
   `NEXT_PUBLIC_APPWRITE_ENDPOINT` و `NEXT_PUBLIC_APPWRITE_PROJECT_ID` و `APPWRITE_API_KEY` و `APPWRITE_DATABASE_ID`.
   علّم `APPWRITE_API_KEY` كمتغير سري (Secret) إذا ظهر لك الخيار.
5. اضغط **Deploy**. بعد انتهاء البناء يعطيك Appwrite رابطاً مثل `https://tahaddi.appwrite.network`.
6. من **Overview > Integrations > Platforms** أضف منصة Web باسم هذا النطاق (تحتاجها شاشة العرض المباشر من المرحلة 3).

### الطريقة الثانية: من جهازك بأداة Appwrite CLI
```bash
npm install -g appwrite-cli
appwrite login
appwrite init sites      # اختر Next.js واربطه بهذا المجلد
appwrite push sites
```
ثم أضف متغيرات البيئة من صفحة الموقع في اللوحة كما في الخطوة 4 أعلاه، وأعد النشر.

> قبل الرفع شغّل `npm run appwrite:setup` مرة واحدة على الأقل من جهازك حتى تكون قاعدة البيانات جاهزة.

## نسخة العرض (بدون Appwrite)

للمعاينة السريعة بدون أي حساب، توجد نسخة عرض تستخدم نفس الشاشات ببيانات تجريبية داخل المتصفح:
```bash
npm run demo:build    # تنتج مجلد demo-dist فيه index.html
npm run demo:check    # فحص أن كل صفحات العرض تشتغل
```
افتح `demo-dist/index.html` من خلال أي خادم ملفات بسيط (مثل `npx serve demo-dist`). التعديلات في نسخة العرض تبقى في المتصفح فقط.

---

## الأدوار والصلاحيات

| الدور | كيف يُعطى | ماذا يستطيع |
|---|---|---|
| مالك المنصة (Super Admin) | علامة `superadmin` على الحساب عبر سكربت الإعداد | يرى كل المدارس من صفحة `/admin` |
| مدير المدرسة | من ينشئ المدرسة يصبح مديرها (دور `owner` و `admin` في فريق المدرسة) | يدير المدرسة والصفوف والشعب والمعلمين |
| معلم / مقدم | يضيفه المدير من صفحة المعلمين (دور `teacher`) | يرى بيانات مدرسته (المسابقات في المرحلة 3) |

- كل مدرسة = **فريق (Team)** في Appwrite.
- كل صف في الجداول يحمل صلاحيات على مستوى الصف نفسه: القراءة لفريق المدرسة، والتعديل لمديريها فقط. لا ترى مدرسة بيانات مدرسة أخرى.
- عند إضافة معلم ببريد جديد ينشأ له حساب بكلمة مرور أولية يكتبها المدير ويسلّمها له.

## الجداول

> في Appwrite 1.9 تغيّرت التسمية: **Collections** صارت **Tables**، و **Documents** صارت **Rows**، و **Attributes** صارت **Columns**. المنصة تستخدم الواجهة الجديدة (TablesDB).

| الجدول | الغرض |
|---|---|
| `schools` | بيانات المدرسة والشعار والألوان ومعرّف فريقها |
| `grades` | الصفوف (المرحلة 1 إلى 6، والفرع علمي أو أدبي أو عام) |
| `sections` | الشعب: الحرف واللون والدرع |
| `subjects` | المواد الدراسية (مشتركة بين المدارس) |
| `questions` | بنك الأسئلة (يُستخدم من المرحلة 2) |
| `competitions` | المسابقات وحالتها المباشرة |
| `competition_questions` | أسئلة كل مسابقة وترتيبها |
| `competition_events` | سجل أحداث المسابقة (إجابة، نقاط، وسائل مساعدة) |
| `section_stats` | إحصائيات الشعب للوحة الصدارة |

مخازن الملفات: `school-logos` و `section-logos` (5 ميغابايت للصور) و `question-media` (20 ميغابايت للصور والصوت والفيديو).

## درع الشعبة

الدالة `appwrite/functions/generate-section-logo` ترسم درعاً لكل شعبة: قالب الدرع ملوّن بلون الشعبة، وحرف الشعبة في الوسط، واسم الصف على شريط ذهبي، ثم ترفع الصورة وتربطها بالشعبة.
يستطيع المدير من صفحة الشعب إعادة توليد الدرع أو رفع صورة خاصة بدلاً منه.

**القالب الحالي مؤقت** صنعته بالكود. لاستبداله بتصميم نهائي:
1. جهّز صورة PNG رمادية (أبيض وأسود) بمقاس 512×600 وخلفية شفافة. الأجزاء الفاتحة تأخذ لون الشعبة.
2. ضعها مكان `appwrite/functions/generate-section-logo/assets/shield-template.png` (وانسخها أيضاً إلى `public/assets/img/shield-template.png`).
3. جرّب الشكل محلياً: `npm run shield:preview` (الصور تظهر في مجلد `shield-preview/`).
4. ارفع الدالة من جديد: `npm run appwrite:setup -- --redeploy`، ثم أعد توليد الدروع من صفحة الشعب.

## الأوامر

| الأمر | الوظيفة |
|---|---|
| `npm run dev` | تشغيل المنصة للتطوير |
| `npm run build` ثم `npm start` | بناء نسخة الإنتاج وتشغيلها |
| `npm run appwrite:setup` | إنشاء أو تحديث قاعدة البيانات والمخازن والدالة |
| `npm run seed` | بيانات تجريبية |
| `npm run shield:preview` | معاينة الدروع محلياً |
| `npm run shield:template` | إعادة رسم القالب المؤقت |
| `npm run typecheck` و `npm run lint` | فحص الكود |
| `npm run demo:build` | بناء نسخة العرض ببيانات تجريبية |

## هيكل المشروع

```
appwrite/schema.ts                     تعريف الجداول والمخازن والدوال
appwrite/functions/generate-section-logo/   دالة توليد الدرع
scripts/setup-appwrite.ts              سكربت الإعداد
scripts/seed.ts                        البيانات التجريبية
src/app/(auth)/                        الدخول وإنشاء الحساب
src/app/dashboard/                     لوحة تحكم المدرسة
src/app/admin/                         لوحة مالك المنصة
src/app/actions/                       عمليات السيرفر (Server Actions)
src/lib/                               الاتصال بـ Appwrite والتحقق والثوابت
public/assets/                         الصور
```

## الخطوط

Lalezar و Cairo من Google Fonts بترخيص SIL Open Font License، موجودة داخل المشروع (`src/fonts/`) فلا تحتاج اتصالاً بالإنترنت لعرضها.
