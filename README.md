# PaperTrail

Use Node.js 24 and npm. From the project directory run

```sh
npm ci
npm test
npm start
```

Open [Operations](http://127.0.0.1:5173/operation) or [Customer tracking](http://127.0.0.1:5173/track). The root opens tracking. Try PT-1004 with lucas.pereira@example.com.

The start command runs two local servers. To run them independently, use `npm run frontend` and `npm run backend` in separate terminals from the project root. Vite serves the React pages in frontend/src/pages on port 5173 and proxies /api requests to Express on port 4000. Only the backend opens SQLite. Keep both servers local because staff endpoints have no authentication.

Click a summary card to filter, then narrow by stage or search. Click an order reference to change it or read history. Enter your name for attribution. Changes persist in papertrail.sqlite. Startup imports missing references from backend/data/orders.json and preserves edits. Tests use a separate in-memory database.

## Code guide

Start with frontend/src/App.tsx for navigation and frontend/src/pages for the two screens. React displays the data returned by Express. In backend/src, server.ts starts the API, database.ts opens SQLite and imports the sample data, routes.ts handles requests and transactions, and rules.ts calculates deadlines, ranks orders and checks stage changes.

## Decisions

-  The simulation uses 11 January 2027 for risk and stage entry. Audit timestamps record actual UTC instants and display in local time.
- Count weekdays after receipt, including holidays. Holds keep the original target because customers still wait. Due today through two working days ahead counts as at risk. Delivered orders are complete. Customer requests affect the shortlist only.
- Keep both Priya orders because references differ. Trim and lowercase emails. Keep the missing reason for PT-1009 visible to staff and allow resumption. Require reasons for new holds. History starts at import with no invented changes.
- Staff submit the expected version. A transaction updates the order and inserts the event together. Refresh after a conflict.

## Which ten?

Rank open orders by whichever comes first, the service deadline or the customer's requested date. Break ties by longest time in the current stage, then reference. Include holds because chasing a missing document can unblock an order. Show the deciding date and its source so the lead can review the ranking. For example, PT-1007 moves up because the customer needs it on 12 January, one day before its service deadline.

A held order waiting on a third party could take a slot every morning even after someone followed up yesterday. I’d ask which stages the team can influence and how soon it makes sense to follow up again.

## Implementation and limits

Node’s built-in node:sqlite uses synchronous prepared statements. This keeps the local transaction short and avoids a separate database install. Slow queries would block Express. See the [Node SQLite reference](https://nodejs.org/docs/latest-v24.x/api/sqlite.html). Next steps include staff authentication, lookup rate limits, pagination and recording follow-up dates.

AI generated the implementation, fixtures and tests. Verification included type checking, API tests and a Chromium walkthrough of the shortlist, hold, resume and customer lookup. The initial dependency install failed because the default npm cache was unavailable. A writable temporary cache fixed setup.


