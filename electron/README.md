# 🖥️ Abidin Électroménager - Desktop Application

**Multi-Build Electron Wrapper for Store Management System**

This is a secure, professional desktop application that wraps the web-based Abidin Électroménager store management system. The application now supports **TWO distinct builds**:

1. **🟢 PRODUCTION BUILD** - Stable, production-ready application
2. **🟡 PREVIEW BUILD** - Testing/staging environment with configurable URL

Both builds share the same codebase but differ by configuration. The application acts as a **secure shell only** - no business logic duplication, no local database, no API logic.

---

## 📋 Table of Contents

- [Build Types](#-build-types)
- [Quick Start](#-quick-start)
- [Architecture](#-architecture)
- [Security](#-security)
- [Installation](#-installation)
- [Development](#-development)
- [Building](#-building)
- [Configuration](#-configuration)
- [Project Structure](#-project-structure)
- [Updates & Maintenance](#-updates--maintenance)
- [Troubleshooting](#-troubleshooting)
- [Production Notes](#-production-notes)

---

## 🎯 Build Types

### 🟢 Production Build

**Purpose**: Stable, production-ready desktop application for end users.

| Property             | Value                                                    |
| -------------------- | -------------------------------------------------------- |
| **App Name**         | Abidin Électroménager                                    |
| **App ID**           | com.abidin.electromenager                                |
| **URL**              | https://store-management-system-zeta.vercel.app/ (FIXED) |
| **Icon**             | `assets/icon.ico`                                        |
| **Database**         | Production database                                      |
| **Build Command**    | `npm run electron:build:prod`                            |
| **Dev Command**      | `npm run electron:dev`                                   |
| **Installer Output** | `Abidin Électroménager-Setup-1.0.0.exe`                  |

**Characteristics**:

- ✅ Fixed URL (cannot be changed without rebuilding)
- ✅ Production database access only
- ✅ Stable and thoroughly tested
- ✅ For distribution to end users

---

### 🟡 Preview Build

**Purpose**: Testing/staging environment for QA, development, and testing with test_db.

| Property             | Value                                           |
| -------------------- | ----------------------------------------------- |
| **App Name**         | Abidin Électroménager Preview                   |
| **App ID**           | com.abidin.electromenager.preview               |
| **URL**              | **CONFIGURABLE** (Edit `config.js`)             |
| **Icon**             | `assets/icon-p.ico`                             |
| **Database**         | Test database (test_db)                         |
| **Build Command**    | `npm run electron:build:preview`                |
| **Dev Command**      | `npm run electron:dev:preview`                  |
| **Installer Output** | `Abidin Électroménager Preview-Setup-1.0.0.exe` |

**Characteristics**:

- ✅ Configurable URL for different staging environments
- ✅ Test database (test_db) access
- ✅ Visual indicator (name includes "Preview")
- ✅ Can coexist with Production build on same machine
- ✅ For internal testing and QA only

---

## ⚡ Quick Start

### For Production Development:

```bash
cd electron
npm install
npm run electron:dev
```

### For Preview Development:

```bash
cd electron
npm install
npm run electron:dev:preview
```

### Build Production Installer:

```bash
npm run electron:build:prod
```

Output: `dist/Abidin Électroménager-Setup-1.0.0.exe`

### Build Preview Installer:

```bash
npm run electron:build:preview
```

Output: `dist/Abidin Électroménager Preview-Setup-1.0.0.exe`

---

## 🔧 How to Change Preview URL

**Important**: This only affects the **Preview build**, not Production.

### ⚠️ CRITICAL AUTHENTICATION REQUIREMENT

**Preview URL MUST use the application's OWN authentication system.**

❌ **DO NOT USE**: Vercel Preview URLs with Vercel Authentication enabled  
✅ **DO USE**: Dedicated preview deployment with app-based auth + test_db

**Why?** Electron's session isolation prevents external OAuth flows. Vercel Preview Auth redirects to `vercel.com` which opens in the system browser, leaving Electron unauthenticated forever. This is architectural, not a bug.

**Solution**: Deploy preview to a stable URL with:

- App's own authentication (login form inside the app)
- test_db connection for safe testing
- No Vercel Preview Authentication layer

📖 **See**: `VERCEL_AUTH_INCOMPATIBILITY.md` for full technical explanation

---

### Steps to Change URL

1. **Open `config.js`**
2. **Find the PREVIEW section**:

```javascript
PREVIEW: {
  name: "Abidin Électroménager Preview",
  appId: "com.abidin.electromenager.preview",
  url: "https://your-preview-deployment.vercel.app/", // ← CHANGE THIS
  icon: "icon-p.ico",
  buildSuffix: "-Preview",
  description: "Preview build - Testing/Staging environment with test_db",
}
```

3. **Replace the URL** with your dedicated preview deployment URL
4. **Verify**: URL uses app's own authentication (NOT Vercel Auth)
5. **Rebuild**: `npm run electron:build:preview`

**That's it!** The Preview build will now connect to your new URL.

---

## 📋 Table of Contents (Detailed)

---

## 🎯 Overview

### What This Application Does

- ✅ Wraps the web application: `https://store-management-system-zeta.vercel.app/`
- ✅ Provides a native Windows desktop experience
- ✅ Maintains all security best practices
- ✅ Opens as a standalone application with custom branding
- ✅ Handles offline/connection errors gracefully

### What This Application Does NOT Do

- ❌ Duplicate backend logic
- ❌ Store data locally
- ❌ Implement business logic in Electron
- ❌ Work offline (requires internet connection)
- ❌ Modify or replace the web application

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     Electron Shell                           │
│  ┌────────────────────────────────────────────────────┐     │
│  │  Main Process (main.js)                            │     │
│  │  - Window management                                │     │
│  │  - Security enforcement                             │     │
│  │  - Lifecycle management                             │     │
│  └────────────────┬───────────────────────────────────┘     │
│                   │                                          │
│  ┌────────────────▼───────────────────────────────────┐     │
│  │  Preload Script (preload.js)                       │     │
│  │  - Secure bridge (contextIsolation: true)          │     │
│  │  - Minimal API exposure                            │     │
│  └────────────────┬───────────────────────────────────┘     │
│                   │                                          │
│  ┌────────────────▼───────────────────────────────────┐     │
│  │  Renderer Process (Web App URL)                    │     │
│  │  https://store-management-system-zeta.vercel.app/  │     │
│  └────────────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────────────┘
```

### Components

#### **main.js** - Main Process

- Entry point and window controller
- Handles BrowserWindow creation with secure defaults
- Manages app lifecycle (ready, close, activate)
- Enforces navigation security
- Implements error handling

#### **preload.js** - Secure Bridge

- Runs in isolated context
- Exposes minimal, safe API to renderer
- No Node.js access in renderer
- Read-only system information only

#### **package.json** - Configuration

- Dependencies management
- Build scripts
- electron-builder configuration
- Application metadata

#### **assets/icon.ico** - Application Icon

- Windows application icon
- Used in window title bar, taskbar, and installer

---

## 🔒 Security

This application follows **Electron Security Best Practices** strictly:

### Implemented Security Measures

| Feature                       | Status            | Description                    |
| ----------------------------- | ----------------- | ------------------------------ |
| `contextIsolation`            | ✅ **Enabled**    | Isolates preload from renderer |
| `nodeIntegration`             | ❌ **Disabled**   | No Node.js in renderer         |
| `sandbox`                     | ✅ **Enabled**    | Extra isolation layer          |
| `webSecurity`                 | ✅ **Enabled**    | Enforces same-origin policy    |
| `allowRunningInsecureContent` | ❌ **Disabled**   | Only HTTPS allowed             |
| `enableRemoteModule`          | ❌ **Disabled**   | Deprecated module disabled     |
| Navigation Control            | ✅ **Enforced**   | Only app domain allowed        |
| External Links                | ✅ **Controlled** | Open in system browser         |
| ASAR Packaging                | ✅ **Enabled**    | Source code protection         |

### Security Architecture

```javascript
// main.js - Security Configuration
webPreferences: {
  nodeIntegration: false,        // ✅ Critical
  contextIsolation: true,        // ✅ Critical
  sandbox: true,                 // ✅ Critical
  webSecurity: true,             // ✅ Critical
  allowRunningInsecureContent: false,
  enableRemoteModule: false,
  disableBlinkFeatures: "Auxclick"
}
```

---

## 💾 Installation

### Prerequisites

- **Node.js**: v18.x or higher
- **npm**: v9.x or higher
- **Windows**: Windows 10/11 (x64)

### Steps

1. **Navigate to electron directory**

```bash
cd electron
```

2. **Install dependencies**

```bash
npm install
```

This will install:

- `electron` v30.0.0
- `electron-builder` v24.13.3

---

## 🚀 Development

### Production Build - Development Mode

```bash
npm run electron:dev
```

This will:

- Start Electron in **PRODUCTION** mode
- Load production URL: `https://store-management-system-zeta.vercel.app/`
- Enable DevTools (F12) for debugging
- Show logs indicating build type

### Preview Build - Development Mode

```bash
npm run electron:dev:preview
```

This will:

- Start Electron in **PREVIEW** mode
- Load preview URL from `config.js`
- Enable DevTools (F12) for debugging
- Show logs indicating build type

### Development Tips

1. **Debugging**: Press `F12` to open Chrome DevTools
2. **Reload**: Press `Ctrl+R` to reload the web content
3. **Close**: Press `Alt+F4` or close the window normally
4. **Check Build Type**: Look at console logs on startup

### Checking Which Build is Running

When you start the app, you'll see logs like:

```
========================================
🚀 Starting Electron Application
📦 Build Type: PRODUCTION
📝 App Name: Abidin Électroménager
🌐 Target URL: https://store-management-system-zeta.vercel.app/
🔧 Environment: Development
========================================
```

Or for Preview:

```
========================================
🚀 Starting Electron Application
📦 Build Type: PREVIEW
📝 App Name: Abidin Électroménager Preview
🌐 Target URL: https://store-management-system-2gwv4gzzj.vercel.app/
🔧 Environment: Development
========================================
```

---

## 📦 Building

### 🟢 Build Production Installer

```bash
npm run electron:build:prod
```

This will:

- Set `BUILD_TYPE=PRODUCTION`
- Load production URL from `config.js`
- Use `icon.ico` as app icon
- Create Windows installer (NSIS)
- Package with maximum compression

**Output**: `dist/Abidin Électroménager-Setup-1.0.0.exe`

**Installer Name**: "Abidin Électroménager"

---

### 🟡 Build Preview Installer

```bash
npm run electron:build:preview
```

This will:

- Set `BUILD_TYPE=PREVIEW`
- Load preview URL from `config.js`
- Use `icon-p.ico` as app icon
- Create Windows installer (NSIS)
- Package with maximum compression

**Output**: `dist/Abidin Électroménager Preview-Setup-1.0.0.exe`

**Installer Name**: "Abidin Électroménager Preview"

---

### Build Comparison

| Feature          | Production Build              | Preview Build                    |
| ---------------- | ----------------------------- | -------------------------------- |
| **Command**      | `npm run electron:build:prod` | `npm run electron:build:preview` |
| **URL Source**   | Fixed in config.js            | Configurable in config.js        |
| **Icon**         | `icon.ico`                    | `icon-p.ico`                     |
| **App Name**     | Abidin Électroménager         | Abidin Électroménager Preview    |
| **Can Coexist?** | ✅ Yes                        | ✅ Yes                           |
| **For**          | End users                     | Testing/QA                       |

### Installer Features (Both Builds)

- ✅ Custom installation directory
- ✅ Desktop shortcut creation
- ✅ Start menu shortcut
- ✅ Uninstaller
- ✅ Run after installation
- ✅ Branded icons throughout
- ✅ Can be installed side-by-side

---

## 📁 Project Structure

```
electron/
├── main.js              # Main process - handles both builds
├── preload.js           # Secure bridge - exposes build info
├── config.js            # ⭐ Centralized configuration (EDIT HERE)
├── package.json         # Dependencies & build scripts
├── README.md            # This comprehensive documentation
├── .gitignore           # Git ignore rules
├── assets/
│   ├── icon.ico        # Production app icon
│   └── icon-p.ico      # Preview app icon
└── dist/               # Build output (generated)
    ├── Abidin Électroménager-Setup-1.0.0.exe         # Production
    └── Abidin Électroménager Preview-Setup-1.0.0.exe # Preview
```

### File Descriptions

| File                | Purpose                    | Modify?    | Notes                          |
| ------------------- | -------------------------- | ---------- | ------------------------------ |
| `config.js`         | ⭐ **Build configuration** | ✅ **YES** | Change Preview URL here        |
| `main.js`           | Core application logic     | ⚠️ Caution | Uses config.js automatically   |
| `preload.js`        | Security bridge            | ⚠️ Caution | Exposes build type to renderer |
| `package.json`      | Build scripts & deps       | ✅ Yes     | Scripts for both builds        |
| `assets/icon.ico`   | Production icon            | ✅ Yes     | Replace if needed              |
| `assets/icon-p.ico` | Preview icon               | ✅ Yes     | Replace if needed              |
| `README.md`         | Documentation              | ✅ Yes     | Keep updated                   |
| `.gitignore`        | Git configuration          | ✅ Yes     | Standard exclusions            |

---

## ⚙️ Configuration

### 🎯 Changing Preview URL (Most Common)

**This is the primary reason to use the Preview build.**

1. Open `config.js`
2. Locate the `PREVIEW` configuration:

```javascript
PREVIEW: {
  name: "Abidin Électroménager Preview",
  appId: "com.abidin.electromenager.preview",
  url: "https://store-management-system-2gwv4gzzj.vercel.app/", // ← EDIT THIS
  icon: "icon-p.ico",
  buildSuffix: "-Preview",
  description: "Preview build - Testing/Staging environment",
}
```

3. Change the `url` to your staging/test URL
4. Save the file
5. Rebuild Preview: `npm run electron:build:preview`

**Example**: If your test deployment is at `https://my-test-app-abc123.vercel.app/`, just replace the URL and rebuild.

---

### Changing Production URL

⚠️ **Warning**: This affects all production users!

1. Open `config.js`
2. Locate the `PRODUCTION` configuration:

```javascript
PRODUCTION: {
  name: "Abidin Électroménager",
  appId: "com.abidin.electromenager",
  url: "https://store-management-system-zeta.vercel.app/", // ← EDIT THIS
  icon: "icon.ico",
  buildSuffix: "",
  description: "Production build - Stable release",
}
```

3. Change the `url`
4. Rebuild Production: `npm run electron:build:prod`

---

### Changing Window Size

Edit `main.js`:

```javascript
const APP_CONFIG = {
  // ...
  window: {
    width: 1280, // ← Default width
    height: 800, // ← Default height
    minWidth: 1024, // ← Minimum width
    minHeight: 700, // ← Minimum height
  },
};
```

---

### Replacing Icons

**Production Icon**:

1. Prepare `icon.ico` (256x256 or higher)
2. Replace `assets/icon.ico`
3. Rebuild: `npm run electron:build:prod`

**Preview Icon**:

1. Prepare `icon-p.ico` (256x256 or higher)
2. Replace `assets/icon-p.ico`
3. Rebuild: `npm run electron:build:preview`

**Tip**: Use different colored icons to visually distinguish the builds!

---

## 🔄 Updates & Maintenance

### How Updates Work

**Important**: This is a **web wrapper**, so most updates happen automatically:

1. **Web App Updates**:
   - Deploy to Vercel (as you normally do)
   - Desktop app automatically loads the new version
   - **No desktop app rebuild needed** ✅

2. **Desktop App Updates** (only needed for):
   - Changing the wrapper URL
   - Updating Electron version
   - Modifying window behavior
   - Changing security settings

### When to Rebuild Desktop App

Rebuild only when:

- ❌ Web app updated → **No rebuild needed**
- ✅ URL changed → **Rebuild required**
- ✅ Window settings changed → **Rebuild required**
- ✅ Electron version updated → **Rebuild required**
- ✅ Icon changed → **Rebuild required**

### Versioning

Edit `package.json` version before building:

```json
{
  "version": "1.0.0" // ← Increment for new builds
}
```

**Semantic Versioning**:

- `1.0.0` → `1.0.1`: Bug fixes
- `1.0.0` → `1.1.0`: New features
- `1.0.0` → `2.0.0`: Breaking changes

---

## 🔧 Troubleshooting

### Common Issues

#### 1. **White Screen on Startup**

**Cause**: Network connection issue or server down

**Solution**:

- Check internet connection
- Verify the URL is accessible in browser
- Wait for server to come back online
- App will show Arabic error page automatically

#### 2. **Build Fails**

**Cause**: Missing dependencies or wrong Node version

**Solution**:

```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check Node version (should be 18+)
node --version
```

#### 3. **Icon Not Showing**

**Cause**: Icon file missing or wrong format

**Solution**:

- Ensure `assets/icon.ico` exists
- Verify it's a valid .ico file
- Rebuild the application

#### 4. **External Links Not Opening**

**Cause**: This is expected behavior

**Solution**: External links open in system browser (by design for security)

#### 5. **App Won't Start After Build**

**Cause**: Corrupted build or antivirus blocking

**Solution**:

- Rebuild with appropriate command (`electron:build:prod` or `electron:build:preview`)
- Add exception to antivirus
- Run as administrator

#### 6. **Wrong URL Loading**

**Cause**: Built with wrong BUILD_TYPE or config not updated

**Solution**:

- Check which build you're using (look at app name in title bar)
- Verify `config.js` has correct URL for the build type
- Rebuild with correct command:
  - Production: `npm run electron:build:prod`
  - Preview: `npm run electron:build:preview`

#### 7. **Both Builds Look Identical**

**Cause**: Icons are the same or names aren't showing correctly

**Solution**:

- Ensure `icon.ico` and `icon-p.ico` are different
- Check that Preview build name includes "Preview"
- Uninstall and reinstall to refresh shortcuts

#### 8. **cross-env not found**

**Cause**: Dependencies not installed after adding cross-env

**Solution**:

```bash
npm install
```

---

## 📝 Production Notes

### Build Isolation

**Important**: Production and Preview builds are **completely isolated**:

- ✅ Different App IDs (can install both simultaneously)
- ✅ Different shortcuts (separate desktop icons)
- ✅ Different URLs (can't accidentally mix)
- ✅ Different data directories (no shared state)

### When to Use Each Build

**🟢 Production Build**:

- ✅ Distribution to end users
- ✅ Production database access
- ✅ Stable, tested releases
- ✅ Fixed, unchanging URL

**🟡 Preview Build**:

- ✅ Internal testing and QA
- ✅ Test database (test_db) access
- ✅ Staging/development environments
- ✅ Flexible, changeable URL

### Security Notes

**Both builds maintain the same security level**:

- All security settings apply to both
- Navigation restricted to configured domain
- No code duplication or logic changes
- Only configuration differs

### Important Considerations

1. **Internet Required**: This application requires internet connection to function. It is **not** an offline application.

2. **No Data Storage**: All data is managed by the web application. The desktop app stores nothing locally.

3. **Updates Are Automatic**: Web app updates are instant. Desktop app only needs rebuilding for wrapper changes.

4. **Security First**: Do not modify security settings without understanding the implications.

5. **Single URL**: The app is locked to a single domain. This is intentional for security.

### Distribution Checklist

Before distributing to users:

- [ ] Test on clean Windows installation
- [ ] Verify icon displays correctly
- [ ] Test offline error handling
- [ ] Verify external links open in browser
- [ ] Check window resizing behavior
- [ ] Test uninstaller
- [ ] Scan installer with antivirus
- [ ] Update version number
- [ ] Create release notes

### Performance

- **First Load**: ~2-3 seconds (depends on network)
- **Subsequent Loads**: Instant (cached by web app)
- **Memory Usage**: ~150-200 MB (normal for Electron)
- **Disk Space**: ~120 MB installed

### Known Limitations

1. **Offline Mode**: Not supported (by design)
2. **Multiple Windows**: Not implemented (single window only)
3. **Auto-Update**: Not implemented (manual distribution)
4. **Tray Icon**: Not implemented (closes when window closes)

---

## 📞 Support & Contact

For technical issues or questions:

- **Web App Issues**: Contact web development team
- **Desktop Wrapper Issues**: Review this README first
- **Security Concerns**: Do not modify security settings
- **Build Configuration**: Edit `config.js` for URL changes

---

## 📄 License

This desktop application is proprietary software for Abidin Électroménager.

**UNLICENSED** - Private use only. Not for redistribution.

---

## 🎉 Summary

### What Changed in v2.0.0

This version introduces **multi-build support**:

- ✅ Centralized configuration system (`config.js`)
- ✅ Two distinct builds: Production & Preview
- ✅ Easy URL configuration for Preview build
- ✅ Isolated app IDs (can coexist on same machine)
- ✅ Build type detection and logging
- ✅ Same security standards for both builds

### Quick Reference

| Task                   | Command                          |
| ---------------------- | -------------------------------- |
| **Dev - Production**   | `npm run electron:dev`           |
| **Dev - Preview**      | `npm run electron:dev:preview`   |
| **Build - Production** | `npm run electron:build:prod`    |
| **Build - Preview**    | `npm run electron:build:preview` |
| **Change Preview URL** | Edit `config.js` → `PREVIEW.url` |

### Key Files

- 📝 **config.js** - Change URLs here
- 🔧 **main.js** - Core application logic
- 🔒 **preload.js** - Security bridge
- 📦 **package.json** - Build scripts
- 🎨 **assets/icon.ico** - Production icon
- 🎨 **assets/icon-p.ico** - Preview icon

---

## 🎯 Final Notes

This Electron wrapper is production-ready and follows all security best practices. It now supports two isolated builds that can coexist on the same machine:

1. **Production** - For stable releases to end users
2. **Preview** - For testing with test_db

**Remember**: This is a wrapper, not a rewrite. The web app does all the work. The desktop app just provides the window and configuration flexibility.

---

**Version**: 2.0.0 (Multi-Build Support)  
**Last Updated**: January 2026  
**Electron Version**: 30.0.0  
**Node.js**: 18.x or higher  
**Target Platform**: Windows 10/11 (x64)  
**Build Types**: Production & Preview
