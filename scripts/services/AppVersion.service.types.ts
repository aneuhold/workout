/**
 * The combined Android app version. `version` is the semver string, held in
 * `package.json` `version` and mirrored to `android/app/build.gradle`
 * `versionName`. `versionCode` is the integer Play orders uploads by, and lives
 * only in `build.gradle`.
 */
export type AppVersion = {
  version: string;
  versionCode: number;
};
