REALO — SWITCHABLE MANAGEMENT TABS + CAPACITOR/PWA PACKAGE

1) Management/Game switching
- Company managers see a Management tab in the Realo game navigation and a Switch to Realo Game control in the management dashboard.
- Educator administrators see an Educator Admin tab in their academy game navigation and a Switch to Academy Game control in the educator admin screen.
- These tabs are role-gated by the existing authenticated management/admin state. Regular learners do not see them.
- Switching changes the active app screen only; it does not sign the account out or remove privileges.

2) Capacitor / iOS Safari Home Screen
- Run scripts/setup-capacitor-pwa.sh from the repository root after extracting this package and applying the JSX replacement.
- The script generates/updates the PWA manifest and injects install metadata into the existing index.html without replacing the rest of the page. The Capacitor config points the native wrapper to Realo’s Vercel-hosted site so its existing authenticated API routes remain same-origin.
- Deploy the updated site. On iPhone/iPad, open Realo in Safari, tap Share, then Add to Home Screen. iOS web Home Screen installation does not require Xcode.
- This setup is a PWA home screen install. A separate App Store app submission requires a macOS/Xcode build and Apple Developer process.

3) Android APK via GitHub Actions
- The included .github/workflows/realo-android-apk.yml builds an Android debug APK from the repository whenever relevant files are pushed to main, or when manually started via GitHub Actions > Build Realo Android APK > Run workflow.
- Download the generated APK from the workflow run's Artifacts section (artifact name Realo-Android-APK). This is a debug APK suitable for testing/sideloading; a release APK/AAB requires signing credentials and a release workflow.
- Workflow uses npm ci and assumes package-lock.json is committed and npm run build produces Vite’s dist folder. Capacitor packages are installed transiently in the workflow and do not require manually changing package.json or package-lock.json.

Capacitor app id: com.appfivethousand.realo
Web output folder: dist
