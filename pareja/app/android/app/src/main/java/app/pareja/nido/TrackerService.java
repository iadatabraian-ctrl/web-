package app.pareja.nido;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.IBinder;
import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.location.FusedLocationProviderClient;
import com.google.android.gms.location.LocationCallback;
import com.google.android.gms.location.LocationRequest;
import com.google.android.gms.location.LocationResult;
import com.google.android.gms.location.LocationServices;
import com.google.android.gms.location.Priority;
import java.io.File;
import java.io.FileWriter;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** Servicio en primer plano que sube la ubicación por su cuenta (HTTP nativo), sin depender de la pantalla ni del WebView. */
public class TrackerService extends Service implements LocationListener {
    static final String PREFS = "near_tracker";
    static final String CH = "near_tracking";
    private LocationManager lm;
    private FusedLocationProviderClient fused;
    private boolean useFused = false;
    private final LocationCallback fusedCb = new LocationCallback() {
        @Override public void onLocationResult(LocationResult r) { for (Location l : r.getLocations()) onLocationChanged(l); }
    };
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private long lastSent = 0, lastGps = 0, lastFixAt = 0;
    private int rejects = 0;
    private Location cand = null;
    private Location lastLoc = null;
    // Latido: con el teléfono quieto Android no avisa (filtro de 15 m) y el servidor lo da por desconectado a los ~6 min,
    // cortando el tiempo "juntos". Cada 60 s se reenvía el último punto para que siga contando.
    private final Handler hb = new Handler(Looper.getMainLooper());
    private final Runnable beat = new Runnable() {
        @Override public void run() {
            long now = System.currentTimeMillis();
            // Si el último punto aceptado es reciente se reenvía (teléfono quieto). Si es viejo, NO se reenvía como si fuera de ahora:
            // se pide una ubicación nueva y, mientras no llegue, el otro ve "pendiente de sincronizar" en vez de un lugar equivocado.
            boolean fresh = lastLoc != null && now - lastFixAt < 8 * 60000;
            if (fresh && now - lastSent >= 55000) { lastSent = now; final Location f = lastLoc; final long hts = now; io.execute(() -> send(f, hts)); }
            else if (!fresh) requestFix();
            hb.postDelayed(this, 60000);
        }
    };
    private boolean beating = false;

    @SuppressWarnings({"deprecation", "MissingPermission"})
    private void requestFix() {
        if (useFused && fused != null) {
            try { fused.getCurrentLocation(Priority.PRIORITY_HIGH_ACCURACY, null).addOnSuccessListener(l -> { if (l != null) onLocationChanged(l); }); } catch (SecurityException ignored) {}
            return;
        }
        if (lm == null) return;
        try {
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) lm.requestSingleUpdate(LocationManager.GPS_PROVIDER, this, Looper.getMainLooper());
            if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) lm.requestSingleUpdate(LocationManager.NETWORK_PROVIDER, this, Looper.getMainLooper());
        } catch (SecurityException | IllegalArgumentException ignored) {}
    }
    private long lastQueuedTs = 0;
    private double lastQLat = 0, lastQLng = 0;
    static final long QUEUE_MAX_AGE = 24L * 3600_000L;
    static final int QUEUE_MAX = 1500;

    static void start(Context c) {
        Intent i = new Intent(c, TrackerService.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) c.startForegroundService(i); else c.startService(i);
    }

    static void stop(Context c) { c.stopService(new Intent(c, TrackerService.class)); }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
        if (!p.getBoolean("enabled", false)) { stopSelf(); return START_NOT_STICKY; }
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm.getNotificationChannel(CH) == null) {
            NotificationChannel ch = new NotificationChannel(CH, "Near · ubicación en segundo plano", NotificationManager.IMPORTANCE_MIN);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(this, MainActivity.class);
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        Notification n = b.setContentTitle("Near").setContentText("Compartiendo ubicación")
            .setSmallIcon(R.drawable.ic_stat_near).setContentIntent(pi).setOngoing(true).build();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) startForeground(1701, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(1701, n);
        } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        if (lm == null) {
            lm = (LocationManager) getSystemService(LOCATION_SERVICE);
            useFused = GoogleApiAvailability.getInstance().isGooglePlayServicesAvailable(this) == ConnectionResult.SUCCESS;
            try {
                if (useFused) {
                    // Motor de Google Maps: mezcla GPS, Wi-Fi, antenas y sensores de movimiento, y descarta los saltos.
                    fused = LocationServices.getFusedLocationProviderClient(this);
                    LocationRequest rq = new LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 4000)
                        .setMinUpdateIntervalMillis(2000).setMinUpdateDistanceMeters(5).setWaitForAccurateLocation(false).build();
                    fused.requestLocationUpdates(rq, fusedCb, Looper.getMainLooper());
                } else {
                    if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 10000, 15, this);
                    if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 15000, 15, this);
                }
            } catch (SecurityException e) { stopSelf(); }
        }
        requestFix();
        if (!beating) { beating = true; hb.postDelayed(beat, 60000); }
        return START_STICKY;
    }

    @Override
    public void onLocationChanged(Location l) {
        // Antenas/Wi-Fi dan saltos de kilómetros: sólo se aceptan con buena precisión y, si hubo GPS reciente, se ignoran.
        boolean fz = "fused".equals(l.getProvider()) && l.getAccuracy() <= 50;
        boolean gps = LocationManager.GPS_PROVIDER.equals(l.getProvider()) || fz;
        long now = System.currentTimeMillis();
        // Fix "viejo" (Android entrega la última ubicación de red guardada como si fuera nueva): se descarta. Si no, el teléfono queda
        // clavado en el lugar anterior —por ejemplo tu casa— mientras estás en otro (caso iglesia del 19/12: 47 min con la misma posición).
        if (l.getTime() > 0 && now - l.getTime() > 30000) return;
        if (gps) lastGps = now;
        // Sin un punto aceptado hace 2 min (adentro de un edificio, sin Wi-Fi), se aceptan también fixes de red menos precisos:
        // es mejor mostrar la zona aproximada y actualizada que quedarse clavado en el lugar anterior.
        boolean starved = now - lastFixAt > 120000;
        double maxAcc = starved ? 300 : 100;
        // Con GPS reciente (2 min) las antenas se ignoran por completo: sus puntos corridos dibujan "recorridos paralelos".
        if (!gps && (l.getAccuracy() > (starved ? 300 : 40) || now - lastGps < 120000)) return;
        if (l.getAccuracy() > maxAcc) return;
        // Fix de red que salta >120 m del último punto (adentro de casa suele dar saltos de 300-900 m): se acepta solo si el siguiente
        // fix de red lo confirma (a menos de 100 m). Un movimiento real se confirma en segundos; un salto suelto se descarta.
        if (!gps && lastLoc != null && l.distanceTo(lastLoc) > 120) {
            if (cand != null && l.distanceTo(cand) < 100 && now - cand.getTime() < 120000) { cand = null; }
            else { cand = new Location(l); return; }
        } else if (gps) { cand = null; }
        // Salto imposible respecto del último punto (>50 m/s): se descarta, salvo que se repita 3 veces (movimiento real).
        if (lastLoc != null) {
            float dt = Math.max(1f, (now - lastSent) / 1000f);
            if (l.distanceTo(lastLoc) / dt > 50 && ++rejects < 3) return;
        }
        rejects = 0;
        // Evita ráfagas: mínimo 8 s entre envíos, salvo que se haya movido bastante.
        if (now - lastSent < 8000 && (lastLoc == null || l.distanceTo(lastLoc) < 40)) return;
        lastSent = now; lastLoc = l; lastFixAt = now;
        NearSetupPlugin.emit(l.getLatitude(), l.getLongitude(), l.getAccuracy());
        final Location f = l;
        io.execute(() -> send(f, 0));
    }

    // tsOverride > 0: latido (se reenvía el último punto) → en la cola sin conexión cuenta con la hora actual, no la del GPS original.
    private void send(Location l, long tsOverride) {
        SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
        String token = p.getString("token", null), api = p.getString("api", null);
        if (token == null || api == null) return;
        int bat = -1;
        try {
            BatteryManager bm = (BatteryManager) getSystemService(BATTERY_SERVICE);
            bat = bm != null ? bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) : -1;
        } catch (Exception ignored) {}
        HttpURLConnection c = null;
        boolean ok = false;
        try {
            JSONObject j = new JSONObject().put("lat", l.getLatitude()).put("lng", l.getLongitude()).put("accuracy", l.getAccuracy());
            if (bat > 0) j.put("battery", bat);
            c = (HttpURLConnection) new URL(api + "/api/location").openConnection();
            c.setRequestMethod("POST");
            c.setConnectTimeout(15000); c.setReadTimeout(15000);
            c.setRequestProperty("content-type", "application/json");
            c.setRequestProperty("authorization", "Bearer " + token);
            c.setDoOutput(true);
            try (OutputStream o = c.getOutputStream()) { o.write(j.toString().getBytes("UTF-8")); }
            int code = c.getResponseCode();
            if (code == 403 || code == 401) {
                p.edit().putBoolean("enabled", false).apply();
                stopSelf();
                return;
            }
            ok = code >= 200 && code < 300;
            if (!ok && code < 500) return; // error de datos: no vale la pena reintentar
        } catch (Exception ignored) {
        } finally { if (c != null) c.disconnect(); }
        if (ok) flushQueue(token, api);
        else enqueue(l, bat, tsOverride);
    }

    // ---- Cola sin conexión: guarda los puntos con la hora real del GPS y los sube cuando vuelve la red. ----
    private File qfile() { return new File(getFilesDir(), "offline_points.jsonl"); }

    private synchronized void enqueue(Location l, int bat, long tsOverride) {
        try {
            long ts = tsOverride > 0 ? tsOverride : (l.getTime() > 0 ? l.getTime() : System.currentTimeMillis());
            // Un punto cada 2 min o 50 m es suficiente para reconstruir los tramos juntos.
            float[] d = new float[1];
            if (lastQueuedTs != 0) {
                Location.distanceBetween(lastQLat, lastQLng, l.getLatitude(), l.getLongitude(), d);
                if (ts - lastQueuedTs < 120000 && d[0] < 50) return;
            }
            lastQueuedTs = ts; lastQLat = l.getLatitude(); lastQLng = l.getLongitude();
            JSONObject j = new JSONObject().put("ts", ts).put("lat", l.getLatitude()).put("lng", l.getLongitude()).put("accuracy", l.getAccuracy());
            if (bat > 0) j.put("battery", bat);
            File f = qfile();
            try (FileWriter w = new FileWriter(f, true)) { w.write(j.toString() + "\n"); }
            trimQueue();
        } catch (Exception ignored) {}
    }

    private List<String> readQueue() {
        List<String> out = new ArrayList<>();
        try {
            File f = qfile();
            if (!f.exists()) return out;
            long minTs = System.currentTimeMillis() - QUEUE_MAX_AGE;
            for (String line : Files.readAllLines(f.toPath(), StandardCharsets.UTF_8)) {
                if (line.isEmpty()) continue;
                try { if (new JSONObject(line).getLong("ts") >= minTs) out.add(line); } catch (Exception ignored) {}
            }
        } catch (Exception ignored) {}
        return out;
    }

    private void writeQueue(List<String> lines) {
        try {
            File f = qfile();
            if (lines.isEmpty()) { f.delete(); return; }
            try (FileWriter w = new FileWriter(f, false)) { for (String s : lines) w.write(s + "\n"); }
        } catch (Exception ignored) {}
    }

    private void trimQueue() {
        List<String> q = readQueue();
        if (q.size() > QUEUE_MAX) q = q.subList(q.size() - QUEUE_MAX, q.size());
        writeQueue(q);
    }

    private synchronized void flushQueue(String token, String api) {
        List<String> q = readQueue();
        while (!q.isEmpty()) {
            int n = Math.min(300, q.size());
            JSONArray arr = new JSONArray();
            for (int i = 0; i < n; i++) { try { arr.put(new JSONObject(q.get(i))); } catch (Exception ignored) {} }
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(api + "/api/location/batch").openConnection();
                c.setRequestMethod("POST");
                c.setConnectTimeout(15000); c.setReadTimeout(30000);
                c.setRequestProperty("content-type", "application/json");
                c.setRequestProperty("authorization", "Bearer " + token);
                c.setDoOutput(true);
                try (OutputStream o = c.getOutputStream()) { o.write(new JSONObject().put("points", arr).toString().getBytes("UTF-8")); }
                int code = c.getResponseCode();
                if (code >= 500) break;           // reintenta en el próximo envío
                q = new ArrayList<>(q.subList(n, q.size())); // aceptado (o rechazado por datos): se descarta
                writeQueue(q);
            } catch (Exception e) {
                break;
            } finally { if (c != null) c.disconnect(); }
        }
        if (q.isEmpty()) { lastQueuedTs = 0; }
    }

    @Override public void onStatusChanged(String s, int st, Bundle b) {}
    @Override public void onProviderEnabled(String s) {}
    @Override public void onProviderDisabled(String s) {}

    @Override
    public void onDestroy() {
        hb.removeCallbacks(beat); beating = false;
        if (lm != null) try { lm.removeUpdates(this); } catch (Exception ignored) {}
        if (fused != null) try { fused.removeLocationUpdates(fusedCb); } catch (Exception ignored) {}
        io.shutdown();
        super.onDestroy();
    }
}
