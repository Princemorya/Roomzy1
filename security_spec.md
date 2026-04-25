# RoomZy Security Specification

## Data Invariants
- **Identity Consistency**: Any document with a `uid`, `ownerId`, or `tenantId` field must match the `request.auth.uid` during creation.
- **Relational Integrity**: 
  - Bookings must reference a valid `propertyId`.
  - Messages must belong to a `chatId` where the user is a `participant`.
- **Role-Based Access**:
  - `Properties`: Only users with `role == 'owner'` can create/update their listings.
  - `Bookings`: Tenants create, Owners update status (confirm/cancel).
  - `Users`: Users can only write their own profile; `role` field is immutable after creation except by Admins.
- **State Transitions**:
  - Bookings cannot be updated once in `completed` or `cancelled` terminal states.
- **Immutability**: `createdAt` fields and `id` fields must not change after creation.

## The Dirty Dozen (Attack Payloads)
1. **Identity Spoofing**: Attempt to create a property with a different `ownerId`.
2. **Privilege Escalation**: A tenant trying to update their role to `admin` in `/users/{userId}`.
3. **Shadow Field Injection**: Adding an `isVerified: true` field to a property listing.
4. **Orphaned Booking**: Creating a booking for a `propertyId` that does not exist.
5. **Unauthorized Booking Access**: A tenant trying to read someone else's booking.
6. **Chat Hijacking**: Sending a message to a `chatId` where the user is not a participant.
7. **Review Manipulation**: A user trying to edit someone else's review.
8. **Owner-Self-Booking**: An owner trying to book their own property.
9. **Terminal State Bypass**: Changing a `cancelled` booking back to `pending`.
10. **Denial of Wallet**: Sending a 1MB string as a property `title`.
11. **ID Poisoning**: Using a 1KB string as a document ID.
12. **PII Leak**: A guest trying to list all users' emails from the `/users` collection.

## Test Runner Plan
A `firestore.rules.test.ts` will be implemented to verify these failures. (Implement later once rules are drafted).
