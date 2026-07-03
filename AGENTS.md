# AGENTS.md — Bot Free Tunnel (`botfreetunnlel`)

## Quick start

```bash
npm install
# edit .env with real values (see below)
npm start              # node index.js
npm test               # jest --coverage
```

## Project structure

- `index.js` — entrypoint: starts Telegram bot (polling), syncs SQLite with `{ alter: true }`, schedules cron
- `Hendler/` — 3 files for text commands, message events, callback queries (note: deliberate misspelling)
- `module/` — utilities: session, broadcast, account CRUD, validation, stats, cleanup
- `model/` — Sequelize models: `User` (premium/referral/balance), `Server` (name/baseUrl/port/expiries/prices), `Account` (type/exp/detail)
- `config/db.js` — SQLite via Sequelize (no logging)
- `storage.json` — in-memory session state persisted to disk (`userStep`, `userData`, `lastMesage_id`, `cooldown`)
- `api-doc.md` — external SCT API Server reference (SSH/Vmess/VLESS/Trojan/Shadowsocks endpoints the bot proxies to)

## Tests

- Jest with coverage, 5 test files under `module/__tests__/`
- All module files can be tested in isolation (model mocks via `jest.mock()`)
- No linting, typechecking, or CI configured.

## Owner commands

| Command | Action |
|---|---|
| `/admin` | Show all admin commands |
| `/ownerp` | Opens owner panel (upload account, broadcast) |
| `/statistik` | Show user stats |
| `/addprem <userId> <days>` | Grant premium |
| `/getdata` | Export all users as JSON file |
| `/addserver <name> <url> <port>` | Add premium server |
| `/delserver <id>` | Delete premium server |
| `/listservers` | List all premium servers |
| `/setexpiry <id> <days>` | Set expiry options (comma-separated, e.g. `7,14,30`) |
| `/setprice <id> <days> <amount>` | Set price for a given expiry on a server |
| `/addsaldo <userId> <amount>` | Manually add user balance |

## Quirks

- Directory is named `Hendler/` (not `Handler/`) — intentional.
- Bot uses **polling** (not webhooks).
- `db.sync({ alter: true })` on every startup — model changes auto-apply.
- Free accounts have a 24h cooldown per user per type (SSH/V2RAY), tracked in `storage.json` under `cooldown`.
- Premium accounts are created via admin-managed `Server` entries (baseUrl+port per server), with user-input username and admin-configurable expiry options stored on each Server model.
- Free accounts fetch from `baseUrlfree` env var, with local SQLite fallback if API fails.
- Expired premium checked every 30s; expired accounts cleaned daily at 23:35 Asia/Jakarta.
- `storage.json` is committed with real chat data — be careful not to expose sensitive user IDs.
- `.env` is committed with live keys — known security issue; do not push real secrets.
- Top-up via QRIS (adijayavpn API) from main menu button "💰 Top Up". Nominals: 5k, 10k, 25k, 50k, 100k IDR.
- Referral reward: +30 days premium per 5 referrals (tracked via `referral_count` / `referral_rewarded`).

## Premium account creation flow

user selects server → account type → expiry → inputs username (+ password for SSH). Balance deducted per account based on admin-configured prices on Server model.

## Environment variables (`.env`)

```
api=         Telegram bot token
OWNER=       Admin Telegram user ID(s), comma-separated
baseUrl=     Premium API server (e.g. http://localhost)
baseUrlfree= Free API server (e.g. http://localhost)
port=3000
payApi=      Payment gateway API key
```
