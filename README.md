# CertifyFlow - Production-Ready Certificate Generation & Email Automation Application

CertifyFlow is an enterprise-grade, full-stack application that automates personalized PDF certificate generation and bulk email dispatching via **Google OAuth 2.0 and the Gmail API (v1)**.

---

## 🌟 Key Features

- **Google OAuth 2.0 & Gmail API**: Zero plain-text passwords or SMTP credentials. Authenticate securely with your Google account.
- **High-DPI PDF Generation Engine**: Powered by Puppeteer. Renders pixel-perfect A4 and US Letter certificates in Landscape and Portrait modes.
- **Dynamic Handlebars Templates**: Support for placeholders (`{{NAME}}`, `{{COURSE}}`, `{{DATE}}`, `{{GRADE}}`, `{{CERTIFICATE_ID}}`, `{{ORGANIZATION}}`, `{{{QR_CODE}}}`).
- **HMAC QR Code Verification Portal**: Automatic QR code watermarking linking to a public credential verification page (`/verify`).
- **Data Import**: Drag-and-drop Excel (`.xlsx`), `.csv`, and live Google Sheets API sync with automatic column normalization.
- **Audit Logging & Dashboard**: Real-time stats, search/filtering, and Winston logging (`audit.log`, `error.log`).
- **Node-Cron Scheduler**: Automated background jobs for Google Sheets sync and scheduled email dispatches.
- **Glassmorphic UI**: Modern responsive single-page app with Dark/Light theme engine and micro-animations.

---

## 📁 Directory Structure

```
certify-flow/
├── server/
│   ├── config/             # Environment & OAuth configuration
│   ├── controllers/        # Request handlers (Student, Template, Cert, Auth, Email, Log, Schedule, Verification, Settings)
│   ├── routes/             # REST API routes (/api/v1/...)
│   ├── services/           # Business logic (Google OAuth, Gmail API, Puppeteer PDF, Handlebars Engine, QR Code, Atomic DB)
│   ├── middleware/         # Upload middleware & Rate limiters
│   ├── utils/              # File helpers, Validators, Health check
│   ├── templates/          # Handlebars certificate HTML presets
│   ├── logs/               # Winston structured logs
│   └── app.js              # Express Application Server
├── client/
│   ├── html/               # SPA Container (`index.html`) & Verification Portal (`verify.html`)
│   ├── css/                # Glassmorphism Design System & Dark/Light modes
│   └── js/                 # SPA Router, OAuth controller, state manager
├── certificates/           # Generated PDF certificates output directory
├── uploads/                # Excel/CSV uploads
├── exports/                # Bulk ZIP exports
├── data/                   # Atomic JSON storage collections
├── .env                    # System environment configuration
├── GOOGLE_AUTH_SETUP.md    # Step-by-step Google OAuth 2.0 Cloud Console guide
├── package.json            # Node.js dependencies
└── README.md
```

---

## 🚀 Quick Start Guide

### 1. Installation
```bash
npm install
```

### 2. Environment Setup
Copy `.env.example` to `.env` and enter your Google OAuth credentials (see `GOOGLE_AUTH_SETUP.md`):
```env
PORT=3000
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/v1/auth/google/callback
```

### 3. Run the Application
```bash
npm start
```
Access the application at [http://localhost:3000](http://localhost:3000).

---

## 📦 Desktop Packaging & Cloud Deployment

### Packaging as Desktop App (Electron)
1. Install Electron: `npm install --save-dev electron`
2. Add `main.js` launching `server/app.js` and embedding a BrowserWindow at `http://localhost:3000`.
3. Package using `electron-builder`: `npx electron-builder` to generate Windows (`.exe`), macOS (`.dmg`), or Linux (`.AppImage`) installers.

### Cloud Deployment (Render / Railway / Heroku / AWS)
1. Set Environment Variables (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`) in your Cloud Dashboard.
2. Build command: `npm install`
3. Start command: `npm start`
4. Ensure Puppeteer buildpack (Chromium dependencies) is enabled on the server host.
