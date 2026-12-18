package app.pareja.nido;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(NearSetupPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Canal de la notificación fija de ubicación, en importancia mínima: silenciosa,
        // sin ícono en la barra de estado ni aviso en la pantalla de bloqueo. Se crea antes
        // que el plugin (que usaría importancia normal con este mismo id).
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            String id = "com.equimaps.capacitor_background_geolocation";
            if (nm != null && nm.getNotificationChannel(id) == null) {
                NotificationChannel ch = new NotificationChannel(id, "Near · ubicación en segundo plano", NotificationManager.IMPORTANCE_MIN);
                ch.setShowBadge(false);
                ch.enableLights(false);
                ch.enableVibration(false);
                ch.setSound(null, null);
                nm.createNotificationChannel(ch);
            }
        }
    }
}
