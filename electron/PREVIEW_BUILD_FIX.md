# 🔧 Preview Build Fix - الحل الجذري

## 🎯 المشكلة التي تم حلها

عند بناء Preview build باستخدام `npm run electron:build:preview`، كانت المشاكل:

1. ❌ **الأيقونة**: تظهر أيقونة Production بدلاً من أيقونة Preview الصفراء
2. ❌ **URL**: يفتح Production URL بدلاً من Preview URL
3. ✅ **Dev mode يعمل جيداً**: `npm run electron:dev:preview` كان يعمل بشكل صحيح

---

## 🛠️ الحل المطبق

### 1️⃣ إصلاح الأيقونة

تم تحديث `package.json` → `electron:build:preview` script:

```json
"electron:build:preview": "... --config.win.icon=assets/icon-p.ico --config.nsis.installerIcon=assets/icon-p.ico --config.nsis.uninstallerIcon=assets/icon-p.ico --config.nsis.installerHeaderIcon=assets/icon-p.ico"
```

**النتيجة**: الآن يستخدم `icon-p.ico` في جميع أماكن Preview build.

---

### 2️⃣ إصلاح URL (الحل الجذري)

**المشكلة الأساسية**:

- في Dev mode: `process.env.BUILD_TYPE` متاح ✅
- في Packaged app: `process.env.BUILD_TYPE` غير متاح ❌

**الحل**:

1. **Script جديد**: `scripts/set-build-type.js`
   - يُنشئ ملف `build-type.js` قبل البناء
   - يحفظ BUILD_TYPE في الملف

2. **config.js محدث**:
   - يقرأ من `process.env.BUILD_TYPE` أولاً
   - إذا لم يكن متاح، يقرأ من `build-type.js`
   - إذا لم يوجد الملف، يستخدم PRODUCTION كافتراضي

3. **Prebuild scripts**:

   ```json
   "prebuild:prod": "cross-env BUILD_TYPE=PRODUCTION node scripts/set-build-type.js"
   "prebuild:preview": "cross-env BUILD_TYPE=PREVIEW node scripts/set-build-type.js"
   ```

4. **Build scripts محدثة**:
   ```json
   "electron:build:prod": "npm run prebuild:prod && ..."
   "electron:build:preview": "npm run prebuild:preview && ..."
   ```

---

## 📋 كيفية الاستخدام الآن

### بناء Production:

```bash
npm run electron:build:prod
```

**ما يحدث**:

1. ينفذ `prebuild:prod` → ينشئ `build-type.js` يحتوي على `'PRODUCTION'`
2. يبني التطبيق مع أيقونة Production
3. التطبيق المُجمَّع يقرأ `build-type.js` → يحمل Production URL ✅

### بناء Preview:

```bash
npm run electron:build:preview
```

**ما يحدث**:

1. ينفذ `prebuild:preview` → ينشئ `build-type.js` يحتوي على `'PREVIEW'`
2. يبني التطبيق مع أيقونة Preview (`icon-p.ico`)
3. التطبيق المُجمَّع يقرأ `build-type.js` → يحمل Preview URL ✅

---

## ✅ التحقق

بعد البناء، تأكد من:

1. **الأيقونة**:
   - Production: أيقونة عادية
   - Preview: أيقونة صفراء مختلفة

2. **اسم التطبيق**:
   - Production: "Abidin Électroménager"
   - Preview: "Abidin Électroménager Preview"

3. **URL المحمل**:
   - Production: `https://store-management-system-zeta.vercel.app/`
   - Preview: `https://store-management-system-2gwv4gzzj.vercel.app/`

4. **في DevTools (F12)**, نفذ:
   ```javascript
   window.electronAPI.app.buildType;
   ```
   يجب أن يعرض: `"PRODUCTION"` أو `"PREVIEW"`

---

## 🔧 الملفات المضافة/المحدثة

| الملف                       | التغيير                                     |
| --------------------------- | ------------------------------------------- |
| `scripts/set-build-type.js` | ⭐ NEW - ينشئ build-type.js                 |
| `config.js`                 | ✅ UPDATED - يقرأ من build-type.js          |
| `package.json`              | ✅ UPDATED - prebuild scripts + icon config |
| `.gitignore`                | ✅ UPDATED - تجاهل build-type.js            |
| `build-type.js`             | 🔄 AUTO-GENERATED - يُنشأ تلقائياً          |

---

## 📝 ملاحظات مهمة

1. **build-type.js** هو ملف auto-generated:
   - ✅ يُنشأ تلقائياً قبل كل build
   - ✅ مُضاف إلى `.gitignore`
   - ✅ مُضاف إلى `package.json` → `files` للتأكد من تضمينه في البناء

2. **Dev mode** لا يحتاج prebuild script:
   - `npm run electron:dev` → يستخدم `process.env.BUILD_TYPE` مباشرة
   - `npm run electron:dev:preview` → يستخدم `process.env.BUILD_TYPE` مباشرة

3. **Build mode** يحتاج prebuild script:
   - لأن packaged app لا يستطيع الوصول إلى `process.env`
   - لذلك نحفظ BUILD_TYPE في ملف يُضمن مع التطبيق

---

## 🎉 النتيجة النهائية

الآن عند تنفيذ:

```bash
npm run electron:build:preview
```

✅ **الأيقونة الصفراء** ستظهر في كل مكان  
✅ **Preview URL** سيُحمّل بشكل صحيح  
✅ **اسم التطبيق** سيكون "Abidin Électroménager Preview"  
✅ **يمكن التثبيت** بجانب Production build بدون تعارض

---

**تاريخ الإصلاح**: January 2026  
**الإصدار**: 2.0.1 (Multi-Build Fix)
