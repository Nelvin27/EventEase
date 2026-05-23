# EventEase Firebase Security Specification

This document defines the zero-trust security specification for EventEase, enforcing Attribute-Based Access Control (ABAC) across student profiles, managed events, and event registrations.

## 1. Data Invariants
- A profile in `/users/{userId}` can only be created by the authenticated owner where `userId == request.auth.uid`.
- A user's role ("student" or "officer") is set upon creation and becomes completely immutable.
- Only users with the "officer" role can create or update events.
- An event status can only cycle through defined active/completed workflow and becomes read-only once "completed".
- Student registrations can only be created if the referenced event exists in the database.
- A student can only RSVP for themselves.
- Only organization officers can mark students as "attended" and write checked-in timestamps.
- A student cannot modify their attendance status; they can only cancel and delete their own RSVP index.

## 2. Relational Schema Matrix
| Target Collection | Query Filter Requirements | Read Access Gate | Write / Create Constraints | Update Key Whitelist |
|---|---|---|---|---|
| `users/{userId}` | None (Single Lookup) | Owner OR Host Officer | `uid == request.auth.uid` && valid schema | Role changes forbidden, names/emails editable |
| `events/{eventId}` | None (Public Listings) | All verified authenticated users | Host Officer | Title, date, capacity, venue, status. Creator UID immutable. |
| `registrations/{regId}`| `userId == currentUser` OR Officer role | Registrans Owner OR Host Officer | Student registry owner && Event exists | Officer ONLY: `['attended', 'attendedAt']` |

---

## 3. The "Dirty Dozen" Threat Payloads (Test Suite Scenarios)

The following malicious JSON payloads are mathematically rejected by the Firestore Rules:

1. **User Role Escalation Request**
   - Attempting to update user's own role from `student` to `officer`.
   - Result: `PERMISSION_DENIED` (role is immutable).

2. **Shadow User Registration**
   - Attempting to register a user UID that does not match `request.auth.uid`.
   - Result: `PERMISSION_DENIED`.

3. **Orphan Event Creation**
   - Creating an event with a spoofed `createdBy` property different from `request.auth.uid`.
   - Result: `PERMISSION_DENIED`.

4. **Student Creating Event**
   - A user with role `student` trying to create an event at `/events`.
   - Result: `PERMISSION_DENIED` (`role != "officer"`).

5. **Self-Attendance Registry Manipulation**
   - Student trying to RSVP and pre-emptively setting `attended = true` in the initial creation.
   - Result: `PERMISSION_DENIED` (initial `attended` must be false).

6. **Student Self Check-In Update**
   - Student attempting to update their registration with `attended: true`.
   - Result: `PERMISSION_DENIED` (only officer has check-in keys).

7. **Officer Privilege Escalation Bypass**
   - Non-authenticated user trying to modify event records.
   - Result: `PERMISSION_DENIED`.

8. **Event Takeover Hijack**
   - Officer A attempting to modify or change `createdBy` or `createdAt` of an Event created by Officer B.
   - Result: `PERMISSION_DENIED` (creator/creation keys are immutable).

9. **Terminal State Erasure**
   - Attempting to modify details of an event that has been set to the terminal `completed` status.
   - Result: `PERMISSION_DENIED`.

10. **Denial of Wallet ID Attacking**
    - Creating an Event or User with a document ID of 1MB long junk characters.
    - Result: `PERMISSION_DENIED` (IDs must match alphanumeric regex, and size restrictions).

11. **Relational Sync Break (Orphan Registration)**
    - Creating an RSVP registration for a non-existent `eventId`.
    - Result: `PERMISSION_DENIED` (`exists()` checking on parent event fails).

12. **Foreign Data Scrape Query**
    - A student requesting lists of registrations without filter parameters, trying to scan all student names/emails.
    - Result: `PERMISSION_DENIED` (list rules enforce query matching `resource.data.userId == request.auth.uid` OR officer authorization).
