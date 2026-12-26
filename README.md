# Trick-or-treat map

A one-night neighbourhood map for Saturday 31 October 2026. Neighbours add their home (or apartment) to the map; parents use it on the night to find homes taking part.

- No accounts. Everyone uses the same link.
- The **group code** (shared in Viber) shows names and details and lets people add their home. Without it, visitors see only the pumpkins on the map.
- Each home gets an **edit code** such as `PUMPKIN-417`, shown on screen once, with Copy and Send-to-Viber buttons. Codes are remembered on the device that created them, so editing usually needs no typing.
- After 5 wrong edit codes, a home stops accepting codes for 15 minutes. Each further lockout doubles that (30, 60, 120 minutes …) until a correct code is used.
- At **1 Nov 02:00** (Nicosia) the map empties and stops accepting changes. Entries are deleted automatically from **8 Nov**.
- English and Greek, switchable in the top bar.

How this site was built with ChatGPT and Claude, step by step: [docs/HOW-IT-WAS-BUILT.md](docs/HOW-IT-WAS-BUILT.md).

Running it again next year (code, AWS and Google Cloud steps): [docs/DEPLOY-AGAIN.md](docs/DEPLOY-AGAIN.md).

**Try it:** the demo site at [https://demo.d16pkk6i6bwic1.amplifyapp.com/](https://demo.d16pkk6i6bwic1.amplifyapp.com/), group code `DEMO`. Don't enter real names or addresses.

## Deploy (about 15 minutes)

1. Create an empty **private** repository on GitHub, e.g. `halloween-map`.
2. Unzip and push:
   ```bash
   unzip halloween-map.zip && cd halloween-map
   git init && git add . && git commit -m "Initial version"
   git branch -M main
   git remote add origin https://github.com/<you>/halloween-map.git
   git push -u origin main
   ```
3. In the AWS console, pick a region (e.g. Europe (Frankfurt)) and open **Amplify → Create new app → GitHub**.
   - Authorise AWS for that one repository, then pick it and the `main` branch.
   - The build settings come from `amplify.yml`; leave them as they are.
   - Under **Advanced settings → Environment variables**, add `GROUP_CODE` with the code you will share in Viber. The deploy stops with a clear message if it's missing.
   - When asked for a service role, choose **Create and use a new service role**.
4. **Save and deploy.** The first build takes about 5–10 minutes and creates DynamoDB, AppSync and the website.
5. The site address is shown on the app page: `https://main.<app-id>.amplifyapp.com`. Send that link plus the group code to the Viber admin.

After that, every `git push` to `main` redeploys automatically.

## Demo site

A second copy of the site for people to try out, at its own address and with its own data: [https://demo.d16pkk6i6bwic1.amplifyapp.com/](https://demo.d16pkk6i6bwic1.amplifyapp.com/). It runs from the `demo` branch with the environment variable `DEMO=true`, which:
- shows a yellow banner: it's a demo, don't enter real names or addresses, group code `DEMO`;
- uses the public group code `DEMO` (the `GROUP_CODE` variable is ignored on this branch);
- never closes, and entries are never deleted automatically;
- stores everything in its own table, `halloween-map-entries-demo`, separate from the real one.

To set it up (once):
1. Make sure the `demo` branch exists on GitHub. To update it later, merge `main` into it.
2. Amplify → the app → **Add branch** (or **Connect branch**) → pick `demo` → **Save and deploy**. The site appears at `https://demo.<app-id>.amplifyapp.com`.
3. Amplify → **Hosting → Environment variables → Manage variables** → **Add variable** `DEMO`:
   - the row for **All branches**: value `false`. Amplify keeps a value for all branches next to each branch override, so make sure this one is `false`: with `true`, the real site on `main` would also switch to demo mode, reopen with the public group code `DEMO`, and show the real homes still in its table.
   - **Add variable override** for the `demo` branch: value `true`.
   - **Save**, then **Redeploy** the `demo` branch. The demo has worked once it shows the yellow banner; the real site must not show it.
4. Google key (Google Cloud → APIs & Services → Credentials → the key → Application restrictions → Websites): one entry `https://*.<app-id>.amplifyapp.com/*` covers every branch of the app, `main` and `demo` included. Only your own branches use addresses under your app id. Without a matching entry, the demo still works but falls back to Esri maps (the bottom-right corner then says "Leaflet | Imagery © Esri…").

To clear the demo data, delete the rows in `halloween-map-entries-demo`, or remove any entry from the site with the admin code.

**Redeploy the demo at least once a year.** The public API key lasts 365 days from each deploy (`API_KEY_DAYS` in `amplify/settings.ts`, AWS's maximum). After that the demo shows "Couldn't load the map". To renew it: Amplify → **Hosting → Deployments** → `demo` → **Redeploy this version** (about 10 minutes). The demo site reminds you itself: in the last 30 days its banner shows the expiry date, and if loading fails it shows this step with the date.

## Admin code (superuser)

Set `SUPER_CODE` in Amplify → Hosting → Environment variables, then **Redeploy this version**. Use at least 10 letters or digits, different from `GROUP_CODE`, for example `GHOST-LANTERN-7Q4K-2026`; the deploy stops if it's too short. Leave it unset to switch the feature off.

On the site: tap any home → **Edit** → type the admin code. From then on:
- your phone remembers the code, and every home's **Edit** opens directly;
- a yellow **Admin ✕** button sits in the top bar (tap it to forget the code on that phone);
- the edit form shows the home's own edit code, to give back to a neighbour who forgot it;
- **Remove this home** deletes any entry.

The admin code isn't limited by the 5-wrong-codes lockout, which is why it must be long. Neighbours can still remove their own home with their own code (**Edit → Remove my home**).

## Admin: codes and changes

All entries live in one DynamoDB table: **DynamoDB → Tables → `halloween-map-entries-main` → Explore table items**.

| Column | What it is |
|---|---|
| `names`, `apartment`, `buzzer`, `notes` | What the host typed |
| `lat`, `lng` | Pin position |
| `editCode` | The home's edit code, to give back to someone who forgot it |
| `attempts`, `attemptWindowStart`, `strikes` | Wrong-code counter and lockout level (cleared after a correct code) |
| `expiresAt` | Automatic deletion time (Unix seconds) |

- **Someone forgot their code:** find their row by names or apartment and read them `editCode`.
- **Change an entry:** take its `editCode` and use **Edit** on the site, so the site's checks still apply. Editing the row directly in the console also works, but nothing is checked there.
- **Remove spam or an unwanted entry:** select the row → **Actions → Delete items**.
- **Unlock a home after wrong codes:** delete the `attempts`, `attemptWindowStart` and `strikes` values on that row.

## Google Maps key

The map uses Google Maps when the Amplify environment variable `VITE_GOOGLE_MAPS_API_KEY` is set. Without it, or if Google rejects the key, the site falls back to Esri maps automatically.

1. https://console.cloud.google.com → create a project, e.g. `halloween-map`, and link a billing account. Google requires billing, but 10,000 map loads a month are free.
2. **APIs & Services → Library → Maps JavaScript API → Enable**.
3. **APIs & Services → Credentials → Create credentials → API key**, then edit the key:
   - **Application restrictions:** Websites → add `https://main.<app-id>.amplifyapp.com/*`
   - **API restrictions:** Restrict key → only **Maps JavaScript API**
   - For the **Print** page's map image, also enable **Maps Static API** (APIs & Services → Library) and tick it in the key's API restrictions. Without it, the print page uses an Esri image instead.
4. Amplify → Hosting → Environment variables → add `VITE_GOOGLE_MAPS_API_KEY` = the key → **Redeploy this version**.

The key ends up inside the web page (every Google Maps site works this way). The website restriction is what stops others from using it.

## Operations runbook

Commands use the AWS CLI with your admin profile; set `TABLE=halloween-map-entries-main` first.

**Check the release (before sending the link, and after any redeploy):**
```bash
python3 scripts/smoke_test.py https://main.<app-id>.amplifyapp.com
```
It asks for the group code without showing it. It checks headers, assets, map tiles and every API rule against the real site, and creates and deletes test entries. Entry C (the lockout test) can't be deleted through the site, so the script prints the command that removes it.

**Rotate the group code** (never use `31OCT`, which is in this repository's history):
1. Amplify → Hosting → Environment variables → edit `GROUP_CODE` → Save.
2. Deployments → **Redeploy this version**, about 10 minutes.
3. Phones that saved the old code are asked for the new one automatically.

The code is never written to Git, and no project code prints it. After a rebuild, open the build log and search for the code to confirm it isn't there.

**Remove spam in bulk.** Preview first; nothing is deleted by this step:
```bash
SINCE=2026-10-31T15:00:00Z   # rows created after this time (UTC)
aws dynamodb scan --table-name $TABLE --filter-expression "createdAt > :t" \
  --expression-attribute-values "{\":t\":{\"S\":\"$SINCE\"}}" \
  --projection-expression "id, createdAt, names, apartment" --output table
```
If the preview lists only spam, delete those rows:
```bash
aws dynamodb scan --table-name $TABLE --filter-expression "createdAt > :t" \
  --expression-attribute-values "{\":t\":{\"S\":\"$SINCE\"}}" \
  --projection-expression id --query 'Items[].id.S' --output text | tr '\t' '\n' |
while read -r id; do [ -n "$id" ] && aws dynamodb delete-item --table-name $TABLE --key "{\"id\":{\"S\":\"$id\"}}"; done
```
If spam keeps arriving, rotate the group code first.

**Budget alert (once):** Billing and Cost Management → Budgets → Create budget → *Monthly cost budget*, amount `$5`, alert email at 80 %.

**Confirm automatic deletion is on:**
```bash
aws dynamodb describe-time-to-live --table-name $TABLE
# expect: "TimeToLiveStatus": "ENABLED", "AttributeName": "expiresAt"
```
Each row's `expiresAt` should be `1794096000` (2026-11-08 00:00 UTC = 02:00 Nicosia).

## Settings

**Group code:** set in the Amplify console, never in the repository: **Hosting → Environment variables → `GROUP_CODE`**. Case, spaces and dashes are ignored. After changing it, redeploy (**Deployments → Redeploy this version**, or push any commit).

Everything else is in `amplify/settings.ts`; edit, commit and push:

| Setting | Now | Meaning |
|---|---|---|
| `HIDE_AT` | `2026-11-01T00:00:00Z` | When the map empties and closes (02:00 Nicosia) |
| `DELETE_AT` | `2026-11-08T00:00:00Z` | Entries are stamped to be deleted from this time (applies to entries created after the change) |

The event date and time shown on the page are in `src/i18n.ts` (`when`), in both languages.

## After Halloween

DynamoDB deletes the entries automatically from 8 Nov (AWS says typically within a few days of that time). The site itself shows nothing after 1 Nov 02:00. To remove everything at once, delete the app in **Amplify → App settings → General → Delete app**. That also deletes the table.

**Cost:** for a neighbourhood this is almost certainly under $1 in total: AppSync and DynamoDB are pay-per-request, and Amplify Hosting has a free tier.

## Work on it locally

```bash
npm install
npm run demo      # the site with sample homes (group code: DEMO), running the real backend logic in the browser
npm test          # backend tests: the real AppSync resolvers against an in-memory table
npm run lint      # checks the resolvers against AppSync's JavaScript runtime rules
npm run typecheck
```

### How it is built

- `amplify/backend.ts`: the DynamoDB table (pay-per-request, TTL on `expiresAt`) and the AppSync settings.
- `amplify/data/resource.ts`: the GraphQL API, with five operations and a public API key.
- `amplify/data/resolvers/`: AppSync JavaScript resolvers, with all rules enforced server-side:
  - `listPins`: locations for everyone; details only with the group code; edit codes are never returned.
  - `createEntry`: checks the group code, consent, map area and text lengths; generates the edit code.
  - `getEntryForEdit`, `updateEntry`, `deleteEntry`: each runs `loadEntry` → `countAttempt` → the operation. The attempt is counted with a conditional write *before* the code is compared, so even parallel requests get at most 5 tries per window; repeated lockouts double the window. Without the group code, `listPins` returns placeholder ids, so outsiders can't target entries.
- `src/`: React + Leaflet front end with OpenStreetMap tiles.
- `customHttp.yml`: security headers (Content-Security-Policy, noindex, `strict-origin-when-cross-origin` referrer, which OpenStreetMap's tile policy needs).
- `devsim/`: the in-memory AppSync/DynamoDB stand-in used by `npm run demo` and the tests. It never ships in the real site.

Map area: a 1.5 km × 1.5 km box centred on 35.0757663 N, 33.3131540 E. Its edges are 750 m geodesic offsets: S 35.0690060, N 35.0825266, W 33.3049307, E 33.3213773.
