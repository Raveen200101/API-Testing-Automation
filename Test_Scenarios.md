# Test scenarios: QA_API_Automation

54 scenarios for the Toolshop practice API, grouped as in the Postman collection. The status is from the run on 23 December 2026 described in [Test_Execution_Report.md](Test_Execution_Report.md).

- Every request also runs three shared checks: response time under 3000 ms, JSON content type (or an empty body for 204), and no leaked stack trace or SQL.
- **(new)** marks the nine scenarios added in the review of the first 45.
- **[OBSERVED]** marks behaviour the documentation does not define. The test records what the API does today, not a requirement.
- Text such as `{{test_email}}` is a variable filled in at run time.

## Authentication Testing

Login, token handling, authorization by role, logout and account lockout.

| ID | Scenario | Request | Input | Expected result | Status |
|---|---|---|---|---|---|
| AUTH-01 | Login with valid credentials returns a JWT | `POST /users/login` | `{ "email": "{{test_email}}", "password": "{{test_password}}" }` | 200 with a bearer token whose subject is this user and whose lifetime matches `expires_in`. | Pass |
| AUTH-02 | Login with wrong password is rejected | `POST /users/login` | `{ "email": "{{test_email}}", "password": "wrong-password" }` | 401. | Pass |
| AUTH-03 | Login without a password is rejected | `POST /users/login` | `{ "email": "{{test_email}}" }` | 401 with "Invalid login request" (read from the published source). | Pass |
| AUTH-04 | Profile without a token is refused | `GET /users/me` | None | 401 and no user data. | Pass |
| AUTH-05 | Profile with an invalid token is refused | `GET /users/me` | Bearer token | 401 and no user data. | Pass |
| AUTH-06 | Customer cannot list all users (admin only) | `GET /users` | Bearer token | 403 and no user list. | Pass |
| AUTH-07 | Logout makes the token unusable | `GET /users/logout` | Bearer token | 200, then 401 when the same token is used again. | Pass |
| AUTH-08 | Account locks after three failed logins | `POST /users/login` | `{ "email": "{{lock_email}}", "password": "{{test_password}}" }` | 423 Locked. | Pass |

## User Management

Register, read and update a user. Deleting users is admin only, so it is covered by the access checks, not here.

| ID | Scenario | Request | Input | Expected result | Status |
|---|---|---|---|---|---|
| USR-01 | Register a user with unique data | `POST /users/register` | `{ "first_name": "New", "last_name": "Customer", "dob": "1995-06-15", "email": "{{new_email}}", "password": "{{…` | 201 with the saved profile. | Pass |
| USR-02 | Get my own profile | `GET /users/me` | Bearer token | 200 with the user from setup. | Pass |
| USR-03 | PATCH changes only the first name | `PATCH /users/{{user_id}}` | `{ "first_name": "{{patched_name}}" }` | 200, then a GET shows the new first name and the same email. | Pass |
| USR-04 | PUT replaces the profile | `PUT /users/{{user_id}}` | `{ "first_name": "Updated", "last_name": "Customer", "email": "{{test_email}}", "dob": "1991-02-03", "address":…` | 200, then a GET shows every new value. | Pass |
| USR-05 | Another user's profile is not readable | `GET /users/{{other_user_id}}` | Bearer token | 404 with an authorization message. Toolshop uses 404 here, not 403. | Pass |
| USR-06 (new) | Another user's profile cannot be changed | `PATCH /users/{{other_user_id}}` | `{ "first_name": "Intruder" }` | 403. | Pass |
| USR-07 (new) | Customer cannot make themselves an admin | `PUT /users/{{user_id}}` | `{ "first_name": "QA", "last_name": "Tester", "email": "{{test_email}}", "address": { "street": "Test Street 1"…` | 403. | Pass |
| USR-08 (new) | Changing email to one already in use returns 409 | `PATCH /users/{{user_id}}` | `{ "email": "{{other_user_email}}" }` | 409 Conflict, as documented for this endpoint. | **Fail** (DEF-04) |

## CRUD Operations

One complete workflow on a cart: create, add, read, update, remove, delete, confirm deleted. Run this folder in order; each step uses the ID saved by the first.

| ID | Scenario | Request | Input | Expected result | Status |
|---|---|---|---|---|---|
| CRUD-01 | Create a cart | `POST /carts` | `{}` | 201 with a new cart ID, saved for the next steps. | Pass |
| CRUD-02 | Add two items to the cart | `POST /carts/{{cart_id}}` | `{ "product_id": "{{product_id}}", "quantity": 2 }` | 200. The product ID is looked up live, not hardcoded. | Pass |
| CRUD-03 | Read the cart | `GET /carts/{{cart_id}}` | None | 200 with exactly the item and quantity that were added. | Pass |
| CRUD-04 | Update the quantity | `PUT /carts/{{cart_id}}/product/quantity` | `{ "product_id": "{{product_id}}", "quantity": 5 }` | 200, then a GET shows quantity 5. | Pass |
| CRUD-05 | Remove the item | `DELETE /carts/{{cart_id}}/product/{{product_id}}` | None | 204, then a GET shows an empty cart. | Pass |
| CRUD-06 | Delete the cart | `DELETE /carts/{{cart_id}}` | None | 204 with no body. | Pass |
| CRUD-07 | Deleted cart can no longer be read | `GET /carts/{{cart_id}}` | None | 404. | Pass |

## Positive Test Scenarios

Public catalogue requests with valid input.

| ID | Scenario | Request | Input | Expected result | Status |
|---|---|---|---|---|---|
| POS-01 | List products with pagination | `GET /products?page=1` | None | 200, valid products, and page numbers that agree with each other. | Pass |
| POS-02 | Get one product by ID | `GET /products/{{catalogue_id}}` | None | 200. | Pass |
| POS-03 | Filter products by price range | `GET /products?between=price,10,30` | None | 200, and every price is from 10 to 30. | Pass |
| POS-04 | Sort products by price | `GET /products?sort=price,asc` | None | 200, cheapest first. | Pass |
| POS-05 (new) | Page beyond the last returns an empty list | `GET /products?page=99999` | None | [OBSERVED] 200 with an empty list | Pass |

## Negative Test Scenarios

Well-formed requests that must be refused.

| ID | Scenario | Request | Input | Expected result | Status |
|---|---|---|---|---|---|
| NEG-01 | Duplicate email cannot register | `POST /users/register` | `{ "first_name": "Duplicate", "last_name": "User", "email": "{{test_email}}", "password": "{{test_password}}" }` | 409 Conflict. | Pass |
| NEG-02 | Product that does not exist | `GET /products/does-not-exist` | None | 404 with a clear message. | Pass |
| NEG-03 | Unknown product cannot be added to a cart | `POST /carts/{{shared_cart_id}}` | `{ "product_id": "does-not-exist", "quantity": 1 }` | 422 that blames product_id only. | Pass |
| NEG-04 | Cart that does not exist cannot be updated | `PUT /carts/does-not-exist/product/quantity` | `{ "product_id": "{{product_id}}", "quantity": 1 }` | 404 with a clear message. | Pass |
| NEG-05 (new) | Cart that does not exist cannot be deleted | `DELETE /carts/does-not-exist` | None | 404 with a message. | Pass |

## Boundary Value Testing

First name (40 characters), password (8 characters) and age (18 to 75) limits come from the OpenAPI documentation. Cart quantity (1 to 99) is not in that documentation; it comes from the published source code. Registration checks leave out required fields on purpose, so no account is created.

| ID | Scenario | Request | Input | Expected result | Status |
|---|---|---|---|---|---|
| BVA-01 | Quantity 0 is rejected | `PUT /carts/{{shared_cart_id}}/product/quantity` | `{ "product_id": "{{product_id}}", "quantity": 0 }` | 422. | Pass |
| BVA-02 | Quantity 1 is accepted | `PUT /carts/{{shared_cart_id}}/product/quantity` | `{ "product_id": "{{product_id}}", "quantity": 1 }` | 200, and the new quantity is saved. | Pass |
| BVA-03 | Quantity 99 is accepted | `PUT /carts/{{shared_cart_id}}/product/quantity` | `{ "product_id": "{{product_id}}", "quantity": 99 }` | 200, and the new quantity is saved. | Pass |
| BVA-04 | Quantity 100 is rejected | `PUT /carts/{{shared_cart_id}}/product/quantity` | `{ "product_id": "{{product_id}}", "quantity": 100 }` | 422. | Pass |
| BVA-05 | First name of 40 characters is accepted | `PATCH /users/{{user_id}}` | `{ "first_name": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" }` | 200. | Pass |
| BVA-06 | First name of 41 characters is rejected | `PATCH /users/{{user_id}}` | `{ "first_name": "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" }` | 422. | Pass |
| BVA-07 | Age 17 (18 tomorrow) is rejected | `POST /users/register` | `{ "dob": "{{boundary_dob}}" }` | 422 with an error for the tested field | Pass |
| BVA-08 | Age exactly 18 today is accepted | `POST /users/register` | `{ "dob": "{{boundary_dob}}" }` | 422 with no error for the tested field | **Fail** (DEF-01) |
| BVA-09 | Age 76 is rejected | `POST /users/register` | `{ "dob": "{{boundary_dob}}" }` | 422 with an error for the tested field | **Fail** (DEF-02) |
| BVA-10 (new) | Password of 7 characters is rejected | `POST /users/register` | `{ "password": "Aa1!xyz" }` | 422 with an error for the tested field | Pass |
| BVA-11 (new) | Password of 8 characters is accepted | `POST /users/register` | `{ "password": "Zq7!xw9K" }` | 422 with no error for the tested field | Pass |

## Data Validation

Required fields, null values, data types, formats and special characters. The registration requests are all invalid, so no account is created.

| ID | Scenario | Request | Input | Expected result | Status |
|---|---|---|---|---|---|
| VAL-01 | Missing required fields are all reported | `POST /users/register` | `{}` | 422 naming exactly the four required fields. | Pass |
| VAL-02 | Null values count as missing | `POST /users/register` | `{ "first_name": null, "last_name": null, "email": null, "password": null }` | 422; null is not accepted for a required field. | Pass |
| VAL-03 | Wrong data types are rejected | `POST /users/register` | `{ "first_name": 123, "last_name": true, "email": "qa.types.{{$timestamp}}@example.com", "password": "{{test_pa…` | 422 naming only those two fields. | Pass |
| VAL-04 | Weak password is rejected | `POST /users/register` | `{ "first_name": "Weak", "last_name": "Password", "email": "qa.weak.{{$timestamp}}@example.com", "password": "w…` | 422 explaining every password rule that was broken. | Pass |
| VAL-05 | Invalid email format is rejected | `POST /users/register` | `{ "first_name": "Bad", "last_name": "Email", "email": "not-an-email-{{$timestamp}}" }` | 422 with an `email` error. The password is missing on purpose, so no account is created. | **Fail** (DEF-03) |
| VAL-06 (new) | Unicode and emoji are saved unchanged | `PATCH /users/{{user_id}}` | `{ "first_name": "Zoë 测试 🚀" }` | 200, then a GET returns the same text. | Pass |
| VAL-07 (new) | Decimal quantity is rejected | `POST /carts/{{shared_cart_id}}` | `{ "product_id": "{{product_id}}", "quantity": 1.5 }` | 422 that blames quantity only. | Pass |

## Error Handling

The API should fail cleanly, with JSON and no internal details.

| ID | Scenario | Request | Input | Expected result | Status |
|---|---|---|---|---|---|
| ERR-01 | Unknown route returns a JSON 404 | `GET /this-route-does-not-exist` | None | 404 with a JSON message. | Pass |
| ERR-02 | Unsupported method returns 405 | `PATCH /carts` | `{}` | 405 with a JSON message. | Pass |
| ERR-03 | Malformed JSON does not crash the API | `POST /users/register` | `{"first_name": "Broken",` | [OBSERVED] 422; unreadable JSON is treated as an empty body | Pass |
