package app.pareja.nido;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Tras reiniciar el celular, retoma el uso compartido si estaba activo. */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (!c.getSharedPreferences(TrackerService.PREFS, Context.MODE_PRIVATE).getBoolean("enabled", false)) return;
        try { TrackerService.start(c); } catch (Exception ignored) { }
    }
}
