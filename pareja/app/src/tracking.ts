import { registerPlugin } from "@capacitor/core";
import type { BackgroundGeolocationPlugin } from "@capacitor-community/background-geolocation";
import { API, getToken } from "./api";

const BG = registerPlugin<BackgroundGeolocationPlugin>("BackgroundGeolocation");

export type SetupStatus = { location: boolean; battery: boolean };
const NS = registerPlugin<{
  status(): Promise<SetupStatus>;
  openAppSettings(): Promise<void>;
  requestBattery(): Promise<void>;
  openAutostart(): Promise<void>;
}>("NearSetup");
/** Servicio nativo propio: sube la ubicación aunque la app esté cerrada o fuera de recientes. */
let pointL: { remove(): Promise<void> } | null = null;
export async function startSharing(onError: (m: string) => void, onPoint?: (p: { lat: number; lng: number; accuracy: number }) => void) {
  try {
    if (pointL) await pointL.remove();
    pointL = await (NS as any).addListener("point", (p: any) => onPoint?.(p));
    await (NS as any).startTracking({ token: getToken(), api: API });
  } catch (e: any) { onError(e?.message ?? "No se pudo iniciar el uso compartido."); }
}

export async function stopSharing() {
  try { await (NS as any).stopTracking(); } catch {}
  if (pointL) { await pointL.remove().catch(() => {}); pointL = null; }
}

export const setupStatus = () => NS.status();
export const openAppSettings = () => NS.openAppSettings();
export const requestBattery = () => NS.requestBattery();
export const openAutostart = () => NS.openAutostart();

/** Dispara el diálogo de permiso de ubicación (arrancando y parando un watcher descartable). */
export async function requestLocationPerm() {
  try {
    const id = await BG.addWatcher({ requestPermissions: true, stale: false, distanceFilter: 1000 }, () => {});
    await BG.removeWatcher({ id });
  } catch { /* se re-chequea el estado después */ }
}
