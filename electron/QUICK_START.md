# ⚡ Quick Start Guide - Abidin Électroménager Desktop

## 🎯 Two Builds, One Codebase

### 🟢 Production Build

- **For**: End users
- **URL**: Fixed production URL
- **Icon**: `icon.ico`
- **Database**: Production

### 🟡 Preview Build

- **For**: Testing & QA
- **URL**: Configurable (edit `config.js`)
- **Icon**: `icon-p.ico`
- **Database**: Test database (test_db)

---

## 🚀 Commands

```bash
# Install dependencies (first time only)
npm install

# Development
npm run electron:dev              # Production mode
npm run electron:dev:preview      # Preview mode

# Build installers
npm run electron:build:prod       # Production installer
npm run electron:build:preview    # Preview installer
```

---

## 🔧 Change Preview URL

1. Open `config.js`
2. Find:

```javascript
PREVIEW: {
  url: "https://your-url-here.vercel.app/", // ← EDIT THIS
  // ...
}
```

3. Save & rebuild: `npm run electron:build:preview`

---

## 📦 Output Files

- `dist/Abidin Électroménager-Setup-1.0.0.exe` (Production)
- `dist/Abidin Électroménager Preview-Setup-1.0.0.exe` (Preview)

Both can be installed on the same machine!

---

## ✅ Quick Checklist

- [ ] Run `npm install`
- [ ] Test Production: `npm run electron:dev`
- [ ] Test Preview: `npm run electron:dev:preview`
- [ ] Update Preview URL in `config.js` if needed
- [ ] Build Production: `npm run electron:build:prod`
- [ ] Build Preview: `npm run electron:build:preview`
- [ ] Test both installers

---

## 📚 Full Documentation

See `README.md` for complete documentation.

---

**Need Help?** Check `README.md` → Troubleshooting section
