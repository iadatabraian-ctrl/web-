package app.pareja.nido;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Estado y atajos de ajustes del sistema que la app necesita para compartir ubicación en segundo plano. */
@CapacitorPlugin(name = "NearSetup")
public class NearSetupPlugin extends Plugin {
    private static NearSetupPlugin inst;

    @Override public void load() { inst = this; }

    static void emit(double lat, double lng, double acc) {
        if (inst == null) return;
        JSObject o = new JSObject();
        o.put("lat", lat); o.put("lng", lng); o.put("accuracy", acc);
        inst.notifyListeners("point", o);
    }

    @PluginMethod
    public void startTracking(PluginCall call) {
        getContext().getSharedPreferences(TrackerService.PREFS, android.content.Context.MODE_PRIVATE).edit()
            .putString("token", call.getString("token")).putString("api", call.getString("api")).putBoolean("enabled", true).apply();
        try { TrackerService.start(getContext()); call.resolve(); } catch (Exception e) { call.reject(e.getMessage()); }
    }

    @PluginMethod
    public void stopTracking(PluginCall call) {
        getContext().getSharedPreferences(TrackerService.PREFS, android.content.Context.MODE_PRIVATE).edit().putBoolean("enabled", false).apply();
        TrackerService.stop(getContext());
        call.resolve();
    }


    @PluginMethod
    public void status(PluginCall call) {
        boolean fine = ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        boolean bg = Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
            || ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED;
        PowerManager pm = (PowerManager) getContext().getSystemService(android.content.Context.POWER_SERVICE);
        boolean battery = pm != null && pm.isIgnoringBatteryOptimizations(getContext().getPackageName());
        JSObject o = new JSObject();
        o.put("location", fine && bg);
        o.put("battery", battery);
        call.resolve(o);
    }

    private void launch(Intent i) {
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
    }

    private void appSettings() {
        launch(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName())));
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        appSettings();
        call.resolve();
    }

    @PluginMethod
    public void requestBattery(PluginCall call) {
        try {
            launch(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getContext().getPackageName())));
        } catch (Exception e) {
            try { launch(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception e2) { appSettings(); }
        }
        call.resolve();
    }

    /** Autoinicio: sólo existe en algunas marcas (Xiaomi, etc.); si no se encuentra, abre los ajustes de la app. */
    @PluginMethod
    public void openAutostart(PluginCall call) {
        String[][] targets = {
            {"com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"},
            {"com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
            {"com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"},
            {"com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity"},
            {"com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"},
            {"com.samsung.android.lool", "com.samsung.android.sm.ui.battery.BatteryActivity"},
        };
        for (String[] t : targets) {
            try {
                Intent i = new Intent();
                i.setClassName(t[0], t[1]);
                launch(i);
                call.resolve();
                return;
            } catch (Exception ignored) { }
        }
        appSettings();
        call.resolve();
    }
}
