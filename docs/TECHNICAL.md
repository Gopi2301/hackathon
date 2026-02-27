# Technical Specification: Pachai Madurai PWA

## 🏗️ Architecture
*   **Frontend:** React 18 + TypeScript + Vite.
*   **PWA:** `vite-plugin-pwa` for offline support, manifest, and service worker.
*   **State Management:** React Context API for user points and global "Tree Growth" state.
*   **AI Integration:** Client-side Google Generative AI SDK (Gemini 1.5 Flash).
*   **Storage:** `localStorage` for prototype persistence (User Profile, Points, History) initially, migrating to Firebase Firestore (`clean-green-hackathon-26`).

## 📱 PWA Features
*   **Mobile-First:** Responsive design targeting 360px - 450px width.
*   **Offline Mode:** Basic shell caching for viewing the leaderboard without internet.
*   **Installability:** "Add to Home Screen" prompt for the "App-like" feel.

## 🔒 Security & Performance
*   **API Keys:** Use `.env` (excluded from git) for Gemini API keys.
*   **Optimization:** Lazy loading for "History" and "Leaderboard" tabs.
