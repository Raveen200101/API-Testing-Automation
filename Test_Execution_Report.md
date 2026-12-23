# Test execution report

| | |
|---|---|
| Run in | Postman Desktop 12.42.3, Collection Runner |
| Date | 23 December 2026, 18:00 (UTC+5:30) |
| Environment | QA_Environment, `https://api.practicesoftwaretesting.com` |
| Iterations | 1 |
| Requests in the collection | 54 |
| Checks | 290 |
| **Passed** | **285** |
| **Failed** | **5** |
| Skipped | 0 |
| Script errors | 0 |
| Duration | 23.6 s |
| Average response time | 244 ms |

The five failures come from four API defects. None comes from a script or setup problem. The exported files were then run with Newman and gave the same totals and the same five failures.

## Results by folder

Counts per folder are from the Newman run of the exported collection.

| Folder | Requests | Checks | Passed | Failed |
|---|---|---|---|---|
| Authentication Testing | 8 | 42 | 42 | 0 |
| User Management | 8 | 44 | 42 | 2 |
| CRUD Operations | 7 | 35 | 35 | 0 |
| Positive Test Scenarios | 5 | 28 | 28 | 0 |
| Negative Test Scenarios | 5 | 26 | 26 | 0 |
| Boundary Value Testing | 11 | 60 | 58 | 2 |
| Data Validation | 7 | 40 | 39 | 1 |
| Error Handling | 3 | 15 | 15 | 0 |
| **Total** | **54** | **290** | **285** | **5** |

## Defects

### DEF-04: Changing email to one already in use leaks SQL and returns the wrong status
- **Test:** USR-08 (two failed checks). **Suggested severity:** High.
- **Expected:** 409 Conflict, which the API documentation lists for `PATCH /users/{userId}`.
- **Actual:** 403, with the raw SQL error in the body. It shows the table, columns, database name, host and port.
- **Impact:** exposes internal details, and a client cannot tell a duplicate email from a permission problem. The duplicate itself is blocked.

### DEF-02: The upper age limit of 75 is not enforced
- **Test:** BVA-09. **Suggested severity:** Medium.
- **Expected:** a `dob` error for age 76. The documentation says "between 18 and 75 years ago", and the API's own message says "Customer must be younger than 75 years old."
- **Actual:** no `dob` error for ages 76 to 92. The error first appears at 93.
- **Likely cause:** 93 is 18 + 75. The [published source](https://github.com/testsmith-io/practice-software-testing) subtracts 18 years from a date, then subtracts 75 more from the same date.

### DEF-03: Invalid email addresses are accepted
- **Test:** VAL-05. **Suggested severity:** Medium.
- **Expected:** an `email` error for text that is not an email address. The documentation declares the field with format `email`.
- **Actual:** no `email` error. The published validation rules check that the email is unique text of at most 256 characters, not its format.
- **Extra evidence:** sending `not-an-email` returned "A customer with this email address already exists", so an account with that value was already saved.

### DEF-01: A customer who turns 18 today is rejected
- **Test:** BVA-08. **Suggested severity:** Low.
- **Expected:** no `dob` error. The API's message says "Customer must be 18 years old", and this customer is.
- **Actual:** the `dob` error is returned. Someone who turned 18 yesterday is accepted.
- **Confidence:** the documentation does not say outright whether the limit includes the birthday itself, so the API's owner should confirm the intent.

## Observations (not defects)

- Unreadable JSON is treated as an empty body and answered with 422 (ERR-03).
- A page number beyond the last returns 200 with an empty list (POS-05).
- Reading another user's profile returns 404 rather than 403 (USR-05).
- The cart quantity limit of 1 to 99 is in the source code, not the API documentation. It applies to each request: adding 1 and then 99 gave a total of 100.

## What the review changed

The first 45 scenarios were reviewed against the API's OpenAPI documentation and published source.

- **Added nine scenarios:** changing another user's profile, giving yourself the admin role, updating to a duplicate email, an out-of-range page, deleting a missing cart, passwords of 7 and 8 characters, Unicode names and a decimal quantity.
- **Strengthened USR-05:** it now targets a second user that really exists, instead of a made-up ID.
- **Corrected sources:** descriptions now say which limits are documented and which come from the source code.
- **Kept as they were:** the three original failing checks, because the evidence supports them.

## Limits of this testing

- Toolshop is a shared public site, so its data and behaviour can change between runs.
- Not covered yet: the documented 20-character last name limit, token refresh, product search and password change.
- Admin features are tested only for refusing a customer. No admin account was used.
- Each full run leaves four throwaway users with made-up `example.com` addresses and one small cart on the site.
