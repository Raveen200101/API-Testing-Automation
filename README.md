# QA_API_Automation

Automated API tests for [Toolshop](https://github.com/testsmith-io/practice-software-testing), a practice web shop built for software testers. The tests are written in Postman with JavaScript.

**Latest result:** 54 requests, 290 checks, 285 passed and 5 failed. The failures come from four defects found in the API, described in the [execution report](Test_Execution_Report.md).

## What is tested

| Folder | Focus |
|---|---|
| Authentication Testing | Login, invalid tokens, roles, logout, account lockout |
| User Management | Register, read and update users; access to other users' data |
| CRUD Operations | One cart from creation to deletion, checked at each step |
| Positive Test Scenarios | Product list, details, price filter, sorting, paging |
| Negative Test Scenarios | Duplicate email, missing products and carts |
| Boundary Value Testing | Quantity, name length, password length, age |
| Data Validation | Missing fields, nulls, data types, formats, Unicode |
| Error Handling | Unknown routes, unsupported methods, malformed JSON |

Every scenario is listed in [Test_Scenarios.md](Test_Scenarios.md).

## Project structure

```
API_Testing/
├── collections/QA_API_Automation.postman_collection.json
├── environments/QA_Environment.postman_environment.json
├── docs/
│   ├── report-summary.png
│   └── sample-report.html
├── package.json
├── package-lock.json
├── run-report.js
├── README.md
├── Test_Scenarios.md
├── Test_Execution_Report.md
└── .gitignore
```

## Run in Postman

1. Import both JSON files.
2. Select **QA_Environment** at the top right.
3. Open the **QA_API_Automation** collection and select **Run**.
4. Turn off **Stop run if an error occurs**, then select **Start run**.

Any folder can also be run on its own. Run **CRUD Operations** as a whole folder, because its steps follow each other.

## Run from the command line

This needs [Node.js](https://nodejs.org/).

```
npx newman@6 run collections/QA_API_Automation.postman_collection.json -e environments/QA_Environment.postman_environment.json
```

Newman ends with an error code while the known defects exist, because failing checks are left visible.

## HTML report

![Summary page of the HTML report](docs/report-summary.png)

This also needs Node.js. Install the tools once, then create a report whenever you like:

```
npm install
npm run report
```

Open `reports/report.html` in a browser, with an internet connection for its styling. The **Failed Tests** tab shows what each failing check expected and what the API returned.

- [docs/sample-report.html](docs/sample-report.html) is a saved example. GitHub shows its code, so download it and open it in a browser.
- New reports go in `reports/`, which Git ignores.
- The report counts 75 requests: the 54 tests plus the setup requests their scripts send.
- Generated passwords and tokens are left out of the report.
- `npm install` warns about vulnerabilities in packages that Newman and the report tool depend on. They are used only to run these tests.

## How it works

- **Test user:** the collection's pre-request script registers a throwaway user with a random password and logs in. It gets a new token before the old one expires.
- **Shared checks:** response time, content type and leaked error details are checked once at collection level, for every request.
- **Independent tests:** requests that need a cart or a second user create their own.
- **Saved changes:** updates are confirmed with a separate GET, not only by the status code.

## Variables

| Variable | Where | Filled in by |
|---|---|---|
| `base_url` | Environment | You (already set in the file) |
| `access_token`, `user_id`, `test_email`, `test_password` | Environment | Setup script |
| `max_response_time_ms` | Collection | Default 3000 |
| `invalid_token` | Collection | Default, a deliberately fake value |
| Cart, product and second-user IDs, token expiry | Collection | Scripts |

No passwords or tokens are stored in these files. In Postman, don't use **Share** on the values the scripts fill in, or they will be included in the next export.

## Known limitations

- Toolshop is a shared public site. Other people's activity or an outage can affect a run.
- Never enter real personal data.
- Admin-only features are not tested with an admin account.
