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
import android.os.IBinder;
import java.io.OutputStream;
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
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private long lastSent = 0, lastGps = 0;
    private int rejects = 0;
    private Location lastLoc = null;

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
            try {
                if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 10000, 15, this);
                if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 15000, 15, this);
            } catch (SecurityException e) { stopSelf(); }
        }
        return START_STICKY;
    }

    @Override
    public void onLocationChanged(Location l) {
        // Antenas/Wi-Fi dan saltos de kilómetros: sólo se aceptan con buena precisión y, si hubo GPS reciente, se ignoran.
        boolean gps = LocationManager.GPS_PROVIDER.equals(l.getProvider());
        long now = System.currentTimeMillis();
        if (gps) lastGps = now;
        else if (l.getAccuracy() > 60 || now - lastGps < 60000) return;
        if (l.getAccuracy() > 100) return;
        // Salto imposible respecto del último punto (>50 m/s): se descarta, salvo que se repita 3 veces (movimiento real).
        if (lastLoc != null) {
            float dt = Math.max(1f, (now - lastSent) / 1000f);
            if (l.distanceTo(lastLoc) / dt > 50 && ++rejects < 3) return;
        }
        rejects = 0;
        // Evita ráfagas: mínimo 8 s entre envíos, salvo que se haya movido bastante.
        if (now - lastSent < 8000 && (lastLoc == null || l.distanceTo(lastLoc) < 40)) return;
        lastSent = now; lastLoc = l;
        NearSetupPlugin.emit(l.getLatitude(), l.getLongitude(), l.getAccuracy());
        final Location f = l;
        io.execute(() -> send(f));
    }

    private void send(Location l) {
        SharedPreferences p = getSharedPreferences(PREFS, MODE_PRIVATE);
        String token = p.getString("token", null), api = p.getString("api", null);
        if (token == null || api == null) return;
        HttpURLConnection c = null;
        try {
            BatteryManager bm = (BatteryManager) getSystemService(BATTERY_SERVICE);
            int bat = bm != null ? bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) : -1;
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
            }
        } catch (Exception ignored) {
        } finally { if (c != null) c.disconnect(); }
    }

    @Override public void onStatusChanged(String s, int st, Bundle b) {}
    @Override public void onProviderEnabled(String s) {}
    @Override public void onProviderDisabled(String s) {}

    @Override
    public void onDestroy() {
        if (lm != null) try { lm.removeUpdates(this); } catch (Exception ignored) {}
        io.shutdown();
        super.onDestroy();
    }
}
