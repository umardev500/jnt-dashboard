# JNT Console

A TanStack Start dashboard for scanner inventory, checkout history, and user management.

## Run locally

```bash
npm install
npm run dev
```

The development server runs on port 3000. Use `npm run build` for a production build, `npm run lint -- src` for linting, `npm test` for cursor tests, and `npx tsc --noEmit` for type checking. The tests use Node's built-in TypeScript support.

## Project structure

- `src/routes` contains file-based routes, URL validation, and loaders. TanStack generates `src/routeTree.gen.ts` automatically.
- `src/server` contains server functions that call the upstream APIs.
- `src/types` defines API response shapes and shared domain types.
- `src/components` contains views, dialogs, shared table controls, and React hooks.
- `src/lib` contains reusable functions without React dependencies.

## Scanner requests

Set `BASE_URL` and `API_TOKEN` in the server environment. The scanner list requests `/api/scanners` with optional `q`, `status`, `limit`, and `cursor` parameters.

The API returns scanners in descending ID order. The next cursor is the last returned ID encoded as unpadded Base64. For example, ID 5 becomes `NQ`. The response's `pagination.has_more` determines whether Next is available.

The scanner route keeps earlier cursors in the URL's `trail` parameter for Previous navigation. Changing search, status, or limit clears the cursor history. Sorting currently applies to the loaded page.

## Other data sources

`OVERVIEW_API_URL`, `ACTIVITY_API_URL`, and `USERS_API_URL` can provide data for their respective views. Those functions currently return sample data when their URLs are unset. Scanner history uses `SCANNER_HISTORY_API_BASE_URL`, which defaults to `http://localhost:3001`.

The scanner **Set status** action sends `PATCH /api/scanners/:id/status` with `available` or `broken` in the JSON `status` field. Maintenance uses a separate `POST /api/scanners/:id/maintenance` with an `issue` string. Scanners in maintenance link to the maintenance details page, which loads `GET /api/scanners/:id`. The regular scanner edit dialog and user imports remain local previews.

## Deployment

The project includes Vercel configuration. Set the required server environment variables in the deployment settings and run the production build. Keep server credentials out of `VITE_` variables, which are exposed to browser code.
