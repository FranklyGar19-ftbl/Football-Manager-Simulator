# Security Specification — Fran_Ftbl Cloud Persistence

## 1. Data Invariants
1. **Owner-Isolated User Profiles (`/users/{userId}`)**: User PII (`email`, `displayName`, `photoURL`) can only be read, created, updated, or deleted by the verified authenticated owner (`request.auth.uid == userId` and `request.auth.token.email_verified == true`). Listing `/users` is forbidden.
2. **Relational Ownership for Saves (`/users/{userId}/saves/{saveId}`)**: A save cannot exist without a verified parent profile at `/users/{userId}` (`existsAfter`). `ownerId` must equal `request.auth.uid` on creation and remain immutable on update.
3. **Relational Atomicity for Save Chunks (`/users/{userId}/saves/{saveId}/chunks/{chunkId}`)**: Every chunk (`clubs`, `players`, `fixtures`) must reference an existing or atomically batched parent save (`existsAfter`), enforce `ownerId == request.auth.uid`, and restrict `items.size() <= 450`.
4. **Strict Key & Timestamp Enforcement**: Every write checks `keys().hasAll(...)` / `keys().hasOnly(...)` or `affectedKeys().hasOnly(...)` and requires `updatedAt == request.time`.
5. **ID Poisoning Guard**: All document path IDs (`userId`, `saveId`, `chunkId`) must match `^[a-zA-Z0-9_-]+$` and be `<= 128` chars.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read/write** to `/users/userA` -> `PERMISSION_DENIED`.
2. **Unverified email write** (`email_verified: false`) to `/users/userA` -> `PERMISSION_DENIED`.
3. **Cross-user PII read** (`userB` reading `/users/userA`) -> `PERMISSION_DENIED`.
4. **Collection scrape** (`list` on `/users`) -> `PERMISSION_DENIED`.
5. **Identity spoofing on create** (`userB` creating `/users/userA/saves/main` with `ownerId: "userA"`) -> `PERMISSION_DENIED`.
6. **Shadow field injection on profile** (`{ uid, displayName, email, updatedAt, isAdmin: true }`) -> `PERMISSION_DENIED`.
7. **Shadow field injection on save update** (`affectedKeys` including `extraField`) -> `PERMISSION_DENIED`.
8. **Immutable `ownerId` mutation on save update** (`ownerId` changed from `userA` to `userB`) -> `PERMISSION_DENIED`.
9. **Client-forged timestamp** (`updatedAt` set to a client Date instead of `request.time`) -> `PERMISSION_DENIED`.
10. **Oversized ID poisoning** (`saveId` of 200+ characters or invalid characters like `../bad`) -> `PERMISSION_DENIED`.
11. **Orphaned chunk write** (writing `/users/userA/saves/nonexistent/chunks/players_0` without parent save) -> `PERMISSION_DENIED`.
12. **Unbounded chunk array DoW** (`items` array with 500 elements or invalid `kind: "arbitrary"`) -> `PERMISSION_DENIED`.
