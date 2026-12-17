import { registerPlugin } from "@capacitor/core";
import type { BackgroundGeolocationPlugin } from "@capacitor-community/background-geolocation";
import { call } from "./api";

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
      backgroundTitle: "Nosotros: compartiendo tu ubicación",
      backgroundMessage: "Abrí la app para pausar o dejar de compartir cuando quieras.",
      requestPermissions: true,
      stale: false,
      distanceFilter: 15,
    },
    async (loc, err) => {
      if (err) return onError(err.code === "NOT_AUTHORIZED" ? "Falta el permiso de ubicación (elegí 'Permitir siempre')." : err.message);
      if (!loc) return;
      onPoint?.({ lat: loc.latitude, lng: loc.longitude, accuracy: loc.accuracy });
      const r = await call("POST", "/api/location", { lat: loc.latitude, lng: loc.longitude, accuracy: loc.accuracy, battery: await battery() });
      if (r.status === 403) await stopSharing();
    },
  );
}

export async function stopSharing() {
  if (!watcherId) return;
  await BG.removeWatcher({ id: watcherId });
  watcherId = null;
}
