# Security Spec - KolNovel Clone

## Data Invariants
1. A novel must have a title, author, and cover image.
2. Chapters must belong to a valid novel ID.
3. Only admins can create/update/delete novels and chapters.
4. Regular users can only read novels and chapters.
5. Views count can be incremented by anyone (or handled server-side/increment hook).

## The Dirty Dozen Payloads (Conceptual)
1. Creating a novel as an unauthenticated user -> DENY
2. Updating a novel title by a regular user -> DENY
3. Deleting a chapter by an unauthenticated user -> DENY
4. Injecting a 1MB string into a novel title -> DENY
5. Creating a chapter for a non-existent novel -> DENY
6. Setting view count to -1 -> DENY
7. Changing the author field of a novel as a non-admin -> DENY
8. Spoofing admin email in a custom claim (not possible via SDK normally) -> DENY
9. Deleting the entire `novels` collection -> DENY
10. Reading private user data if implemented -> DENY
11. Bypassing mandatory `updatedAt` field -> DENY
12. Creating a novel with missing required fields -> DENY
