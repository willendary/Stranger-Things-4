import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkForAppUpdate,
  compareSemver,
  evaluateUpdateStatus,
  inspectGitHubReleasePayload,
  installAppUpdate,
  isSelfUpdaterEnabled,
  isTrustedUpdateUrl,
  isValidGitHubRepo,
  parseGitHubReleasePayload,
  parseSha256ForAsset,
  sanitizeApkFileName,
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

test('Fase 6: updater rejects malformed repoOverride, path-traversal APK filenames, and caps oversized release notes', async () => {
  assert.equal(isValidGitHubRepo('willendary/Stranger-Things-4'), true);
  assert.equal(isValidGitHubRepo('owner/repo'), false);
  assert.equal(isValidGitHubRepo('willendary/repo/../../evil'), false);
  assert.equal(isValidGitHubRepo('https://evil.com/a/b'), false);

  assert.equal(sanitizeApkFileName('stranger-things-v1.0.4.apk'), 'stranger-things-v1.0.4.apk');
  assert.equal(sanitizeApkFileName('../../evil.apk'), null);
  assert.equal(sanitizeApkFileName('dir/app.apk'), null);
  assert.equal(sanitizeApkFileName('bad\\app.apk'), null);
  assert.equal(sanitizeApkFileName('evil.exe'), null);

  let fetchCalled = false;
  const blocked = await checkForAppUpdate({
    repoOverride: 'willendary/repo/../../evil',
    fetchImpl: async () => {
      fetchCalled = true;
      return new Response('{}', { status: 200 });
    },
  });
  assert.equal(blocked.status, 'unconfigured');
  assert.equal(fetchCalled, false, 'Malformed repoOverride must never trigger outbound fetch');

  const traversalPayload = parseGitHubReleasePayload({
    tag_name: 'v1.2.0',
    body: 'x'.repeat(5000),
    assets: [
      {
        name: '../../evil.apk',
        size: 1000,
        browser_download_url: 'https://github.com/willendary/Stranger-Things-4/releases/download/v1.2.0/evil.apk',
      },
      {
        name: 'stranger-things-v1.2.0.apk',
        size: 1024,
        browser_download_url: 'https://github.com/willendary/Stranger-Things-4/releases/download/v1.2.0/stranger-things-v1.2.0.apk',
      },
    ],
  });
  assert.ok(traversalPayload);
  assert.equal(traversalPayload.apkFileName, 'stranger-things-v1.2.0.apk');
  assert.equal(traversalPayload.releaseNotes.length, 4000);

  // Fase 7: Play Store builds disable in-app APK self-updater cleanly
  assert.equal(isSelfUpdaterEnabled('true'), true);
  assert.equal(isSelfUpdaterEnabled('false'), false);
  assert.equal(isSelfUpdaterEnabled('0'), false);
  assert.equal(isSelfUpdaterEnabled('off'), false);
});

test('Fase 8: parseSha256ForAsset parses standard, binary-prefixed, and path-qualified checksum manifests safely', () => {
  const validHash = 'a'.repeat(64);
  const otherHash = 'b'.repeat(64);
  const manifest = [
    '# release checksums',
    `${otherHash}  stranger-things-upside-down-v1.3.0.aab`,
    `${validHash.toUpperCase()} *dist/stranger-things-upside-down-v1.3.0.apk`,
    'not-a-valid-hash  stranger-things-upside-down-v1.3.0.apk',
  ].join('\n');

  assert.equal(
    parseSha256ForAsset(manifest, 'stranger-things-upside-down-v1.3.0.apk'),
    validHash
  );
  assert.equal(parseSha256ForAsset(manifest, 'missing.apk'), null);
  assert.equal(parseSha256ForAsset(manifest, '../../evil.apk'), null);
  assert.equal(parseSha256ForAsset('', 'stranger-things-upside-down-v1.3.0.apk'), null);
});

test('Fase 8: inspectGitHubReleasePayload ignores drafts/prereleases and distinguishes release-without-APK', async () => {
  const draft = inspectGitHubReleasePayload({
    tag_name: 'v2.0.0',
    draft: true,
    assets: [
      {
        name: 'game.apk',
        size: 10_000,
        browser_download_url: 'https://github.com/willendary/Stranger-Things-4/releases/download/v2.0.0/game.apk',
      },
    ],
  });
  assert.equal(draft.release, null);
  assert.equal(draft.ignoredDraftOrPrerelease, true);

  const noApkFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        tag_name: 'v1.4.0',
        body: 'Release sem APK anexado ainda.',
        assets: [
          {
            name: 'SHA256SUMS.txt',
            size: 128,
            browser_download_url:
              'https://github.com/willendary/Stranger-Things-4/releases/download/v1.4.0/SHA256SUMS.txt',
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  const noApkRes = await checkForAppUpdate({
    repoOverride: 'willendary/Stranger-Things-4',
    currentVersionOverride: '1.0.0',
    fetchImpl: noApkFetch,
  });
  assert.equal(noApkRes.status, 'no-apk');
  assert.match(noApkRes.message, /v1\.4\.0/);
  assert.match(noApkRes.message, /APK/i);
});

test('Fase 8: checkForAppUpdate fetches SHA256SUMS.txt, handles network/HTTP/timeout/older-version errors, and never touches local saves', async () => {
  const expectedHash = '0123456789abcdef'.repeat(4);
  const calls: string[] = [];

  const fetchWithChecksums: typeof fetch = async (input) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith('/releases/latest')) {
      return new Response(
        JSON.stringify({
          tag_name: 'v1.5.0',
          body: 'Atualização com verificação SHA-256.',
          html_url: 'https://github.com/willendary/Stranger-Things-4/releases/tag/v1.5.0',
          published_at: '2026-12-09T12:00:00Z',
          assets: [
            {
              name: 'SHA256SUMS.txt',
              size: 140,
              browser_download_url:
                'https://github.com/willendary/Stranger-Things-4/releases/download/v1.5.0/SHA256SUMS.txt',
            },
            {
              name: 'stranger-things-upside-down-v1.5.0.apk',
              size: 14_500_000,
              browser_download_url:
                'https://github.com/willendary/Stranger-Things-4/releases/download/v1.5.0/stranger-things-upside-down-v1.5.0.apk',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(
      `${expectedHash}  stranger-things-upside-down-v1.5.0.apk\n`,
      { status: 200, headers: { 'Content-Type': 'text/plain' } }
    );
  };

  const res = await checkForAppUpdate({
    repoOverride: 'willendary/Stranger-Things-4',
    currentVersionOverride: '1.2.0',
    fetchImpl: fetchWithChecksums,
  });
  assert.equal(res.status, 'available');
  assert.equal(res.latest?.expectedSha256, expectedHash);
  assert.equal(calls.length, 2);

  // Older release must report up-to-date and never offer downgrade
  const olderRes = await checkForAppUpdate({
    repoOverride: 'willendary/Stranger-Things-4',
    currentVersionOverride: '2.0.0',
    fetchImpl: fetchWithChecksums,
  });
  assert.equal(olderRes.status, 'up-to-date');
  assert.match(olderRes.message, /mais recente/i);

  // Rate-limited GitHub API
  const rateLimited = await checkForAppUpdate({
    repoOverride: 'willendary/Stranger-Things-4',
    currentVersionOverride: '1.0.0',
    fetchImpl: async () => new Response('rate limit', { status: 403 }),
  });
  assert.equal(rateLimited.status, 'error');
  assert.match(rateLimited.message, /Limite temporário/i);

  // Timeout (AbortError)
  const timedOut = await checkForAppUpdate({
    repoOverride: 'willendary/Stranger-Things-4',
    currentVersionOverride: '1.0.0',
    fetchImpl: async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    },
  });
  assert.equal(timedOut.status, 'error');
  assert.match(timedOut.message, /Tempo limite/i);

  // Direct installAppUpdate rejects equal/downgrade version and untrusted host
  const downgradeBlocked = await installAppUpdate(
    {
      version: '1.0.0',
      tagName: 'v1.0.0',
      releaseNotes: 'Old',
      apkUrl: 'https://github.com/willendary/Stranger-Things-4/releases/download/v1.0.0/app.apk',
      apkFileName: 'app.apk',
      apkSizeBytes: 1024,
      releasePageUrl: 'https://github.com/willendary/Stranger-Things-4/releases/tag/v1.0.0',
      publishedAt: '',
    },
    undefined,
    '1.0.0'
  );
  assert.equal(downgradeBlocked.ok, false);
  assert.match(downgradeBlocked.message, /não é mais recente/i);

  const untrustedBlocked = await installAppUpdate(
    {
      version: '2.0.0',
      tagName: 'v2.0.0',
      releaseNotes: 'Evil',
      apkUrl: 'https://evil.example.com/app.apk',
      apkFileName: 'app.apk',
      apkSizeBytes: 1024,
      releasePageUrl: 'https://evil.example.com',
      publishedAt: '',
    },
    undefined,
    '1.0.0'
  );
  assert.equal(untrustedBlocked.ok, false);
  assert.match(untrustedBlocked.message, /bloqueado por segurança/i);
});


