# PaperTrail

[GitHub repository](https://github.com/amit3045/Order_tracker) · 
[Demo video folder](https://drive.google.com/drive/folders/13ZMHnjZw4amWCmD9L1gg__Mt32i_PhKf?usp=drive_link)

PaperTrail helps a document processing team spot late orders, decide what to work on today and keep a history of changes. Customers can look up an order with their reference and email address.

## Run locally

Use Node.js 24 and npm. After cloning, run these three commands from the project root. SQLite comes with Node.js 24.

```sh
npm ci
npm test
npm start
```

The test command checks TypeScript and runs six automated tests against an in-memory SQLite database. The start command launches React through Vite on port 5173 and Express on port 4000. Vite forwards requests under `/api` to Express.

| Page | Try it |
| --- | --- |
| [Operations dashboard](http://127.0.0.1:5173/operation) | Select **At risk**, filter by stage, or open **Today’s top 10**. Select an order reference to see its history or record a change under your name. |
| [Customer tracking](http://127.0.0.1:5173/track) | Enter `PT-1004` and `lucas.pereira@example.com`. The customer sees that the order is paused. The internal passport note stays off this page. |

Keep both servers local. Anyone with access to the staff API can read and change orders.

## Decisions and assumptions

- **Dates.** The simulated date is Monday 11 January 2027. Change `today` in [rules.ts](backend/src/rules.ts) to move it. Stage entry dates use the simulated day. History records the actual time of each edit in UTC so staff can distinguish changes made on the same simulated day.
- **Deadlines.** Day one is the first weekday after receipt. Weekday holidays count. Holds keep the original deadline because the customer is still waiting. Open orders are late once the due date passes and at risk from two working days before the deadline through the due date. A requested date affects priority only.
- **Messy data.** I kept PT-1007 and PT-1008 separate because each has its own reference. I trimmed and lowercased email addresses so Mei’s lookup works despite mixed case and a trailing space. Staff can resume PT-1009 even though its original reason is missing. Every new hold needs a reason.
- **History.** The app records changes made after import. It checks the order version before saving, so a second staff member with an outdated view must refresh. A transaction saves the stage change and its history entry together.

## Part 2 — Which ten orders should I work on?

Rank open orders by whichever comes first, the service deadline or the customer's requested date. Break ties by longest time in the current stage, then reference. Include holds because chasing a missing document can unblock an order. Show the deciding date and its source so the lead can review the ranking. For example, PT-1007 moves up because the customer needs it on 12 January, one day before its service deadline.

A held order waiting on a third party could take a slot every morning even after someone followed up yesterday. I’d ask which stages the team can influence and how soon it makes sense to follow up again.

## What I learned

SQLite was new to me. My first question was how the app could save orders when I hadn’t created an account or signed in. I asked Codex to explain the code step by step, starting with [server.ts](backend/src/server.ts) and following the database filename into [database.ts](backend/src/database.ts).

The key was understanding what `new DatabaseSync("papertrail.sqlite")` does. It opens a local file and creates it if needed. The operating system controls file access. A staff login would answer a different question — who is allowed to change an order through the app? The typed name records who claimed the change, but anyone could type it.

I also learned why restarting the server preserves edits. The JSON file supplies the initial orders. SQLite stores subsequent changes, and `ON CONFLICT(reference) DO NOTHING` skips references already in the database during startup.

To understand TypeScript, I compared the same function in JavaScript and TypeScript. One example from this project is `neededBy: string | null`. It reminds me to handle orders without a requested date. The server still validates incoming requests because someone can call the API directly.

## How I used AI

I used Codex to generate the React pages, Express routes, SQLite setup and tests, and to help write this README. I reviewed how the application was organized and asked why the original version ran separate servers for staff and customers. I changed the design so both pages live in React, with a separate Express API. I also asked to move the rules out of a shared folder so I could follow deadline calculations, ranking and stage validation in one backend file.

I tested both the operations and customer tracking flows myself, including the API responses, order updates and the status shown to customers.

Codex ran the TypeScript checks and six tests, then used Chromium to check the dashboard, top ten, hold and resume actions, and customer lookup. The tests cover weekend boundaries, invalid moves, stale updates and whether a customer response leaks an internal hold reason.

## What I’d do next

The shortlist has no record of when someone last chased a document. I’d add a next follow-up date for held orders and test whether that frees up slots for work the team can do today. Before public deployment, I’d also restrict staff endpoints to authenticated employees and limit repeated customer lookup attempts.

## Time spent

I spent roughly three hours on the assignment.
