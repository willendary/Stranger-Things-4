import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const ALLOWED_PUBLIC_VITE_VARS = new Set([
  'VITE_BASE_PATH',
  'VITE_GITHUB_REPO',
  'VITE_APP_VERSION',
  'VITE_ENABLE_SELF_UPDATER',
]);

function walkFiles(dir: string, exts: string[]): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      results.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

test('Fase 9: only explicitly allowlisted public VITE_* variables are used and zero secrets leak into client env vars', () => {
  const filesToScan = [
    ...walkFiles(path.join(ROOT, 'src'), ['.ts', '.tsx']),
    path.join(ROOT, 'index.html'),
    path.join(ROOT, 'vite.config.ts'),
    path.join(ROOT, '.env.example'),
    path.join(ROOT, '.github/workflows/deploy-pages.yml'),
    path.join(ROOT, '.github/workflows/build-apk.yml'),
  ];

  const foundViteVars = new Set<string>();
  const viteVarRegex = /\b(VITE_[A-Z0-9_]+)\b/g;

  for (const file of filesToScan) {
    const content = fs.readFileSync(file, 'utf8');
    let match: RegExpExecArray | null;
    while ((match = viteVarRegex.exec(content)) !== null) {
      foundViteVars.add(match[1]);
    }
  }

  for (const varName of foundViteVars) {
    assert.ok(
      ALLOWED_PUBLIC_VITE_VARS.has(varName),
      `Unexpected VITE_* variable "${varName}" detected; audit that no secret is exposed client-side`
    );
    assert.equal(
      /(SECRET|TOKEN|KEY|PASSWORD|KEYSTORE|CREDENTIAL|PRIVATE)/i.test(varName),
      false,
      `Forbidden secret-like VITE_* variable "${varName}"`
    );
  }

  const envExample = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  assert.match(envExample, /NEVER place API keys/i);
  assert.equal(/GEMINI_API_KEY/.test(envExample), false);
});

test('Fase 9: public landing page (sobre.html), 404.html, favicon, README, and real PNG screenshots meet public web release requirements', () => {
  const sobreHtml = fs.readFileSync(path.join(ROOT, 'public/sobre.html'), 'utf8');
  const fallback404 = fs.readFileSync(path.join(ROOT, 'public/404.html'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const expectedVersion = `v${pkg.version}`;

  // Relative favicon & base-safe asset links
  assert.ok(fs.existsSync(path.join(ROOT, 'public/favicon.svg')));
  assert.match(indexHtml, /href="\.\/favicon\.svg"/);
  assert.match(sobreHtml, /href="\.\/favicon\.svg"/);
  assert.match(sobreHtml, /href="\.\/"/);
  assert.match(fallback404, /href="\.\/"/);
  assert.match(fallback404, /href="\.\/sobre\.html"/);

  // Honest non-official disclaimer (must never imply official affiliation)
  for (const [name, content] of [
    ['public/sobre.html', sobreHtml],
    ['README.md', readme],
    ['index.html', indexHtml],
  ]) {
    assert.match(
      content,
      /não oficial|sem(?: qualquer)? vínculo oficial/i,
      `${name} must explicitly state non-official fan project status`
    );
  }

  // Required sections on public page: version, real screenshots, requirements, release notes, privacy, support, credits
  assert.ok(sobreHtml.includes(expectedVersion), `public/sobre.html must display ${expectedVersion}`);
  assert.match(sobreHtml, /Screenshots Reais/i);
  assert.match(sobreHtml, /Requisitos e Compatibilidade/i);
  assert.match(sobreHtml, /Notas da Versão/i);
  assert.match(sobreHtml, /Privacidade/i);
  assert.match(sobreHtml, /PRIVACY\.md/);
  assert.match(sobreHtml, /Suporte/i);
  assert.match(sobreHtml, /github\.com\/willendary\/Stranger-Things-4\/issues/);
  assert.match(sobreHtml, /Créditos/i);
  assert.equal(/\{\s*' '\s*\}/.test(sobreHtml), false, 'public/sobre.html must not contain JSX syntax');

  // Verify genuine PNG screenshots exist on disk with valid PNG header bytes (89 50 4E 47)
  const requiredShots = [
    'title-screen.png',
    'hawkins-gameplay.png',
    'pause-accessibility.png',
  ];
  for (const shot of requiredShots) {
    const shotPath = path.join(ROOT, 'public/screenshots', shot);
    assert.ok(fs.existsSync(shotPath), `Missing real screenshot: public/screenshots/${shot}`);
    const bytes = fs.readFileSync(shotPath);
    assert.ok(bytes.length > 10_000, `Screenshot ${shot} unexpectedly tiny (${bytes.length} bytes)`);
    assert.equal(bytes[0], 0x89);
    assert.equal(bytes[1], 0x50);
    assert.equal(bytes[2], 0x4e);
    assert.equal(bytes[3], 0x47);
    assert.ok(
      sobreHtml.includes(`./screenshots/${shot}`),
      `public/sobre.html must reference ./screenshots/${shot}`
    );
    assert.ok(
      readme.includes(`public/screenshots/${shot}`),
      `README.md must reference public/screenshots/${shot}`
    );
  }
});

test('Fase 12: release documentation, changelog, support templates, QA report, and GO/NO-GO report exist and match package.json version', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const version = String(pkg.version);

  const requiredDocs = [
    'CHANGELOG.md',
    'PRIVACY.md',
    'README.md',
    'docs/ANDROID_RELEASE_RUNBOOK.md',
    'docs/FASE10_LOJAS_DECISAO.md',
    'docs/QA_FINAL_REPORT.md',
    'docs/RELEASE_AND_OPERATIONS_RUNBOOK.md',
    'docs/GO_NO_GO_REPORT.md',
    '.github/ISSUE_TEMPLATE/bug_report.md',
    '.github/ISSUE_TEMPLATE/config.yml',
  ];

  for (const relPath of requiredDocs) {
    assert.ok(fs.existsSync(path.join(ROOT, relPath)), `Missing required release artifact: ${relPath}`);
  }

  const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  const qaReport = fs.readFileSync(path.join(ROOT, 'docs/QA_FINAL_REPORT.md'), 'utf8');
  const goNoGo = fs.readFileSync(path.join(ROOT, 'docs/GO_NO_GO_REPORT.md'), 'utf8');
  const opsRunbook = fs.readFileSync(path.join(ROOT, 'docs/RELEASE_AND_OPERATIONS_RUNBOOK.md'), 'utf8');

  assert.ok(changelog.includes(`[${version}]`), `CHANGELOG.md must include [${version}]`);
  assert.ok(qaReport.includes(`v${version}`), `docs/QA_FINAL_REPORT.md must reference v${version}`);
  assert.ok(goNoGo.includes(`v${version}`), `docs/GO_NO_GO_REPORT.md must reference v${version}`);
  assert.match(goNoGo, /NO-GO DEFINITIVO/i);
  assert.match(opsRunbook, /Hotfix/i);
  assert.match(opsRunbook, /Rollback/i);
});

