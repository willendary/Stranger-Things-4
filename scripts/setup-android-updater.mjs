import fs from 'node:fs';
import path from 'node:path';

const APP_PACKAGE = 'com.hawkins.strangerthings.upsidedown';
const PACKAGE_DIR = APP_PACKAGE.split('.').join(path.sep);
const ROOT = process.cwd();
const ANDROID_DIR = process.env.ANDROID_DIR
  ? path.resolve(process.env.ANDROID_DIR)
  : path.join(ROOT, 'android');

if (!fs.existsSync(ANDROID_DIR)) {
  console.error('Diretório android/ não encontrado. Execute "npx cap add android" primeiro.');
  process.exit(1);
}

const pkgJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const rawAppVersion = (process.env.APP_VERSION || pkgJson.version || '1.0.0')
  .trim()
  .replace(/^[vV]/, '');
const appVersion = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(rawAppVersion)
  ? rawAppVersion
  : '1.0.0';
const parsedVersionCode = Number.parseInt(process.env.ANDROID_VERSION_CODE || '1', 10);
const versionCode = Number.isInteger(parsedVersionCode) && parsedVersionCode > 0 ? parsedVersionCode : 1;

const manifestPath = path.join(ANDROID_DIR, 'app', 'src', 'main', 'AndroidManifest.xml');
const filePathsXmlPath = path.join(ANDROID_DIR, 'app', 'src', 'main', 'res', 'xml', 'file_paths.xml');
const buildGradlePath = path.join(ANDROID_DIR, 'app', 'build.gradle');
const proguardPath = path.join(ANDROID_DIR, 'app', 'proguard-rules.pro');
const javaPackageRoot = path.join(ANDROID_DIR, 'app', 'src', 'main', 'java', PACKAGE_DIR);
const mainActivityPath = path.join(javaPackageRoot, 'MainActivity.java');
const pluginPath = path.join(javaPackageRoot, 'AppUpdaterPlugin.java');

// 1. Patch AndroidManifest.xml with REQUEST_INSTALL_PACKAGES & ACCESS_NETWORK_STATE permissions
let manifest = fs.readFileSync(manifestPath, 'utf8');
const requiredPermissions = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.REQUEST_INSTALL_PACKAGES',
];
for (const perm of requiredPermissions) {
  if (!manifest.includes(perm)) {
    manifest = manifest.replace(
      '</manifest>',
      `    <uses-permission android:name="${perm}" />\n</manifest>`
    );
  }
}
fs.writeFileSync(manifestPath, manifest, 'utf8');

// 1b. Ensure FileProvider exposes app cache directory for downloaded APK installs
if (fs.existsSync(filePathsXmlPath)) {
  let filePathsXml = fs.readFileSync(filePathsXmlPath, 'utf8');
  if (!filePathsXml.includes('<cache-path')) {
    filePathsXml = filePathsXml.replace(
      '</paths>',
      '    <cache-path name="app_updates" path="." />\n</paths>'
    );
    fs.writeFileSync(filePathsXmlPath, filePathsXml, 'utf8');
  }
} else {
  fs.mkdirSync(path.dirname(filePathsXmlPath), { recursive: true });
  fs.writeFileSync(
    filePathsXmlPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n    <external-path name="my_images" path="." />\n    <cache-path name="my_cache_images" path="." />\n</paths>\n`,
    'utf8'
  );
}

// 2. Patch app/build.gradle with versionCode, versionName, and conditional release signingConfigs
let gradle = fs.readFileSync(buildGradlePath, 'utf8');
if (!/versionCode\s+\d+/.test(gradle) || !/versionName\s+"[^"]*"/.test(gradle)) {
  console.error('Formato inesperado em android/app/build.gradle: versionCode/versionName ausentes.');
  process.exit(1);
}
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${appVersion}"`);

if (!gradle.includes('signingConfigs {')) {
  const buildTypesRegex = /buildTypes\s*\{\s*release\s*\{/;
  if (!buildTypesRegex.test(gradle)) {
    console.error('Bloco buildTypes { release { } não encontrado em android/app/build.gradle.');
    process.exit(1);
  }
  const signingBlock = `    signingConfigs {
        release {
            def ksPath = System.getenv("ANDROID_KEYSTORE_PATH")
            if (ksPath != null && !ksPath.isEmpty() && file(ksPath).exists()) {
                storeFile file(ksPath)
                storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias System.getenv("ANDROID_KEY_ALIAS")
                keyPassword System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
    }
    buildTypes {
        release {
            def ksPath = System.getenv("ANDROID_KEYSTORE_PATH")
            if (ksPath != null && !ksPath.isEmpty() && file(ksPath).exists()) {
                signingConfig signingConfigs.release
            }`;
  gradle = gradle.replace(buildTypesRegex, signingBlock);
}
fs.writeFileSync(buildGradlePath, gradle, 'utf8');

// 3. Keep native AppUpdaterPlugin methods in R8/ProGuard release builds
let proguard = fs.existsSync(proguardPath) ? fs.readFileSync(proguardPath, 'utf8') : '';
const keepRule = `-keep class ${APP_PACKAGE}.AppUpdaterPlugin { *; }\n`;
if (!proguard.includes(`${APP_PACKAGE}.AppUpdaterPlugin`)) {
  proguard = `${proguard.trimEnd()}\n\n# Keep Capacitor native auto-updater plugin\n${keepRule}`;
  fs.writeFileSync(proguardPath, proguard, 'utf8');
}

// 4. Write native Android AppUpdaterPlugin.java
fs.mkdirSync(javaPackageRoot, { recursive: true });

const appUpdaterPluginJava = `package ${APP_PACKAGE};

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private static final int MAX_REDIRECTS = 5;
    private static final Set<String> TRUSTED_HOSTS = new HashSet<>(Arrays.asList(
        "github.com",
        "api.github.com",
        "objects.githubusercontent.com",
        "release-assets.githubusercontent.com",
        "github-releases.githubusercontent.com"
    ));

    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        super.handleOnDestroy();
    }

    private boolean isTrustedUrl(String rawUrl) {
        try {
            URL parsed = new URL(rawUrl);
            if (!"https".equalsIgnoreCase(parsed.getProtocol())) {
                return false;
            }
            String host = parsed.getHost() != null ? parsed.getHost().toLowerCase(Locale.ROOT) : "";
            return TRUSTED_HOSTS.contains(host);
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String apkUrl = call.getString("url");
        if (apkUrl == null || !isTrustedUrl(apkUrl)) {
            call.reject("URL de atualização inválida ou não confiável.");
            return;
        }

        Context context = getContext();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            !context.getPackageManager().canRequestPackageInstalls()) {
            Intent settingsIntent = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + context.getPackageName())
            );
            settingsIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(settingsIntent);

            JSObject ret = new JSObject();
            ret.put("started", false);
            ret.put("needsPermission", true);
            ret.put(
                "message",
                "Autorize a instalação de atualizações nas configurações do Android e toque em Atualizar novamente."
            );
            call.resolve(ret);
            return;
        }

        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                String currentUrl = apkUrl;
                int redirects = 0;

                while (true) {
                    if (!isTrustedUrl(currentUrl)) {
                        call.reject("Redirecionamento bloqueado por segurança.");
                        return;
                    }
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("Accept", "application/octet-stream");
                    conn.connect();

                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_PERM ||
                        code == HttpURLConnection.HTTP_MOVED_TEMP ||
                        code == HttpURLConnection.HTTP_SEE_OTHER ||
                        code == 307 || code == 308) {
                        String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (location == null || ++redirects > MAX_REDIRECTS) {
                            call.reject("Falha ao seguir redirecionamento do download.");
                            return;
                        }
                        currentUrl = location;
                        continue;
                    }
                    if (code < 200 || code >= 300) {
                        conn.disconnect();
                        call.reject("Erro ao baixar atualização (HTTP " + code + ").");
                        return;
                    }
                    break;
                }

                long totalBytes = conn.getContentLengthLong();
                File updatesDir = new File(context.getCacheDir(), "updates");
                if (!updatesDir.exists()) {
                    updatesDir.mkdirs();
                }
                File apkFile = new File(updatesDir, "stranger-things-update.apk");
                if (apkFile.exists()) {
                    apkFile.delete();
                }

                long downloaded = 0;
                int lastPercent = -1;
                byte[] buffer = new byte[16384];

                try (InputStream in = conn.getInputStream();
                     FileOutputStream out = new FileOutputStream(apkFile)) {
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        out.write(buffer, 0, read);
                        downloaded += read;
                        if (totalBytes > 0) {
                            int pct = (int) Math.min(100, (downloaded * 100L) / totalBytes);
                            if (pct != lastPercent) {
                                lastPercent = pct;
                                JSObject ev = new JSObject();
                                ev.put("progress", pct);
                                ev.put("bytesDownloaded", downloaded);
                                ev.put("totalBytes", totalBytes);
                                notifyListeners("downloadProgress", ev);
                            }
                        }
                    }
                    out.flush();
                }

                JSObject doneEv = new JSObject();
                doneEv.put("progress", 100);
                doneEv.put("bytesDownloaded", downloaded);
                doneEv.put("totalBytes", totalBytes > 0 ? totalBytes : downloaded);
                notifyListeners("downloadProgress", doneEv);

                Uri apkUri = FileProvider.getUriForFile(
                    context,
                    context.getPackageName() + ".fileprovider",
                    apkFile
                );

                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK
                );
                context.startActivity(installIntent);

                JSObject ret = new JSObject();
                ret.put("started", true);
                ret.put("message", "Download concluído! Confirme a instalação na tela do Android.");
                call.resolve(ret);
            } catch (Exception ex) {
                call.reject("Erro durante atualização: " + ex.getMessage());
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }
}
`;
fs.writeFileSync(pluginPath, appUpdaterPluginJava, 'utf8');

// 5. Register AppUpdaterPlugin inside MainActivity.java
const mainActivityJava = `package ${APP_PACKAGE};

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppUpdaterPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
`;
fs.writeFileSync(mainActivityPath, mainActivityJava, 'utf8');

console.log(
  `Android auto-updater configurado: v${appVersion} (versionCode ${versionCode}) em ${APP_PACKAGE}`
);
