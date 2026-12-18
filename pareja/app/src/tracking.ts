import { registerPlugin, CapacitorHttp } from "@capacitor/core";
import type { BackgroundGeolocationPlugin } from "@capacitor-community/background-geolocation";
import { call, API, getToken } from "./api";

const BG = registerPlugin<BackgroundGeolocationPlugin>("BackgroundGeolocation");
let watcherId: string | null = null;

async function battery(): Promise<number | undefined> {
  try {
    const b = await (navigator as any).getBattery?.();
    return b ? Math.round(b.level * 100) : undefined;
  } catch { return undefined; }
}

/** Android exige la notificación persistente mientras se comparte: es parte del diseño (ubicación visible). */
export async function startSharing(onError: (m: string) => void, onPoint?: (p: { lat: number; lng: number; accuracy: number }) => void) {
  if (watcherId) return;
  watcherId = await BG.addWatcher(
    {
      backgroundTitle: "Near",
      backgroundMessage: "Compartiendo ubicación",
      requestPermissions: true,
      stale: false,
      distanceFilter: 15,
    },
    async (loc, err) => {
      if (err) return onError(err.code === "NOT_AUTHORIZED" ? "Falta el permiso de ubicación (elegí 'Permitir siempre')." : err.message);
      if (!loc) return;
      onPoint?.({ lat: loc.latitude, lng: loc.longitude, accuracy: loc.accuracy });
      const body = { lat: loc.latitude, lng: loc.longitude, accuracy: loc.accuracy, battery: await battery() };
      // HTTP nativo: el WebView en segundo plano se throttlea tras ~5 min; la petición nativa no.
      let status = 0;
      try {
        const t = getToken();
        const r = await CapacitorHttp.post({ url: API + "/api/location", headers: { "content-type": "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}) }, data: body });
        status = r.status;
      } catch { status = (await call("POST", "/api/location", body)).status; }
      if (status === 403) await stopSharing();
    },
  );
}

export async function stopSharing() {
  if (!watcherId) return;
  await BG.removeWatcher({ id: watcherId });
  watcherId = null;
}

export type SetupStatus = { location: boolean; battery: boolean };
const NS = registerPlugin<{
  status(): Promise<SetupStatus>;
  openAppSettings(): Promise<void>;
  requestBattery(): Promise<void>;
  openAutostart(): Promise<void>;
}>("NearSetup");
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
