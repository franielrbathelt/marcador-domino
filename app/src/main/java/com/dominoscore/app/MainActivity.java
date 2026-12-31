package com.dominoscore.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {

    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#153F31"));
        w.setNavigationBarColor(Color.WHITE);
        // La pantalla no se apaga mientras se juega.
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#F3F0E8"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);      // localStorage: guarda partidas e historial
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);

        web.loadUrl("file:///android_asset/index.html");
    }

    /** Puente mínimo para compartir resultados con otras apps. */
    private class Bridge {
        @JavascriptInterface
        public boolean isNight() {
            int mode = getResources().getConfiguration().uiMode;
            return (mode & android.content.res.Configuration.UI_MODE_NIGHT_MASK)
                    == android.content.res.Configuration.UI_MODE_NIGHT_YES;
        }

        @JavascriptInterface
        public void setNightBars(boolean dark) {
            runOnUiThread(() -> {
                Window w = getWindow();
                w.setNavigationBarColor(dark ? 0xff1c2522 : Color.WHITE);
                w.setStatusBarColor(dark ? 0xff164433 : 0xff153f31);
                View decor = w.getDecorView();
                int flags = decor.getSystemUiVisibility();
                decor.setSystemUiVisibility(dark ? flags & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
                        : flags | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            });
        }

        @JavascriptInterface
        public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_TEXT, text);
            startActivity(Intent.createChooser(i, "Compartir resultado"));
        }
    }

    @Override
    public void onBackPressed() {
        // Primero deja que la app cierre hojas/pantallas; si no hay nada que cerrar, sale.
        web.evaluateJavascript("window.handleBack ? window.handleBack() : false", value -> {
            if (!"true".equals(value)) {
                finish();
            }
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        web.evaluateJavascript("window.refreshTheme && window.refreshTheme()", null);
    }
}
