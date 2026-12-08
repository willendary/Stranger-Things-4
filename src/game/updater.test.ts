import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkForAppUpdate,
  compareSemver,
  evaluateUpdateStatus,
  isTrustedUpdateUrl,
  parseGitHubReleasePayload,
  sanitizeAppVersion,
} from './updater';

test('sanitizeAppVersion accepts valid semver and rejects arbitrary non-version strings', () => {
  assert.equal(sanitizeAppVersion('1.2.3'), '1.2.3');
  assert.equal(sanitizeAppVersion('v2.4.10+42'), '2.4.10+42');
  assert.equal(sanitizeAppVersion('invalid_secret_or_handle'), '1.0.0');
  assert.equal(sanitizeAppVersion(''), '1.0.0');
});

test('compareSemver orders major, minor, patch, and v-prefixed tags accurately', () => {
  assert.equal(compareSemver('1.0.1', '1.0.0'), 1);
  assert.equal(compareSemver('v1.2.10', '1.2.2'), 1);
  assert.equal(compareSemver('1.0.0', 'v1.0.0'), 0);
  assert.equal(compareSemver('1.0.0', '2.0.0'), -1);
  assert.equal(compareSemver('1.0.5+42', '1.0.4'), 1);
});

test('isTrustedUpdateUrl allows only HTTPS GitHub release domains', () => {
  assert.equal(
    isTrustedUpdateUrl(
      'https://github.com/user/repo/releases/download/v1.0.2/stranger-things.apk'
    ),
    true
  );
  assert.equal(
    isTrustedUpdateUrl(
      'https://objects.githubusercontent.com/github-production-release-asset/app.apk'
    ),
    true
  );
  assert.equal(isTrustedUpdateUrl('http://github.com/user/repo/app.apk'), false);
  assert.equal(isTrustedUpdateUrl('https://evil.example.com/app.apk'), false);
  assert.equal(isTrustedUpdateUrl('javascript:alert(1)'), false);
});

test('parseGitHubReleasePayload extracts valid APK release asset and ignores non-APK files', () => {
  const parsed = parseGitHubReleasePayload({
    tag_name: 'v1.0.4',
    body: 'Correção de chefes e otimização mobile.',
    html_url: 'https://github.com/hawkins/game/releases/tag/v1.0.4',
    published_at: '2026-12-07T18:00:00Z',
    assets: [
      {
        name: 'checksums.txt',
        size: 120,
        browser_download_url:
          'https://github.com/hawkins/game/releases/download/v1.0.4/checksums.txt',
      },
      {
        name: 'stranger-things-upside-down-v1.0.4.apk',
        size: 15_728_640,
        browser_download_url:
          'https://github.com/hawkins/game/releases/download/v1.0.4/stranger-things-upside-down-v1.0.4.apk',
      },
    ],
  });

  assert.ok(parsed);
  assert.equal(parsed.version, '1.0.4');
  assert.equal(parsed.apkFileName, 'stranger-things-upside-down-v1.0.4.apk');
  assert.equal(parsed.apkSizeBytes, 15_728_640);

  // Prefer signed release APK over debug APK when both exist alongside AAB and checksums
  const multiAsset = parseGitHubReleasePayload({
    tag_name: 'v1.1.0',
    assets: [
      {
        name: 'SHA256SUMS.txt',
        size: 256,
        browser_download_url:
          'https://github.com/hawkins/game/releases/download/v1.1.0/SHA256SUMS.txt',
      },
      {
        name: 'stranger-things-upside-down-v1.1.0.aab',
        size: 14_000_000,
        browser_download_url:
          'https://github.com/hawkins/game/releases/download/v1.1.0/stranger-things-upside-down-v1.1.0.aab',
      },
      {
        name: 'stranger-things-upside-down-v1.1.0-debug.apk',
        size: 16_000_000,
        browser_download_url:
          'https://github.com/hawkins/game/releases/download/v1.1.0/stranger-things-upside-down-v1.1.0-debug.apk',
      },
      {
        name: 'stranger-things-upside-down-v1.1.0.apk',
        size: 13_500_000,
        browser_download_url:
          'https://github.com/hawkins/game/releases/download/v1.1.0/stranger-things-upside-down-v1.1.0.apk',
      },
    ],
  });
  assert.ok(multiAsset);
  assert.equal(multiAsset.apkFileName, 'stranger-things-upside-down-v1.1.0.apk');

  // Reject release with untrusted download host
  const untrusted = parseGitHubReleasePayload({
    tag_name: 'v2.0.0',
    assets: [
      {
        name: 'game.apk',
        size: 1000,
        browser_download_url: 'https://untrusted.host/game.apk',
      },
    ],
  });
  assert.equal(untrusted, null);
});

test('evaluateUpdateStatus and checkForAppUpdate detect newer versions and handle unconfigured repos', async () => {
  const unconfigured = evaluateUpdateStatus('1.0.0', null, false);
  assert.equal(unconfigured.status, 'unconfigured');

  const fakeFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        tag_name: 'v1.0.3',
        body: 'Nova versão gerada pelo GitHub Actions.',
        html_url: 'https://github.com/hawkins/upside-down/releases/tag/v1.0.3',
        published_at: '2026-12-07T19:00:00Z',
        assets: [
          {
            name: 'stranger-things-v1.0.3.apk',
            size: 12_000_000,
            browser_download_url:
              'https://github.com/hawkins/upside-down/releases/download/v1.0.3/stranger-things-v1.0.3.apk',
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  const available = await checkForAppUpdate({
    repoOverride: 'hawkins/upside-down',
    currentVersionOverride: '1.0.1',
    fetchImpl: fakeFetch,
  });
  assert.equal(available.status, 'available');
  assert.equal(available.latest?.version, '1.0.3');

  const upToDate = await checkForAppUpdate({
    repoOverride: 'hawkins/upside-down',
    currentVersionOverride: '1.0.3',
    fetchImpl: fakeFetch,
  });
  assert.equal(upToDate.status, 'up-to-date');
});
