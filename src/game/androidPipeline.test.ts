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

    // 2. FileProvider exposes cache-path so APK in cacheDir/updates can be installed
    const filePathsXml = fs.readFileSync(
      path.join(tmpDir, 'app/src/main/res/xml/file_paths.xml'),
      'utf8'
    );
    assert.match(filePathsXml, /<cache-path[^>]+path="\."/);

    // 3. app/build.gradle has updated version, env-only signingConfigs, and zero duplicates
    const gradle = fs.readFileSync(path.join(tmpDir, 'app/build.gradle'), 'utf8');
    assert.match(gradle, /versionCode 1043/);
    assert.match(gradle, /versionName "1\.2\.43"/);
    assert.equal(gradle.split('signingConfigs {').length - 1, 1);
    assert.match(gradle, /System\.getenv\("ANDROID_KEYSTORE_PATH"\)/);
    assert.match(gradle, /System\.getenv\("ANDROID_KEYSTORE_PASSWORD"\)/);
    assert.match(gradle, /System\.getenv\("ANDROID_KEY_ALIAS"\)/);
    assert.match(gradle, /System\.getenv\("ANDROID_KEY_PASSWORD"\)/);

    // 4. ProGuard keeps AppUpdaterPlugin once
    const proguard = fs.readFileSync(path.join(tmpDir, 'app/proguard-rules.pro'), 'utf8');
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

    assert.match(mainActivityJava, /registerPlugin\(AppUpdaterPlugin\.class\);/);
    assert.match(mainActivityJava, /EdgeToEdge\.enable\(this\);/);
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

  // Android build workflow specifics
  assert.match(buildApkYml, /java-version:\s*'21'/);
  assert.match(buildApkYml, /assembleRelease/);
  assert.match(buildApkYml, /bundleRelease/);
  assert.match(buildApkYml, /assembleDebug/);
  assert.match(buildApkYml, /bundleDebug/);
  assert.match(buildApkYml, /SHA256SUMS\.txt/);
  assert.match(buildApkYml, /keytool -list/);
  assert.match(buildApkYml, /-storepass:env KEYSTORE_PASS/);
  assert.match(buildApkYml, /VERSION_CODE=\$\(\(1000 \+ GITHUB_RUN_NUMBER\)\)/);

  // Never hardcode signing credentials in workflow
  assert.equal(/storepass\s+['"]?[A-Za-z0-9]{4,}/.test(buildApkYml), false);
  assert.equal(/androiddebugkey/i.test(buildApkYml), false);

  // GitHub Pages workflow specifics
  assert.match(deployPagesYml, /VITE_BASE_PATH:\s*'\.\/'/);
  assert.match(deployPagesYml, /dist\/\.nojekyll/);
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
});
