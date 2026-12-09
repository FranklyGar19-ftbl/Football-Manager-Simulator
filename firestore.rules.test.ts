/**
 * Verification specification for Dirty Dozen adversarial payloads against firestore.rules.
 * Executed logically against the hardened ruleset for Fran_Ftbl.
 */

export const DIRTY_DOZEN_TESTS = [
  {
    name: '1. Unauthenticated read on /users/{uid}',
    auth: null,
    operation: 'get',
    path: '/users/userA',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified email write on /users/{uid}',
    auth: { uid: 'userA', email_verified: false },
    operation: 'create',
    path: '/users/userA',
    payload: { uid: 'userA', displayName: 'Coach', email: 'a@b.com', updatedAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Cross-user PII read on /users/userA by userB',
    auth: { uid: 'userB', email_verified: true },
    operation: 'get',
    path: '/users/userA',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Collection list scrape on /users',
    auth: { uid: 'userA', email_verified: true },
    operation: 'list',
    path: '/users',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Identity spoofing on save creation',
    auth: { uid: 'userB', email_verified: true },
    operation: 'create',
    path: '/users/userA/saves/main',
    payload: { ownerId: 'userA', managerName: 'Fake' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Shadow field injection on profile create',
    auth: { uid: 'userA', email_verified: true },
    operation: 'create',
    path: '/users/userA',
    payload: { uid: 'userA', displayName: 'Coach', email: 'a@b.com', isAdmin: true, updatedAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Shadow field injection on save update',
    auth: { uid: 'userA', email_verified: true },
    operation: 'update',
    path: '/users/userA/saves/main',
    payload: { ghostKey: 'evil', updatedAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Immutable ownerId mutation on save update',
    auth: { uid: 'userA', email_verified: true },
    operation: 'update',
    path: '/users/userA/saves/main',
    payload: { ownerId: 'userB', updatedAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Client-forged updatedAt timestamp',
    auth: { uid: 'userA', email_verified: true },
    operation: 'create',
    path: '/users/userA',
    payload: { uid: 'userA', displayName: 'Coach', email: 'a@b.com', updatedAt: '2026-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. ID poisoning with invalid characters / >128 length',
    auth: { uid: 'userA', email_verified: true },
    operation: 'create',
    path: `/users/userA/saves/${'x'.repeat(130)}`,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Orphaned save chunk write without parent save',
    auth: { uid: 'userA', email_verified: true },
    operation: 'create',
    path: '/users/userA/saves/missing_save/chunks/clubs_0',
    payload: { ownerId: 'userA', kind: 'clubs', index: 0, items: [], updatedAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unbounded chunk array / invalid kind',
    auth: { uid: 'userA', email_verified: true },
    operation: 'create',
    path: '/users/userA/saves/main/chunks/bad_0',
    payload: { ownerId: 'userA', kind: 'arbitrary', index: 0, items: new Array(500).fill({}), updatedAt: 'SERVER_TIME' },
    expected: 'PERMISSION_DENIED',
  },
];
