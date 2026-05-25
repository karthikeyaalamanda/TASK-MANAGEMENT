# Security Specification: Task Management Application

This document outlines the security invariants, threat models (The Dirty Dozen), and rules verifying that our security posture adheres strictly to attribute-based access controls and zero-trust guidelines.

## 1. Data Invariants

- **Ownership Integrity**: A Task or Category can only be created by an authenticated user, and its `ownerId` must match the authenticated user's `request.auth.uid`.
- **Immutability of Key Fields**: Once a Task or Category is created, its `ownerId`, `id`, and `createdAt` fields are strictly immutable.
- **Strict Size/Type Bounds**: Every text field must be constrained in length (e.g., titles <= 200 characters). IDs must conform to alphanumeric/hyphen/underscore patterns to prevent poisoning.
- **Verified Access**: Users must be authenticated, and for standard write operations, their emails must be verified (`request.auth.token.email_verified == true`).
- **Temporal Integrity**: Chronological metadata (`createdAt`, `updatedAt`) must match actual server-side time (`request.time`).
- **Relational Consistency**: A task must refer to a valid owner user profile that exists, or a category verifying relational consistency.

---

## 2. The "Dirty Dozen" Malicious Payloads

Here are 12 malicious payloads designed to attempt to break the rules, all of which must return `PERMISSION_DENIED`.

### Attack Case 1: Identity Spoofing (Create Card under other User's ID)
- **Path**: `/tasks/test-task-1`
- **Payload**:
  ```json
  {
    "id": "test-task-1",
    "title": "Malicious Task",
    "status": "todo",
    "priority": "low",
    "ownerId": "victim_user_id_123",
    "createdAt": "2026-05-25T08:26:43Z",
    "updatedAt": "2026-05-25T08:26:43Z"
  }
  ```
- **Reason for rejection**: The `ownerId` does not match the active auth UID (`attacker_uid_456`).

### Attack Case 2: Privilege Escalation (Changing user profile role or isVerified status)
- **Path**: `/users/attacker_uid_456`
- **Payload**:
  ```json
  {
    "uid": "attacker_uid_456",
    "email": "attacker@gmail.com",
    "displayName": "Hacker",
    "isAdmin": true,
    "createdAt": "2026-05-25T08:26:43Z"
  }
  ```
- **Reason for rejection**: Modifying or creating administrative claims/fields like `isAdmin` on client-writable collections is forbidden.

### Attack Case 3: Owner Mutation (Hijacking an existing task)
- **Path**: `/tasks/victim-task-id`
- **Payload (Update)**:
  ```json
  {
    "ownerId": "attacker_id"
  }
  ```
- **Reason for rejection**: The `ownerId` of a resource is immutable after creation.

### Attack Case 4: Temporal Spoofing (Faking history)
- **Path**: `/tasks/my-task-id`
- **Payload (Update)**:
  ```json
  {
    "createdAt": "2020-01-01T00:00:00Z"
  }
  ```
- **Reason for rejection**: Both `createdAt` is immutable, and timestamp keys can only be updated/created with values matching `request.time`.

### Attack Case 5: Denial of Wallet / Resource Exhaustion (Extremely large title)
- **Path**: `/tasks/my-task-id`
- **Payload (Create)**:
  ```json
  {
    "id": "my-task-id",
    "title": "A".repeat(100000), 
    "status": "todo",
    "priority": "high",
    "ownerId": "attacker_id",
    "createdAt": "request.time",
    "updatedAt": "request.time"
  }
  ```
- **Reason for rejection**: String size enforcements restrict `title` to <= 200 characters.

### Attack Case 6: Schema Bypass / Required Keys Missing
- **Path**: `/tasks/my-task-id`
- **Payload (Create)**:
  ```json
  {
    "id": "my-task-id",
    "title": "Missing attributes",
    "ownerId": "attacker_id"
  }
  ```
- **Reason for rejection**: Exact key size and existence checking verifies all required fields are present on create.

### Attack Case 7: Unauthenticated Write (Spamming task list)
- **Path**: `/tasks/some-random-id`
- **Payload (Create)**:
  - (No credentials/Auth in header)
- **Reason for rejection**: Request lacks authentication (`request.auth == null`).

### Attack Case 8: Hostile Query / Blanket Read (Querying other users' tasks)
- **Path**: `/tasks`
- **Action**: Querying ALL tasks without a filter on personal ownership.
- **Reason for rejection**: The `allow list` explicitly validates that the resource owner is the requested active auth UID (`resource.data.ownerId == request.auth.uid`), which blocks the rule if no query filter is placed on `ownerId`.

### Attack Case 9: ID Poisoning / Injecting huge custom paths
- **Path**: `/tasks/my-task-with-very-large-10kb-junk-character-id-string`
- **Reason for rejection**: `isValidId()` restricts document ID parameter size and formats to prevent junk ID poisoning.

### Attack Case 10: Value Poisoning (Injecting hazardous details into statuses)
- **Path**: `/tasks/my-task-id`
- **Payload (Update)**:
  ```json
  {
    "status": "malcontent_state"
  }
  ```
- **Reason for rejection**: Status is validated via `enum` logic, only admitting `todo`, `in_progress`, or `completed`.

### Attack Case 11: Email Verification Bypass (Spoofing)
- **Path**: `/tasks/my-task-id`
- **Payload**: Create action from an account whose email was not verified (`email_verified == false`).
- **Reason for rejection**: Standard write access requires `request.auth.token.email_verified == true`.

### Attack Case 12: Field Modification Gap (Sneaking in unauthorized fields during simple updates)
- **Path**: `/tasks/my-task-id`
- **Payload (Update)**: Updating status, but also appending a sneaky field `isPaidUser: true`.
- **Reason for rejection**: Strict key checks during updates via `affectedKeys().hasOnly(['status', 'updatedAt'])` reject extra fields.

---

## 3. Test Runner Concept

The mock assertions in our test runner verify that:
1. `firebase.assertSucceeds(...)` is ONLY triggered for valid operations matching schema + verified UIDs.
2. `firebase.assertFails(...)` is triggered for all twelve Dirty Dozen test cases described above.
