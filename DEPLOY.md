# دليل النشر

المشروع واحد على Vercel ويخدم دومينين:

| الدومين | بيفتح إيه |
| --- | --- |
| `www.magic-herbal.com` (و`magic-herbal.com` بيحوّل عليه) | المتجر |
| `partners.magic-herbal.com` | منصة المسوقين ولوحة الإدارة |

## 1. قاعدة البيانات (Supabase)

1. من Project Settings ← Database خد رابطين:
   - رابط الـ pooler (بورت 6543) ← `DATABASE_URL`، وضيف في آخره `?pgbouncer=true`.
   - رابط الـ Session pooler (بورت 5432) ← `DIRECT_URL`، ودا اللي بتشتغل بيه الـ migrations.
2. طبّق الجداول من جهازك (و`.env.local` فيه `DIRECT_URL`):
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
3. مش محتاج تعمل bucket الإيصالات `payout-receipts` بإيدك، بيتعمل لوحده أول مرة ترفع فيها إيصال، وبيكون private.

## 2. تسجيل الدخول بجوجل

1. في Google Cloud Console اعمل OAuth Client من نوع Web، وحط في Authorized redirect URIs:
   `https://<project-ref>.supabase.co/auth/v1/callback`
2. في Supabase ← Authentication ← Providers ← Google: فعّله وحط الـ Client ID والـ Secret.
3. في Supabase ← Authentication ← URL Configuration:
   - Site URL: `https://partners.magic-herbal.com`
   - Redirect URLs: `https://partners.magic-herbal.com/auth/callback`

## 3. Vercel

1. اعمل Import للريبو. الـ Framework هيتعرف لوحده Next.js.
2. من Settings ← Domains ضيف الثلاثة: `www.magic-herbal.com` و`magic-herbal.com` و`partners.magic-herbal.com`، وخلي `magic-herbal.com` يحوّل على `www.magic-herbal.com`.
3. في الـ DNS عند شركة الدومين حط القيم اللي Vercel بيقولك عليها (A record لـ `magic-herbal.com`، وCNAME لـ `www` و`partners`).
4. من Settings ← Environment Variables ضيف دول (Production):

| المتغير | القيمة | سري؟ |
| --- | --- | --- |
| `DATABASE_URL` | رابط الـ pooler | أيوه |
| `DIRECT_URL` | رابط الـ Session pooler | أيوه |
| `DATABASE_POOL_MAX` | `3` | لا |
| `NEXT_PUBLIC_SUPABASE_URL` | رابط مشروع Supabase | لا |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | الـ anon key | لا |
| `SUPABASE_SERVICE_ROLE_KEY` | الـ service role key | أيوه |
| `EASYORDERS_API_KEY` | مفتاح EasyOrders | أيوه |
| `EASYORDERS_API_BASE` | `https://api.easy-orders.net/api/v1/external-apps` | لا |
| `EASYORDERS_STOREFRONT_ORIGIN` | `https://ahmedwebsite962-n6d6z.myeasyorders.com` | لا |
| `EASYORDERS_WEBHOOK_SECRET` | نفس الـ secret اللي في لوحة EasyOrders (شوف خطوة 5) | أيوه |
| `NEXT_PUBLIC_STORE_HOST` | `www.magic-herbal.com` | لا |
| `NEXT_PUBLIC_PARTNERS_HOST` | `partners.magic-herbal.com` | لا |
| `NEXT_PUBLIC_SITE_URL` | `https://www.magic-herbal.com` | لا |
| `CRON_SECRET` | كلمة سر طويلة عشوائية | أيوه |
| `IP_HASH_SALT` | كلمة سر طويلة عشوائية | أيوه |

   - عشان تطلّع كلمة سر عشوائية: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - المتغيرات اللي بتبدأ بـ `NEXT_PUBLIC_` بتتحط جوه الكود وقت الـ build، فلو غيّرت أي واحد منها لازم تعمل Redeploy.
   - المتغيرات السرية متتحطش أبداً باسم يبدأ بـ `NEXT_PUBLIC_`.
5. اعمل Deploy.

## 4. المهام المجدولة

- Vercel بيشغّل دول مرة في اليوم (موجودين في `vercel.json`):
  - مزامنة المنتجات الساعة 3 الفجر UTC.
  - مراجعة الطلبات الساعة 3:30.
- من GitHub Actions بيشتغل كمان:
  - مزامنة المنتجات كل 15 دقيقة (أي منتج تضيفه أو تمسحه في EasyOrders بيظهر أو يختفي في خلال ربع ساعة تقريباً).
  - مراجعة الطلبات كل ساعة.
- عشان دول يشتغلوا لازم تضيف في GitHub ← Settings ← Secrets and variables ← Actions:
  - Secret اسمه `CRON_SECRET` بنفس القيمة اللي في Vercel.
  - Variable اسمه `SITE_URL` قيمته `https://www.magic-herbal.com`.
- تقدر تجرّبهم بإيدك من تبويب Actions ← Sync products أو Reconcile orders ← Run workflow.
- لو عايز التغيير يظهر في ساعتها من غير ما تستنى: لوحة الأدمن ← المنتجات ← "مزامنة الآن".

## 5. الـ Webhook بتاع EasyOrders

1. في لوحة EasyOrders ← Public API ← Webhooks ضيف webhook جديد:
   - الرابط: `https://www.magic-herbal.com/api/webhooks/easyorders`
   - الـ secret: نفس قيمة `EASYORDERS_WEBHOOK_SECRET` بالظبط، من غير مسافات.
2. فعّل حدثين: إنشاء طلب، وتغيير حالة الطلب.

## 6. أول حساب مالك

1. سجّل في `https://partners.magic-herbal.com/register` (أو بجوجل).
2. من جهازك (و`.env.local` متوصل بقاعدة البيانات الحقيقية) شغّل:
   ```bash
   npm run user:set-role -- your@email.com owner
   ```
3. ادخل على `https://partners.magic-herbal.com/admin/settings` واملا بيانات التواصل، ونسب العمولة، وأسعار الشحن، وربط الحالات.
4. من صفحة المنتجات اعمل مزامنة، وبعدها حدد نسبة العمولة وفعّل المنتجات للمسوقين.

## 7. اختبار سريع بعد النشر

- [ ] `https://www.magic-herbal.com` بيفتح، والمنتجات ظاهرة.
- [ ] `https://www.magic-herbal.com/partners/login` بيحوّلك على الرئيسية.
- [ ] `https://partners.magic-herbal.com/dashboard` من غير تسجيل دخول بيحوّلك على `/login`.
- [ ] تسجيل الدخول بجوجل بيرجعك على المنصة.
- [ ] لينك مسوق `https://www.magic-herbal.com/r/CODE` بيفتح المتجر، والطلب بيتسجل على المسوق.
- [ ] طلب تجريبي بيوصل EasyOrders، ولما تغيّر حالته هناك بتتغير عندنا.
- [ ] افتح `https://www.magic-herbal.com/api/cron/reconcile` من المتصفح، المفروض يرجع `401`.

## الاختبارات على جهازك

```bash
npm test            # اختبارات المنطق (العمولات، الفلوس، الروابط...)
npm run build
npm run test:e2e    # بيشغّل نسخة production على بورت 3100 ويختبر المتجر والمنصة
```

- اختبارات الـ e2e بتقرا بس من قاعدة البيانات، ومبتعملش طلبات.
- أول مرة هتحتاج تنزّل المتصفح: `npx playwright install chromium`.

## ملاحظات أمان

- لو أي مفتاح اتبعت في شات أو اتنشر في أي مكان، غيّره فوراً من مصدره (Supabase أو EasyOrders أو Google)، وبعدين حدّثه في Vercel واعمل Redeploy.
- `npm audit` بيطلّع تحذيرات في أداة Prisma نفسها (الـ CLI اللي بنستخدمها وقت الـ build)، مش في كود الموقع، والحل اللي بيقترحه إنك ترجع لإصدار أقدم. سيبها لحد ما Prisma تطلّع تحديث.
