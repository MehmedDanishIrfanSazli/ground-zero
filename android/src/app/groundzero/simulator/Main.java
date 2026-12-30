package app.groundzero.simulator;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/** Shows the simulator, which is packed inside the app, full screen. */
public class Main extends Activity {
    static final String PAGE = "file:///android_asset/index.html";
    static long lastGone = -60000;
    WebView web;
    String insets = "0,0,0,0";

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        // Draw behind the camera cutout. Reflection, because these arrived in Android 9.
        if (Build.VERSION.SDK_INT >= 28) try {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p, 1); // short edges
            getWindow().setAttributes(p);
        } catch (ReflectiveOperationException e) { /* The bar beside the camera stays black. */ }
        web = new WebView(this);
        web.setBackgroundColor(0xff05070b);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new Client());
        web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) { cutout(in); return v.onApplyWindowInsets(in); }
        });
        setContentView(web);
        web.loadUrl(PAGE);
        fullScreen();
    }

    /** Tells the page how much room the camera takes on each side, so no button sits under it. */
    void cutout(WindowInsets in) {
        if (Build.VERSION.SDK_INT < 28) return;
        try {
            Object c = WindowInsets.class.getMethod("getDisplayCutout").invoke(in);
            StringBuilder b = new StringBuilder();
            for (String side : new String[] { "Left", "Top", "Right", "Bottom" }) {
                int px = c == null ? 0 : (Integer) c.getClass().getMethod("getSafeInset" + side).invoke(c);
                b.append(b.length() > 0 ? "," : "").append(Math.round(px / getResources().getDisplayMetrics().density));
            }
            insets = b.toString();
            tell();
        } catch (ReflectiveOperationException e) { /* Keep the last known sizes. */ }
    }
    void tell() { if (web != null) web.evaluateJavascript("window.appInsets && appInsets(" + insets + ")", null); }

    class Client extends WebViewClient {
        @Override public void onPageFinished(WebView v, String url) { tell(); }
        @Override @SuppressWarnings("deprecation")
        public boolean shouldOverrideUrlLoading(WebView v, String url) {
            if (url.startsWith("https://")) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
                catch (RuntimeException e) { Toast.makeText(Main.this, "No browser found to open this link.", Toast.LENGTH_LONG).show(); }
            }
            return true;
        }
        // Android 8 and later call this when the page's process dies, for example when memory runs out.
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            long now = SystemClock.elapsedRealtime();
            boolean again = now - lastGone > 30000;
            lastGone = now;
            web = null;
            setContentView(new View(Main.this));
            v.destroy();
            if (again) recreate();
            else { Toast.makeText(Main.this, "Ground Zero ran out of memory.", Toast.LENGTH_LONG).show(); finish(); }
            return true;
        }
    }

    @SuppressWarnings("deprecation") void fullScreen() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean has) { super.onWindowFocusChanged(has); if (has) fullScreen(); }

    /** Back closes what is open first. On the plain globe it leaves the app. */
    @Override public void onBackPressed() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("window.appBack ? appBack() : false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String used) { if (!"true".equals(used)) moveTaskToBack(true); }
        });
    }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); fullScreen(); }
    @Override protected void onDestroy() { if (web != null) { setContentView(new View(this)); web.destroy(); web = null; } super.onDestroy(); }
}
