import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const APP_PACKAGE = 'com.hawkins.strangerthings.upsidedown';

test('setup-android-updater.mjs patches the real Capacitor 9 Android template cleanly and idempotently', () => {
  const templateTar = path.join(ROOT, 'node_modules/@capacitor/cli/assets/android-template.tar.gz');
  assert.ok(fs.existsSync(templateTar), 'Capacitor Android template archive must exist');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'st4-android-template-'));
  try {
    execFileSync('tar', ['-xzf', templateTar, '-C', tmpDir]);

    const runSetup = (version: string, versionCode: string) =>
      execFileSync('node', [path.join(ROOT, 'scripts/setup-android-updater.mjs')], {
        cwd: ROOT,
        env: {
          ...process.env,
          ANDROID_DIR: tmpDir,
          APP_VERSION: version,
          ANDROID_VERSION_CODE: versionCode,
        },
        encoding: 'utf8',
      });

    // First run
    const out1 = runSetup('v1.2.42', '1042');
    assert.match(out1, /v1\.2\.42 \(versionCode 1042\)/);

    // Second run (idempotency check)
    const out2 = runSetup('1.2.43', '1043');
    assert.match(out2, /v1\.2\.43 \(versionCode 1043\)/);

    // 1. AndroidManifest.xml permissions (present exactly once each)
    const manifest = fs.readFileSync(
      path.join(tmpDir, 'app/src/main/AndroidManifest.xml'),
      'utf8'
    );
    for (const perm of [
      'android.permission.INTERNET',
      'android.permission.ACCESS_NETWORK_STATE',
      'android.permission.REQUEST_INSTALL_PACKAGES',
    ]) {
      const count = manifest.split(perm).length - 1;
      assert.equal(count, 1, `Permission ${perm} should appear exactly once in AndroidManifest.xml`);
    }
    assert.match(manifest, /android:usesCleartextTraffic="false"/);
    assert.match(manifest, /android:allowBackup="false"/);

    // 2. FileProvider exposes cache-path so APK in cacheDir/updates can be installed
    const filePathsXml = fs.readFileSync(
      path.join(tmpDir, 'app/src/main/res/xml/file_paths.xml'),
      'utf8'
    );
    assert.match(filePathsXml, /<cache-path[^>]+path="\."/);

    // 2b. Dark obsidian launch theme & colors eliminate white cold-start flash
    const colorsXml = fs.readFileSync(
      path.join(tmpDir, 'app/src/main/res/values/colors.xml'),
      'utf8'
    );
    const stylesXml = fs.readFileSync(
      path.join(tmpDir, 'app/src/main/res/values/styles.xml'),
      'utf8'
    );
    assert.match(colorsXml, /#07070c/);
    assert.match(stylesXml, /windowSplashScreenBackground/);

    // 3. app/build.gradle has updated version, shrinkResources, env-only signingConfigs, and zero duplicates
    const gradle = fs.readFileSync(path.join(tmpDir, 'app/build.gradle'), 'utf8');
    assert.match(gradle, /versionCode 1043/);
    assert.match(gradle, /versionName "1\.2\.43"/);
    assert.match(gradle, /minifyEnabled true/);
    assert.match(gradle, /shrinkResources true/);
    assert.equal(gradle.split('signingConfigs {').length - 1, 1);
    assert.match(gradle, /System\.getenv\("ANDROID_KEYSTORE_PATH"\)/);
    assert.match(gradle, /System\.getenv\("ANDROID_KEYSTORE_PASSWORD"\)/);
    assert.match(gradle, /System\.getenv\("ANDROID_KEY_ALIAS"\)/);
    assert.match(gradle, /System\.getenv\("ANDROID_KEY_PASSWORD"\)/);

    // 4. ProGuard keeps runtime annotations, MainActivity, and AppUpdaterPlugin once
    const proguard = fs.readFileSync(path.join(tmpDir, 'app/proguard-rules.pro'), 'utf8');
    assert.equal(
      proguard.split('-keepattributes RuntimeVisibleAnnotations,AnnotationDefault').length - 1,
      1
    );
    assert.equal(
      proguard.split(`-keep class ${APP_PACKAGE}.MainActivity`).length - 1,
      1
    );
    assert.equal(
      proguard.split(`-keep class ${APP_PACKAGE}.AppUpdaterPlugin`).length - 1,
      1,
      'ProGuard keep rule must not duplicate across runs'
    );

    // 5. Generated Java sources exist in exact package directory with lifecycle cleanup
    const pkgDir = path.join(tmpDir, 'app/src/main/java', ...APP_PACKAGE.split('.'));
    const pluginJava = fs.readFileSync(path.join(pkgDir, 'AppUpdaterPlugin.java'), 'utf8');
    const mainActivityJava = fs.readFileSync(path.join(pkgDir, 'MainActivity.java'), 'utf8');

    assert.match(pluginJava, new RegExp(`^package ${APP_PACKAGE.replace(/\./g, '\\.')};`));
    assert.match(pluginJava, /@CapacitorPlugin\(name = "AppUpdater"\)/);
    assert.match(pluginJava, /protected void handleOnDestroy\(\)/);
    assert.match(pluginJava, /executor\.shutdownNow\(\)/);
    assert.match(pluginJava, /FileProvider\.getUriForFile/);
    assert.match(pluginJava, /MAX_APK_BYTES\s*=\s*150L/);
    assert.match(pluginJava, /MIN_FREE_SPACE_HEADROOM_BYTES\s*=\s*20L/);
    assert.match(pluginJava, /validApkZipHeader/);
    assert.match(pluginJava, /0x50[\s\S]*0x4B[\s\S]*0x03[\s\S]*0x04/);
    assert.match(pluginJava, /MessageDigest\.getInstance\("SHA-256"\)/);
    assert.match(pluginJava, /expectedSha256/);
    assert.match(pluginJava, /new StatFs\(/);
    assert.match(pluginJava, /public void cancelDownload\(PluginCall call\)/);
    assert.match(pluginJava, /isDisallowedContentType/);
    assert.match(pluginJava, /getPackageArchiveInfo/);
    assert.match(pluginJava, /context\.getPackageName\(\)\.equals\(archiveInfo\.packageName\)/);
    assert.match(pluginJava, /archiveVersionCode <= installedVersionCode/);
    assert.match(pluginJava, /stranger-things-update\.apk\.part/);

    assert.match(mainActivityJava, /registerPlugin\(AppUpdaterPlugin\.class\);/);
    assert.match(mainActivityJava, /EdgeToEdge\.enable\(this\);/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Fase 7: setup-android-updater.mjs play channel strips REQUEST_INSTALL_PACKAGES and self-updater plugin cleanly', () => {
  const templateTar = path.join(ROOT, 'node_modules/@capacitor/cli/assets/android-template.tar.gz');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'st4-android-play-'));
  try {
    execFileSync('tar', ['-xzf', templateTar, '-C', tmpDir]);

    const out = execFileSync('node', [path.join(ROOT, 'scripts/setup-android-updater.mjs')], {
      cwd: ROOT,
      env: {
        ...process.env,
        ANDROID_DIR: tmpDir,
        APP_VERSION: '1.3.0',
        ANDROID_VERSION_CODE: '1050',
        ANDROID_DISTRIBUTION_CHANNEL: 'play',
      },
      encoding: 'utf8',
    });
    assert.match(out, /\[play\]: v1\.3\.0 \(versionCode 1050\)/);

    const manifest = fs.readFileSync(
      path.join(tmpDir, 'app/src/main/AndroidManifest.xml'),
      'utf8'
    );
    assert.equal(manifest.includes('REQUEST_INSTALL_PACKAGES'), false);
    assert.match(manifest, /android\.permission\.INTERNET/);
    assert.match(manifest, /android\.permission\.ACCESS_NETWORK_STATE/);
    assert.match(manifest, /android:usesCleartextTraffic="false"/);
    assert.match(manifest, /android:allowBackup="false"/);

    const pkgDir = path.join(tmpDir, 'app/src/main/java', ...APP_PACKAGE.split('.'));
    assert.equal(fs.existsSync(path.join(pkgDir, 'AppUpdaterPlugin.java')), false);
    const mainActivityJava = fs.readFileSync(path.join(pkgDir, 'MainActivity.java'), 'utf8');
    assert.equal(mainActivityJava.includes('AppUpdaterPlugin'), false);
    assert.match(mainActivityJava, /EdgeToEdge\.enable\(this\);/);

    // Invalid channel must fail cleanly
    assert.throws(() => {
      execFileSync('node', [path.join(ROOT, 'scripts/setup-android-updater.mjs')], {
        cwd: ROOT,
        env: {
          ...process.env,
          ANDROID_DIR: tmpDir,
          ANDROID_DISTRIBUTION_CHANNEL: 'unknown-channel',
        },
        stdio: 'pipe',
      });
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('GitHub Actions workflows use valid expressions, secrets-only signing, APK+AAB+SHA256 outputs, and CI gates', () => {
  const buildApkYml = fs.readFileSync(path.join(ROOT, '.github/workflows/build-apk.yml'), 'utf8');
  const deployPagesYml = fs.readFileSync(
    path.join(ROOT, '.github/workflows/deploy-pages.yml'),
    'utf8'
  );

  for (const [name, content] of [
    ['build-apk.yml', buildApkYml],
    ['deploy-pages.yml', deployPagesYml],
  ]) {
    // GitHub Actions forbids secrets.* inside if: expressions
    const ifLines = content.split('\n').filter((line) => /^\s*if:\s/.test(line));
    for (const line of ifLines) {
      assert.equal(
        /secrets\./.test(line),
        false,
        `${name} must not reference secrets inside an if: expression (${line.trim()})`
      );
    }

    // Both workflows must run unit tests and type check before packaging
    assert.match(content, /\bnpm test\b/, `${name} must run npm test`);
    assert.match(content, /\bnpm run lint\b/, `${name} must run npm run lint`);
    assert.match(content, /node-version:\s*'24'/, `${name} must use Node 24 for Capacitor 9`);
  }

  // Android build workflow specifics (Fase 7 release verification & channel safety)
  assert.match(buildApkYml, /java-version:\s*'21'/);
  assert.match(buildApkYml, /distribution_channel:/);
  assert.match(buildApkYml, /require_signed_release:/);
  assert.match(buildApkYml, /assembleRelease/);
  assert.match(buildApkYml, /bundleRelease/);
  assert.match(buildApkYml, /assembleDebug/);
  assert.match(buildApkYml, /bundleDebug/);
  assert.match(buildApkYml, /SHA256SUMS\.txt/);
  assert.match(buildApkYml, /keytool -list/);
  assert.match(buildApkYml, /-storepass:env KEYSTORE_PASS/);
  assert.match(buildApkYml, /apksigner" verify --verbose --print-certs/);
  assert.match(buildApkYml, /jarsigner -verify -strict/);
  assert.match(buildApkYml, /aapt2" dump badging/);
  assert.match(buildApkYml, /r8-mapping-v/);
  assert.match(buildApkYml, /rm -rf "\$\{RUNNER_TEMP\}\/android-signing"/);
  assert.match(buildApkYml, /VERSION_CODE=\$\(\(1000 \+ GITHUB_RUN_NUMBER\)\)/);

  // Release Runbook must exist and document signing + update-in-place checks
  const runbook = fs.readFileSync(path.join(ROOT, 'docs/ANDROID_RELEASE_RUNBOOK.md'), 'utf8');
  assert.match(runbook, /ANDROID_KEYSTORE_BASE64/);
  assert.match(runbook, /apksigner verify/);
  assert.match(runbook, /REQUEST_INSTALL_PACKAGES/);

  // Never hardcode signing credentials in workflow
  assert.equal(/storepass\s+['"]?[A-Za-z0-9]{4,}/.test(buildApkYml), false);
  assert.equal(/androiddebugkey/i.test(buildApkYml), false);

  // GitHub Pages workflow specifics & least-privilege checkout credentials
  assert.match(deployPagesYml, /contents:\s*read/);
  assert.match(deployPagesYml, /persist-credentials:\s*false/);
  assert.match(buildApkYml, /persist-credentials:\s*false/);
  assert.match(deployPagesYml, /VITE_BASE_PATH:\s*'\.\/'/);
  assert.match(deployPagesYml, /dist\/\.nojekyll/);

  // Privacy policy document & no-referrer meta must be present
  const privacyDoc = fs.readFileSync(path.join(ROOT, 'PRIVACY.md'), 'utf8');
  assert.match(privacyDoc, /stranger_things_upside_down_save_v1/);
  assert.match(privacyDoc, /Apagar Todos os Dados Locais/);
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(indexHtml, /meta name="referrer" content="no-referrer"/);
});

test('package.json test script executes every *.test.ts file under src/game and Capacitor config matches package ID', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const testScript: string = pkg.scripts?.test || '';
  const gameTestFiles = fs
    .readdirSync(path.join(ROOT, 'src/game'))
    .filter((f) => f.endsWith('.test.ts'));

  assert.ok(gameTestFiles.length >= 6, 'Expected at least 6 game test suites');
  for (const file of gameTestFiles) {
    assert.ok(
      testScript.includes(`src/game/${file}`),
      `package.json scripts.test is missing src/game/${file}`
    );
  }

  const capConfig = fs.readFileSync(path.join(ROOT, 'capacitor.config.ts'), 'utf8');
  assert.match(capConfig, new RegExp(`appId:\\s*'${APP_PACKAGE.replace(/\./g, '\\.')}'`));
  assert.match(capConfig, /webDir:\s*'dist'/);
  assert.match(capConfig, /allowMixedContent:\s*false/);
  // Production Android shell must never point to localhost or a dev server URL
  assert.equal(/localhost|127\.0\.0\.1|\burl\s*:/.test(capConfig), false);

  // Confirm Capacitor 9 Android template SDK targets
  const templateTar = path.join(ROOT, 'node_modules/@capacitor/cli/assets/android-template.tar.gz');
  const variablesGradle = execFileSync('tar', ['-xzOf', templateTar, 'variables.gradle'], {
    encoding: 'utf8',
  });
  const minSdk = Number(variablesGradle.match(/minSdkVersion\s*=\s*(\d+)/)?.[1] || 0);
  const targetSdk = Number(variablesGradle.match(/targetSdkVersion\s*=\s*(\d+)/)?.[1] || 0);
  assert.ok(minSdk >= 24 && minSdk <= 28, `Unexpected minSdkVersion: ${minSdk}`);
  assert.ok(targetSdk >= 35, `Expected modern targetSdkVersion >= 35, got ${targetSdk}`);
});

