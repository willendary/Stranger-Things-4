import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf8'));

test('Firestore Rules: default-deny catch-all, rules_version 2, and full blueprint collection coverage', () => {
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match\s*\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;/);

  for (const collectionPath of Object.keys(blueprint.firestore)) {
    const normalized = collectionPath.replace(/^\//, '');
    assert.ok(
      rules.includes(`match /${normalized}`),
      `Missing match block in firestore.rules for blueprint path ${collectionPath}`
    );
  }
});

test('Firestore Rules: enforces Eight Pillars (verified email, atomicity, zero PII, action-based updates, no list scraping)', () => {
  // Pillar 1 & 7: Atomic batch invariants between /usernames and /rankings
  assert.match(rules, /existsAfter\(\/databases\/\$\(database\)\/documents\/rankings\/\$\(request\.auth\.uid\)\)/);
  assert.match(rules, /existsAfter\(\/databases\/\$\(database\)\/documents\/usernames\/\$\(incoming\(\)\.nameKey\)\)/);

  // Pillar 2 & 3: Validation helpers + Path variable hardening
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /function isValidUsernameDoc\(data\)/);
  assert.match(rules, /function isValidRankingDoc\(data\)/);
  assert.match(rules, /data\.keys\(\)\.hasAll\(/);
  assert.match(rules, /data\.keys\(\)\.hasOnly\(/);

  // Pillar 4 & 12 & 13: Immutable createdAt/uid, server timestamps, action-based affectedKeys
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rules, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rules, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);

  // Pillar 6 & 8: No PII fields in blueprint/rules, no listing of /usernames, explicit isPublic guard on /rankings list
  assert.match(rules, /match \/usernames\/\{usernameKey\}[\s\S]*allow list: if false;/);
  assert.match(rules, /match \/rankings\/\{playerId\}[\s\S]*allow list: if existing\(\)\.isPublic == true;/);
  assert.equal(/email/.test(Object.keys(blueprint.entities.GlobalRankingEntry.properties).join(',')), false);
});
