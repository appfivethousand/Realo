REALO PACKAGE LOCK FILE GENERATOR

Purpose:
Generate an npm package-lock.json using the exact package.json currently in your GitHub repository. This avoids fabricating a lock file and allows npm to resolve dependency metadata on the GitHub runner.

Steps:
1. Extract this ZIP.
2. Upload the .github folder (including workflows/generate-realo-lockfile.yml) into the root of your Realo GitHub repository. Keep the existing package.json.
3. Open GitHub repository > Actions.
4. Select "Generate Realo Package Lock File".
5. Tap "Run workflow" and wait for it to finish successfully.
6. Open the successful run and download the "realo-package-lock" artifact. It contains package-lock.json.
7. Add package-lock.json to the root of Realo repository next to package.json.
8. Re-run the Android APK workflow. npm ci can then use the lock file for repeatable dependency installation.

This workflow only generates and uploads the lock file as an artifact. It does not commit changes to your repository or alter the app source. Node.js 22 is used for lockfile generation.
