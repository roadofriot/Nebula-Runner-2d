# Security Specification (`security_spec.md`)

## Phase 0: Data Invariants

### Collection 1: `/leaderboardEntries/{entryId}`
1. Every document in `/leaderboardEntries/{entryId}` is keyed deterministically as `<levelId>_<uid>` so each user holds at most one personal best per level.
2. `uid` must strictly equal `request.auth.uid` on `create` and remain immutable on `update`, with `request.auth.token.email_verified == true`.
3. `displayName` must be a non-empty string (`1 <= size <= 40`) containing no PII (never store email).
4. `levelId` must be an integer between `1` and `3`, and remain immutable on `update`.
5. `bestTimeMs` must be an integer between `1000` and `3600000`, and on `update` must strictly improve (`incoming().bestTimeMs < existing().bestTimeMs`) or match time with a strictly higher `score`.
6. `score` must be an integer between `0` and `1000000`.
7. `updatedAt` must equal `request.time` (server timestamp).
8. No ghost/shadow fields allowed (`keys().hasAll(...) && keys().hasOnly(...)` on create; `affectedKeys().hasOnly(...)` on update).

### Collection 2: `/userProgress/{userId}`
1. Strictly private to the verified owner: `userId == request.auth.uid` and `request.auth.token.email_verified == true`. `allow list: if false;` prevents collection enumeration.
2. `uid` must strictly equal `request.auth.uid` on `create` and remain immutable on `update`.
3. `createdAt` must equal `request.time` on `create` and remain immutable on `update`; `updatedAt` must equal `request.time` on both `create` and `update`.
4. All numeric counters (`coinBalance`, `stats.*`, `loginStreak.*`, `bestTimes.*`, `levelBestScores.*`, `levelCompletedCounts.*`, `dailyProgress.*`) are strictly bounded integers.
5. All enum arrays (`unlockedSkinIds`, `unlockedLevelIds`, `perfectLevelIds`, `unlockedAchievementIds`, `earnedBadgeKeys`) are bounded in size and strictly restricted via `.hasOnly(...)` allowlists.
6. No PII (`email`, `phone`) and no ghost/shadow fields allowed (`keys().hasAll(...) && keys().hasOnly(...)` on create; `affectedKeys().hasOnly(...)` on update).

### Collection 3: `/dailyPerformers/{userId}`
1. Document ID `userId` must strictly equal `request.auth.uid` on writes, with `request.auth.token.email_verified == true`.
2. `displayName` must be a non-empty string (`1 <= size <= 40`) containing no PII.
3. `totalMissionsCompleted` must be an integer between `1` and `100000`, and on `update` must be monotonically non-decreasing (`incoming().totalMissionsCompleted >= existing().totalMissionsCompleted`).
4. `badgesEarnedCount` (`0..100`) and `currentStreak` (`0..36500`) must be bounded integers.
5. `updatedAt` must equal `request.time`.
6. No ghost/shadow fields allowed and `allow delete: if false`.

## Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated write to `/leaderboardEntries/1_fakeUid` or `/userProgress/fakeUid`.
2. Unverified email user (`email_verified: false`) attempting `create`, `update`, or reading `/userProgress/{uid}`.
3. Identity spoofing: `uid` in `/userProgress/{userId}` or `/leaderboardEntries/{entryId}` differs from `request.auth.uid`.
4. Cross-user access: User A trying to `get`, `create`, `update`, or `list` `/userProgress/{userB}`.
5. Oversized doc ID (`> 128` chars) or invalid characters (`../admin`).
6. Shadow/ghost field injection: adding `isAdmin: true`, `role: "owner"`, or `email: "leak@example.com"` to `/userProgress/{userId}` or `/leaderboardEntries/{entryId}`.
7. Oversized `displayName` (`> 40` chars) or empty `displayName` (`""`).
8. Negative or impossibly huge `coinBalance` (`-10` or `999999999`) or negative `bestTimeMs` (`-500`).
9. Invalid enum injection in `unlockedSkinIds` (`["god_mode_skin"]`) or invalid `dailyDateKey` (`"not-a-date"`).
10. Client-forged `createdAt` or `updatedAt` timestamp (`new Date(0)` instead of `request.time`), or mutating `createdAt` on `update`.
11. Slower time overwrite on `/leaderboardEntries/{entryId}` update (`incoming().bestTimeMs > existing().bestTimeMs`).
12. Mutating immutable `uid` on `/userProgress/{userId}` update, or deleting any document.
