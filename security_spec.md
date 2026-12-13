# Security Specification — Global Player Identification & Ranking

## 1. Data Invariants
1. **Global Uniqueness via Atomic Lock (`/usernames/{usernameKey}`)**:
   - Every player ranking document `/rankings/{uid}` MUST correspond 1-to-1 with an atomic username reservation document `/usernames/{nameKey}` whose `uid == request.auth.uid`.
   - `/usernames/{usernameKey}` documents are immutable (`allow update: if false`) and cannot be created or deleted without atomically creating/updating/deleting the owner's `/rankings/{uid}` document in the same `writeBatch` (`existsAfter` / `getAfter`).
2. **Zero PII in Public Collections**:
   - Neither `/usernames` nor `/rankings` stores emails, phone numbers, real names, or account metadata. Strict `keys().hasAll(...) && keys().hasOnly(...)` blocks any extra field injection.
3. **Verified Identity & Strict Ownership**:
   - All writes require `request.auth != null && request.auth.token.email_verified == true`.
   - Users can only create, update, or delete their own `/rankings/{request.auth.uid}` and `/usernames/{usernameKey}` owned by `request.auth.uid`.
4. **Temporal & Schema Integrity**:
   - `createdAt` must equal `request.time` on creation and is immutable on update.
   - `updatedAt` must equal `request.time` on both creation and update.
   - All string fields enforce explicit `.size()` bounds and regex patterns synchronized verbatim with `firebase-blueprint.json`.
   - All numeric stats enforce strict min/max ranges (`bestScore: 0..9999999`, `highestChapter: 1..7`, `highestLevel: 1..30`, `mostMapsDiscovered: 1..20`, `survivalBestWave: 0..999`, `ngPlusCycle: 0..10`).
5. **Action-Based Updates & Explicit List Guard**:
   - Updates to `/rankings/{playerId}` begin with `isValidRankingDoc(incoming())` and split into named actions (`syncStats` vs `renamePlayer`) using `affectedKeys().hasOnly(...)`.
   - `allow list` on `/usernames` is strictly denied (`if false`).
   - `allow list` on `/rankings` explicitly checks `existing().isPublic == true`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Create**: User A tries to create `/rankings/{userB_uid}` with `uid: userB_uid`.
2. **Username Hijack**: User B tries to overwrite or delete `/usernames/madmax` owned by User A.
3. **Orphaned Username Lock**: User A creates `/usernames/madmax` without atomically creating `/rankings/{userA_uid}` with `nameKey: "madmax"`.
4. **Orphaned Ranking Without Username**: User A creates `/rankings/{userA_uid}` with `nameKey: "ghost"` without atomically creating `/usernames/ghost`.
5. **Shadow / Ghost Field Injection**: User A adds `isAdmin: true` or `email: "leak@example.com"` to `/rankings/{userA_uid}`.
6. **Value Poisoning on Score**: User A updates `bestScore` to `"999999999"` (string) or `-50` or `999999999` (out of range).
7. **Immutable Field Tampering**: User A tries to modify `uid` or `createdAt` during an update to `/rankings/{userA_uid}`.
8. **Fake Timestamp Injection**: User A submits a client-forged `updatedAt` timestamp instead of `serverTimestamp()` (`request.time`).
9. **ID Poisoning / Oversized Path Key**: User A tries to create `/usernames/{200_char_string}` or `/usernames/bad$chars!`.
10. **Unverified Email Write**: A token with `email_verified: false` attempts to create a username or ranking entry.
11. **Rename Without Releasing Old Lock**: User A updates `/rankings/{userA_uid}` `nameKey` from `"old_name"` to `"new_name"` without atomically deleting `/usernames/old_name` and creating `/usernames/new_name`.
12. **Username Scraping (`list`)**: Any client attempts `getDocs(collection(db, 'usernames'))`.
