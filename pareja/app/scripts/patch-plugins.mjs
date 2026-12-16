// El plugin de ubicación usa 'proguard-android.txt', que el Android Gradle Plugin actual rechaza.
// Se corrige tras cada `npm install` / `npm ci`, para que el APK compile igual en local y en CI.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const f = "node_modules/@capacitor-community/background-geolocation/android/build.gradle";
if (existsSync(f)) {
  const s = readFileSync(f, "utf8");
  const t = s.replace("getDefaultProguardFile('proguard-android.txt')", "getDefaultProguardFile('proguard-android-optimize.txt')");
  if (s !== t) { writeFileSync(f, t); console.log("patch-plugins: background-geolocation corregido"); }
}
