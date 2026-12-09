import fs from 'node:fs';
import path from 'node:path';

const APP_PACKAGE = 'com.hawkins.strangerthings.upsidedown';
const PACKAGE_DIR = APP_PACKAGE.split('.').join(path.sep);
const ROOT = process.cwd();
const ANDROID_DIR = process.env.ANDROID_DIR
  ? path.resolve(process.env.ANDROID_DIR)
  : path.join(ROOT, 'android');

const rawChannel = (process.env.ANDROID_DISTRIBUTION_CHANNEL || 'direct').trim().toLowerCase();
if (rawChannel !== 'direct' && rawChannel !== 'play') {
  console.error(
    `ANDROID_DISTRIBUTION_CHANNEL inválido ("${rawChannel}"). Use "direct" ou "play".`
  );
  process.exit(1);
}
const DISTRIBUTION_CHANNEL = rawChannel;
const ENABLE_SELF_UPDATER = DISTRIBUTION_CHANNEL === 'direct';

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
const colorsXmlPath = path.join(ANDROID_DIR, 'app', 'src', 'main', 'res', 'values', 'colors.xml');
const stylesXmlPath = path.join(ANDROID_DIR, 'app', 'src', 'main', 'res', 'values', 'styles.xml');
const buildGradlePath = path.join(ANDROID_DIR, 'app', 'build.gradle');
const proguardPath = path.join(ANDROID_DIR, 'app', 'proguard-rules.pro');
const javaPackageRoot = path.join(ANDROID_DIR, 'app', 'src', 'main', 'java', PACKAGE_DIR);
const mainActivityPath = path.join(javaPackageRoot, 'MainActivity.java');
const pluginPath = path.join(javaPackageRoot, 'AppUpdaterPlugin.java');

// 1. Patch AndroidManifest.xml permissions (channel-aware) & transport/backup hardening
let manifest = fs.readFileSync(manifestPath, 'utf8');
const requiredPermissions = ENABLE_SELF_UPDATER
  ? [
      'android.permission.INTERNET',
      'android.permission.ACCESS_NETWORK_STATE',
      'android.permission.REQUEST_INSTALL_PACKAGES',
    ]
  : ['android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE'];

if (!ENABLE_SELF_UPDATER) {
  manifest = manifest.replace(
    /^\s*<uses-permission\s+android:name="android\.permission\.REQUEST_INSTALL_PACKAGES"\s*\/>\r?\n?/gm,
    ''
  );
}

for (const perm of requiredPermissions) {
  if (!manifest.includes(perm)) {
    manifest = manifest.replace(
      '</manifest>',
      `    <uses-permission android:name="${perm}" />\n</manifest>`
    );
  }
}
if (!manifest.includes('android:usesCleartextTraffic=')) {
  manifest = manifest.replace(
    /<application\b/,
    '<application android:usesCleartextTraffic="false"'
  );
}
if (manifest.includes('android:allowBackup="true"')) {
  manifest = manifest.replace('android:allowBackup="true"', 'android:allowBackup="false"');
} else if (!manifest.includes('android:allowBackup=')) {
  manifest = manifest.replace(
    /<application\b/,
    '<application android:allowBackup="false"'
  );
}
fs.writeFileSync(manifestPath, manifest, 'utf8');

// 1b. Ensure FileProvider exposes app cache directory when self-updater is enabled
if (ENABLE_SELF_UPDATER) {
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
}

// 1c. Apply dark obsidian launch theme & colors to eliminate white cold-start flash on Android
fs.mkdirSync(path.dirname(colorsXmlPath), { recursive: true });
fs.writeFileSync(
  colorsXmlPath,
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">#07070c</color>
    <color name="colorPrimaryDark">#050409</color>
    <color name="colorAccent">#dc2626</color>
</resources>
`,
  'utf8'
);

if (fs.existsSync(stylesXmlPath)) {
  fs.writeFileSync(
    stylesXmlPath,
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="colorPrimary">@color/colorPrimary</item>
        <item name="colorPrimaryDark">@color/colorPrimaryDark</item>
        <item name="colorAccent">@color/colorAccent</item>
        <item name="android:windowBackground">@color/colorPrimary</item>
    </style>

    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">@color/colorPrimary</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:windowBackground">@color/colorPrimary</item>
        <item name="windowSplashScreenBackground">@color/colorPrimary</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
</resources>
`,
    'utf8'
  );
}

// 2. Patch app/build.gradle with versionCode, versionName, resource shrinking, and env-only release signingConfigs
let gradle = fs.readFileSync(buildGradlePath, 'utf8');
if (!/versionCode\s+\d+/.test(gradle) || !/versionName\s+"[^"]*"/.test(gradle)) {
  console.error('Formato inesperado em android/app/build.gradle: versionCode/versionName ausentes.');
  process.exit(1);
}
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${appVersion}"`);

if (!gradle.includes('shrinkResources true')) {
  gradle = gradle.replace(
    /minifyEnabled\s+true/,
    'minifyEnabled true\n            shrinkResources true'
  );
}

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

// 3. Keep runtime annotations, MainActivity, and AppUpdaterPlugin intact under R8/ProGuard release minification
let proguard = fs.existsSync(proguardPath) ? fs.readFileSync(proguardPath, 'utf8') : '';
const proguardRulesToEnsure = [
  '-keepattributes RuntimeVisibleAnnotations,AnnotationDefault',
  `-keep class ${APP_PACKAGE}.MainActivity { *; }`,
  ...(ENABLE_SELF_UPDATER ? [`-keep class ${APP_PACKAGE}.AppUpdaterPlugin { *; }`] : []),
];
const missingProguardRules = proguardRulesToEnsure.filter((rule) => !proguard.includes(rule));
if (missingProguardRules.length > 0) {
  proguard = `${proguard.trimEnd()}\n\n# Keep Capacitor bridge, runtime plugin annotations, and release entry points\n${missingProguardRules.join('\n')}\n`;
  fs.writeFileSync(proguardPath, proguard, 'utf8');
}

// 4. Write or remove native Android AppUpdaterPlugin.java based on distribution channel
fs.mkdirSync(javaPackageRoot, { recursive: true });

if (ENABLE_SELF_UPDATER) {
  const appUpdaterPluginJava = `package ${APP_PACKAGE};

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.StatFs;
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
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private static final int MAX_REDIRECTS = 5;
    private static final long MAX_APK_BYTES = 150L * 1024L * 1024L;
    private static final long MIN_FREE_SPACE_HEADROOM_BYTES = 20L * 1024L * 1024L;
    private static final Set<String> TRUSTED_HOSTS = new HashSet<>(Arrays.asList(
        "github.com",
        "api.github.com",
        "objects.githubusercontent.com",
        "release-assets.githubusercontent.com",
        "github-releases.githubusercontent.com"
    ));

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean isDownloading = new AtomicBoolean(false);
    private final AtomicBoolean cancelled = new AtomicBoolean(false);
    private volatile HttpURLConnection activeConn = null;

    @Override
    protected void handleOnDestroy() {
        cancelled.set(true);
        HttpURLConnection conn = activeConn;
        if (conn != null) {
            try {
                conn.disconnect();
            } catch (Exception ignored) {
            }
        }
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

    private boolean isValidSha256Hex(String value) {
        if (value == null || value.length() != 64) {
            return false;
        }
        for (int i = 0; i < 64; i++) {
            char c = value.charAt(i);
            boolean hex =
                (c >= '0' && c <= '9') ||
                (c >= 'a' && c <= 'f') ||
                (c >= 'A' && c <= 'F');
            if (!hex) {
                return false;
            }
        }
        return true;
    }

    private String toHex(byte[] digest) {
        StringBuilder sb = new StringBuilder(digest.length * 2);
        for (byte b : digest) {
            sb.append(String.format(Locale.ROOT, "%02x", b & 0xff));
        }
        return sb.toString();
    }

    @SuppressWarnings("deprecation")
    private long getVersionCodeCompat(PackageInfo info) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            return info.getLongVersionCode();
        }
        return info.versionCode;
    }

    private boolean isDisallowedContentType(String contentType) {
        if (contentType == null) {
            return false;
        }
        String lower = contentType.toLowerCase(Locale.ROOT);
        return lower.contains("text/html") ||
            lower.contains("text/plain") ||
            lower.contains("application/json") ||
            lower.contains("application/xml");
    }

    private void safeDelete(File file) {
        if (file != null && file.exists()) {
            try {
                file.delete();
            } catch (Exception ignored) {
            }
        }
    }

    @PluginMethod
    public void cancelDownload(PluginCall call) {
        cancelled.set(true);
        HttpURLConnection conn = activeConn;
        if (conn != null) {
            try {
                conn.disconnect();
            } catch (Exception ignored) {
            }
        }
        JSObject ret = new JSObject();
        ret.put("cancelled", true);
        ret.put("message", "Download cancelado pelo usuário.");
        call.resolve(ret);
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String apkUrl = call.getString("url");
        if (apkUrl == null || !isTrustedUrl(apkUrl)) {
            call.reject("URL de atualização inválida ou não confiável.");
            return;
        }

        String rawExpectedSha256 = call.getString("expectedSha256");
        final String expectedSha256 =
            isValidSha256Hex(rawExpectedSha256)
                ? rawExpectedSha256.trim().toLowerCase(Locale.ROOT)
                : null;
        Long expectedSizeObj = call.getLong("expectedSizeBytes");
        final long expectedSizeBytes =
            expectedSizeObj != null && expectedSizeObj > 0L ? expectedSizeObj : 0L;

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

        if (!isDownloading.compareAndSet(false, true)) {
            call.reject("Já existe um download de atualização em andamento.");
            return;
        }
        cancelled.set(false);

        executor.execute(() -> {
            HttpURLConnection conn = null;
            File partFile = null;
            File apkFile = null;
            try {
                String currentUrl = apkUrl;
                int redirects = 0;

                while (true) {
                    if (cancelled.get()) {
                        JSObject ret = new JSObject();
                        ret.put("started", false);
                        ret.put("cancelled", true);
                        ret.put("message", "Download cancelado pelo usuário.");
                        call.resolve(ret);
                        return;
                    }
                    if (!isTrustedUrl(currentUrl)) {
                        call.reject("Redirecionamento bloqueado por segurança.");
                        return;
                    }
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    activeConn = conn;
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
                        activeConn = null;
                        if (location == null || ++redirects > MAX_REDIRECTS) {
                            call.reject("Falha ao seguir redirecionamento do download.");
                            return;
                        }
                        currentUrl = new URL(url, location).toString();
                        continue;
                    }
                    if (code < 200 || code >= 300) {
                        conn.disconnect();
                        activeConn = null;
                        call.reject("Erro ao baixar atualização (HTTP " + code + ").");
                        return;
                    }
                    break;
                }

                if (isDisallowedContentType(conn.getContentType())) {
                    call.reject("Resposta inesperada do servidor ao baixar o pacote APK.");
                    return;
                }

                long totalBytes = conn.getContentLengthLong();
                if (totalBytes > MAX_APK_BYTES) {
                    call.reject("Arquivo de atualização excede o tamanho máximo permitido.");
                    return;
                }

                File updatesDir = new File(context.getCacheDir(), "updates");
                if (!updatesDir.exists()) {
                    updatesDir.mkdirs();
                }

                long requiredBytes =
                    Math.max(totalBytes > 0L ? totalBytes : 0L, expectedSizeBytes) +
                    MIN_FREE_SPACE_HEADROOM_BYTES;
                StatFs statFs = new StatFs(updatesDir.getAbsolutePath());
                if (statFs.getAvailableBytes() < requiredBytes) {
                    call.reject("Espaço insuficiente no dispositivo para baixar a atualização. Libere espaço e tente novamente.");
                    return;
                }

                partFile = new File(updatesDir, "stranger-things-update.apk.part");
                apkFile = new File(updatesDir, "stranger-things-update.apk");
                safeDelete(partFile);

                long downloaded = 0;
                int lastPercent = -1;
                byte[] buffer = new byte[16384];
                byte[] headerBytes = new byte[4];
                int headerFilled = 0;
                MessageDigest sha256 = MessageDigest.getInstance("SHA-256");

                try (InputStream in = conn.getInputStream();
                     FileOutputStream out = new FileOutputStream(partFile)) {
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        if (cancelled.get()) {
                            safeDelete(partFile);
                            JSObject ret = new JSObject();
                            ret.put("started", false);
                            ret.put("cancelled", true);
                            ret.put("message", "Download cancelado pelo usuário.");
                            call.resolve(ret);
                            return;
                        }
                        downloaded += read;
                        if (downloaded > MAX_APK_BYTES) {
                            throw new IllegalStateException("Pacote APK excedeu o limite seguro de tamanho.");
                        }
                        if (headerFilled < 4) {
                            int toCopy = Math.min(4 - headerFilled, read);
                            System.arraycopy(buffer, 0, headerBytes, headerFilled, toCopy);
                            headerFilled += toCopy;
                        }
                        sha256.update(buffer, 0, read);
                        out.write(buffer, 0, read);

                        long progressTotal = totalBytes > 0L ? totalBytes : expectedSizeBytes;
                        if (progressTotal > 0L) {
                            int pct = (int) Math.min(100, (downloaded * 100L) / progressTotal);
                            if (pct != lastPercent) {
                                lastPercent = pct;
                                JSObject ev = new JSObject();
                                ev.put("progress", pct);
                                ev.put("bytesDownloaded", downloaded);
                                ev.put("totalBytes", progressTotal);
                                notifyListeners("downloadProgress", ev);
                            }
                        }
                    }
                    out.flush();
                }

                if (cancelled.get()) {
                    safeDelete(partFile);
                    JSObject ret = new JSObject();
                    ret.put("started", false);
                    ret.put("cancelled", true);
                    ret.put("message", "Download cancelado pelo usuário.");
                    call.resolve(ret);
                    return;
                }

                if (totalBytes > 0L && downloaded != totalBytes) {
                    safeDelete(partFile);
                    call.reject("Download incompleto. Verifique sua conexão e tente novamente.");
                    return;
                }

                boolean validApkZipHeader =
                    headerFilled == 4 &&
                    headerBytes[0] == 0x50 &&
                    headerBytes[1] == 0x4B &&
                    headerBytes[2] == 0x03 &&
                    headerBytes[3] == 0x04;
                if (downloaded < 4 || !validApkZipHeader) {
                    safeDelete(partFile);
                    call.reject("Arquivo baixado não é um pacote APK válido.");
                    return;
                }

                if (expectedSha256 != null) {
                    String actualSha256 = toHex(sha256.digest());
                    if (!expectedSha256.equalsIgnoreCase(actualSha256)) {
                        safeDelete(partFile);
                        call.reject("Verificação de integridade (SHA-256) falhou. O arquivo baixado foi descartado por segurança.");
                        return;
                    }
                }

                PackageManager pm = context.getPackageManager();
                PackageInfo archiveInfo = pm.getPackageArchiveInfo(partFile.getAbsolutePath(), 0);
                if (archiveInfo == null || archiveInfo.packageName == null) {
                    safeDelete(partFile);
                    call.reject("Pacote APK corrompido ou ilegível. Instalação abortada.");
                    return;
                }
                if (!context.getPackageName().equals(archiveInfo.packageName)) {
                    safeDelete(partFile);
                    call.reject("Pacote APK incompatível com este aplicativo. Instalação bloqueada.");
                    return;
                }

                PackageInfo installedInfo = pm.getPackageInfo(context.getPackageName(), 0);
                long archiveVersionCode = getVersionCodeCompat(archiveInfo);
                long installedVersionCode = getVersionCodeCompat(installedInfo);
                if (archiveVersionCode <= installedVersionCode) {
                    safeDelete(partFile);
                    call.reject("A versão baixada não é mais recente que a instalada (downgrade bloqueado).");
                    return;
                }

                safeDelete(apkFile);
                if (!partFile.renameTo(apkFile)) {
                    safeDelete(partFile);
                    call.reject("Não foi possível preparar o pacote APK verificado para instalação.");
                    return;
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
                ret.put("message", "Integridade verificada! Confirme a instalação na tela do Android.");
                call.resolve(ret);
            } catch (Exception ex) {
                safeDelete(partFile);
                if (cancelled.get()) {
                    JSObject ret = new JSObject();
                    ret.put("started", false);
                    ret.put("cancelled", true);
                    ret.put("message", "Download cancelado pelo usuário.");
                    call.resolve(ret);
                } else {
                    call.reject("Erro durante atualização: " + ex.getMessage());
                }
            } finally {
                activeConn = null;
                if (conn != null) {
                    try {
                        conn.disconnect();
                    } catch (Exception ignored) {
                    }
                }
                isDownloading.set(false);
            }
        });
    }
}
`;
  fs.writeFileSync(pluginPath, appUpdaterPluginJava, 'utf8');
} else if (fs.existsSync(pluginPath)) {
  fs.rmSync(pluginPath, { force: true });
}

// 5. Write MainActivity.java (register AppUpdaterPlugin only on direct distribution channel)
const pluginRegistrationLine = ENABLE_SELF_UPDATER
  ? '        registerPlugin(AppUpdaterPlugin.class);\n'
  : '';
const mainActivityJava = `package ${APP_PACKAGE};

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
${pluginRegistrationLine}        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
`;
fs.writeFileSync(mainActivityPath, mainActivityJava, 'utf8');

console.log(
  `Android release pipeline configurado [${DISTRIBUTION_CHANNEL}]: v${appVersion} (versionCode ${versionCode}) em ${APP_PACKAGE}`
);
