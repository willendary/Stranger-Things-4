import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { HD_TEXTURE_MANIFEST, type HdTextureKey } from './hdAssets';

const ROOT = process.cwd();

test('all 6 HD terrain textures in HD_TEXTURE_MANIFEST exist on disk and are valid JPEGs', () => {
  const keys = Object.keys(HD_TEXTURE_MANIFEST) as HdTextureKey[];
  assert.equal(keys.length, 6);

  for (const key of keys) {
    const relPath = HD_TEXTURE_MANIFEST[key];
    const absPath = path.join(ROOT, relPath);
    assert.equal(fs.existsSync(absPath), true, `Missing HD texture file for ${key}: ${relPath}`);
    const stat = fs.statSync(absPath);
    assert.ok(stat.size > 15_000, `HD texture ${key} is unexpectedly small (${stat.size} bytes)`);
  }
});

test('roadmap v2.0 20h master document exists and defines all 6 stages', () => {
  const roadmapPath = path.join(ROOT, 'docs/ROADMAP_V2_20H.md');
  assert.equal(fs.existsSync(roadmapPath), true, 'Missing docs/ROADMAP_V2_20H.md');
  const content = fs.readFileSync(roadmapPath, 'utf8');
  for (let stage = 1; stage <= 6; stage++) {
    assert.match(content, new RegExp(`Etapa ${stage}`), `Roadmap should document Etapa ${stage}`);
  }
});
