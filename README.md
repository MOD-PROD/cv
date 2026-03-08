# 📄 CV Editor

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite)
![PWA](https://img.shields.io/badge/PWA-ready-5A0FC8?style=flat-square&logo=pwa)
![Google Drive](https://img.shields.io/badge/Google%20Drive-API-4285F4?style=flat-square&logo=googledrive)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000?style=flat-square&logo=vercel)

Éditeur de CV professionnel — mise en page **identique à l'original**, connexion **Google**, sync **Google Drive**, mode sombre, PWA installable.

---

## ✨ Fonctionnalités

| Feature | Détail |
|---|---|
| 🔐 Google Sign-In | Connexion OAuth2, pas de backend nécessaire |
| ☁️ Google Drive | Upload/download configs JSON + PDF dans un dossier dédié |
| 🌙 Mode sombre | Toggle header, mémorisé entre sessions |
| 🗂️ 5 slots locaux | Sauvegarde rapide en localStorage |
| ⬇/⬆ Import/Export | Fichiers `.json` portables entre appareils |
| 📲 PWA | Installable sur mobile/desktop, hors-ligne |
| 📐 Responsive | Navigation bas sur mobile, sidebar sur desktop |

---

## 🔧 Configuration Google OAuth (obligatoire pour Drive)

### Étape 1 — Créer un projet Google Cloud

1. Ouvrir [console.cloud.google.com](https://console.cloud.google.com)
2. **New Project** → nommez-le "CV Editor"
3. Menu → **APIs & Services** → **Library** → activer **Google Drive API**

### Étape 2 — Créer les credentials OAuth

1. **APIs & Services** → **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
2. Application type : **Web application**
3. Authorized JavaScript origins :
   ```
   http://localhost:5173
   https://votre-app.vercel.app
   ```
4. Copier le **Client ID** généré

### Étape 3 — Configurer l'app

```bash
# Copier le fichier exemple
cp .env.example .env.local

# Éditer .env.local et remplacer YOUR_CLIENT_ID
VITE_GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
```

### Étape 4 — Configurer Vercel

Dans votre projet Vercel → **Settings** → **Environment Variables** :
```
VITE_GOOGLE_CLIENT_ID = 123456789-abc.apps.googleusercontent.com
```

---

## 🚀 Démarrage local

```bash
git clone https://github.com/<username>/cv-editor.git
cd cv-editor
npm install
cp .env.example .env.local   # puis éditez avec votre Client ID
npm run dev
```

---

## 🌐 Déploiement Vercel

1. Pousser sur GitHub (`.env.local` est dans `.gitignore` ✅)
2. Vercel → **Add New Project** → importer le repo
3. **Environment Variables** → ajouter `VITE_GOOGLE_CLIENT_ID`
4. **Deploy** ✅
5. Ajouter l'URL Vercel dans Google Cloud → Authorized origins

---

## 🔒 Sécurité

- Scope `drive.file` uniquement : l'app **ne voit que ses propres fichiers**, pas les autres fichiers Drive de l'utilisateur
- Pas de serveur, pas de stockage côté Anthropic — tout reste entre le navigateur et Google
- Le token OAuth expire automatiquement (1h) et n'est jamais persisté

---

## 🗂 Structure

```
cv-editor/
├── .env.example              ← Template variables d'environnement
├── src/
│   ├── App.jsx
│   ├── ThemeContext.jsx       ← Dark/light mode
│   ├── GoogleContext.jsx      ← OAuth2 + Drive API (upload/download)
│   ├── hooks/useSlots.js     ← 5 slots localStorage
│   ├── components/
│   │   ├── CVPreview.jsx
│   │   ├── Field.jsx
│   │   ├── SlotsPanel.jsx    ← Gestion configs locales
│   │   ├── DrivePanel.jsx    ← Interface Google Drive
│   │   └── GoogleAuthButton.jsx
│   ├── sections/             ← 5 sections éditables
│   └── utils/printCV.js
├── vite.config.js            ← PWA
└── vercel.json
```
