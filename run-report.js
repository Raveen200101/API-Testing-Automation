// Runs the collection and writes reports/report.html.
// Usage: npm run report
const newman = require("newman");

const collection = require("./collections/QA_API_Automation.postman_collection.json");
const environment = require("./environments/QA_Environment.postman_environment.json");

// Passwords and tokens are kept out of the report, even though they are throwaway values.
const requests = collection.item.flatMap((folder) => folder.item);
const sendsPassword = requests
    .filter((r) => JSON.stringify(r.request.body || {}).includes("{{test_password}}"))
    .map((r) => r.name);
const returnsToken = requests
    .filter((r) => r.name.startsWith("AUTH-01"))
    .map((r) => r.name);

newman.run({
    collection,
    environment,
    reporters: ["cli", "htmlextra"],
    reporter: {
        htmlextra: {
            export: "./reports/report.html",
            title: "QA_API_Automation",
            browserTitle: "QA_API_Automation test report",
            showFolderDescription: true,
            skipHeaders: ["Authorization"],
            hideRequestBody: sendsPassword,
            hideResponseBody: returnsToken
        }
    }
}, (err, summary) => {
    if (err) { throw err; }
    console.log("\nReport saved to reports/report.html");
    // Failing checks end the command with an error code, so they are never hidden.
    process.exitCode = summary.run.failures.length ? 1 : 0;
});
