# Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` belongs strictly to the authenticated user whose `request.auth.uid == userId` and `email_verified == true`.
2. No PII (`email`, `phone`, `address`) is stored in public or shared collections.
3. Document IDs (`userId`, `matchId`) must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` chars.
4. `avatar` map fields are strictly bounded enums and 7-char hex colors (`^#[0-9a-fA-F]{6}$`).
5. `createdAt` and `uid` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. `/users/{userId}/matches/{matchId}` verifies the parent `/users/{userId}` document exists and enforces `ownerId == userId == request.auth.uid`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/users/user_1` -> `PERMISSION_DENIED`
2. Authenticated user `user_2` reading `/users/user_1` -> `PERMISSION_DENIED`
3. Unverified email user creating `/users/user_1` -> `PERMISSION_DENIED`
4. Spoofed `uid` (`uid: "victim"`) creating `/users/attacker` -> `PERMISSION_DENIED`
5. Shadow field (`isAdmin: true`) on `/users/user_1` create -> `PERMISSION_DENIED`
6. Invalid hex color (`hairColor: "red"`) on `/users/user_1` -> `PERMISSION_DENIED`
7. Oversized `displayName` (`> 32` chars) -> `PERMISSION_DENIED`
8. Client-spoofed `createdAt` not matching `request.time` -> `PERMISSION_DENIED`
9. Shadow update modifying `uid` or `createdAt` on `/users/user_1` -> `PERMISSION_DENIED`
10. Orphaned match record under `/users/nonexistent/matches/m1` -> `PERMISSION_DENIED`
11. Match record with `placement: 99` or `playerCount: 1` (out of 1..10 range) -> `PERMISSION_DENIED`
12. Blanket `list` on `/users` by any user -> `PERMISSION_DENIED`
