# Repository Guidelines

## Project Structure & Module Organization

This Node.js/Express POS app serves a plain browser UI. `server.js` mounts routers in `routes/` and serves `public/`. Keep HTTP handling in `routes/` and reusable business rules in `lib/` (pricing, tax, coupons, inventory, orders, Khata ledger, reports, invoices, dates, and JSON storage). `config.js` holds shop settings and business defaults. `data/db.json` is the local data store. Browser assets are in `public/index.html`, `public/js/`, and `public/css/`. There is no test directory or build output; `docs/` holds documentation and diagrams.

## Build, Test, and Development Commands

- `npm install` installs dependencies from the manifest and lockfile.
- `npm start` runs `node server.js`; open `http://localhost:3000` or set `PORT`.
- `npm test` is a placeholder that exits with an error; it does not run tests.

No build, lint, or formatter script is configured. Check business calculations directly when changing them.

## Coding Style & Naming Conventions

Match the existing CommonJS style: single quotes, semicolons, and two-space indentation. Use `camelCase` for variables/functions and descriptive lowercase filenames such as `pricing.js`. Keep route handlers focused on request validation and orchestration; put shared rules in `lib/`. Preserve established JSON response shapes and round currency consistently to two decimal places.

## Testing Guidelines

No automated test framework is configured. For changes to pricing, GST, coupons, stock, cancellation, or Khata balances, add focused tests if introducing a test setup; cover normal cases and boundaries such as coupon caps and last-unit stock. Until then, manually verify relevant API/UI flows and note what was checked. Do not alter `data/db.json` as a test fixture without restoring it.

## Commit & Pull Request Guidelines

Recent commits use short, lowercase, descriptive summaries (for example, `customer khata credit ledger and order cancellation`). Keep commits focused. Pull requests should describe the user-visible change, affected modules, verification performed, and include screenshots for UI changes. Call out changes to stored JSON fields or business calculations.

## Security & Data Handling

`data/db.json` contains customer and transaction information; keep real data out of examples, screenshots, and commits. Keep secrets out of source control. The admin export key is in `config.js`; treat exports as sensitive and do not expose the app to untrusted networks without access controls.
