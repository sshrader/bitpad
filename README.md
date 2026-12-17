# RunePad

A Solana launchpad on Raydium LaunchLab where every holder of a coin gets their own rune stone.

Each wallet has one rune stone in each coin, worked out from the two addresses. The coin decides the kind of rune (a single Elder Futhark rune, a bindrune or a rune stave), its glow and the sky, so its holders look like one clan; the wallet decides the runes and the stone. The creator's stone wears a crown and the ten biggest holders get a gold frame. Nothing is stored or minted: the same pair always draws the same picture. Four runes that hate groups have taken up (Othala, Sowilo, Tiwaz, Algiz) are not used.

These are pictures on the site. They have no connection to the Bitcoin Runes protocol.

## Run

    npm install
    npm run build    # bundles the browser side of the launch
    npm start        # http://localhost:3000
    npm test

Needs Node 20 or newer. With no coins yet, a practice coin with made-up holders is shown.

## Pages

| Address | What it shows |
|---|---|
| `/` | Coins, the launch form, creator fees and wallet search |
| `/c/<CA>` | Every holder's rune stone, and yours |
| `/admin` | Add, feature or remove coins; create and claim the LaunchLab platform |
| `/art/<CA>.svg` | A coin's badge |
| `/art/<CA>/<wallet>.svg` | One wallet's rune stone in that coin |

## Deploy on Railway

Attach a **volume** to the service (for example mounted at `/data`). Without one, coins and uploaded pictures are lost on every redeploy.

| Variable | Value |
|---|---|
| `ADMIN_TOKEN` | A long password for `/admin` |
| `PUBLIC_URL` | The site's address, e.g. `https://runepad.example`. Written into each new coin's metadata, so set it before launching |
| `LAUNCH_CLUSTER` | `devnet` to test (the default), `mainnet` to go live |
| `DEVNET_RPC_URL` | A private devnet RPC |
| `RPC_URL` | A private mainnet RPC that can list token accounts (Helius does). Needed for mainnet |
| `DEVNET_PLATFORM_ID` | Your devnet platform, once created |
| `PLATFORM_ID` | Your mainnet platform, once created |

Optional: `TEAM_BUY=on` (see Team launch), `SITE_NAME`, `EXCLUDE_WALLETS` (comma separated, left out of holder lists), `BLOCKED_WORDS`, `LAUNCH=off`, `HOLDER_POLL_SECONDS`, `MAX_COINS`, `MAX_HOLDERS`, `MARKET=off`, `CLUSTER` (network assumed for coins added on `/admin`), `TOKEN_CA` with `TOKEN_NAME`, `TOKEN_SYMBOL` and `MIN_HOLD`.

## Team launch

With `TEAM_BUY=on`, `/admin` has a **Team launch** section: up to 3 wallets made in the browser buy right after a launch made there.

| Limit | Value |
|---|---|
| Wallets | 3 |
| Each wallet's buy, once per coin | 0.5 SOL |
| All team buys | 1.5 SOL |
| Creator's own first buy | 2 SOL |
| No team buy once the creator and team hold | 12% of supply |

The wallet addresses are registered with the site before they can be funded. Coin pages label them **Team**, show the creator and team share, and leave them out of the holder count. The labels need the volume. The limits are enforced by the page, not by the chain.

With **Buy with the team wallets** ticked (the default), a launch there does not start until the wallets are funded, and the buys run by themselves once the coin exists, retrying if the network turns one away. Launches from the public page never trigger them.

Keys stay in the browser: save the keys file before funding. On devnet they also survive a reload of the tab; on mainnet load the file again. Buys follow the launch in separate transactions, so others can buy in between. There is no same-slot (Jito) mode.

## Your LaunchLab platform

Without a platform of its own the site launches on Raydium's and earns no platform fee. On `/admin`, choose the network, connect the wallet that should own the platform and press **Create platform**, then put the address it shows in `PLATFORM_ID` (devnet: `DEVNET_PLATFORM_ID`). A wallet can own only one platform per network, so use one that has none. Set `PUBLIC_URL` first: the site's address and icon are stored with the platform.

## Files

| File | What it does |
|---|---|
| `server.js` | Web server, coin list and admin |
| `public/art.js` | The rune stones |
| `client/team.js`, `public/team.js` | Team launch |
| `world/launchpad.js` | Launcher sign-in, hosted coin details, checking launches |
| `world/chain-holders.js` | Holders, read from Solana |
| `world/market.js` | Market caps |
| `client/` | Browser side of the launch and fee claims, bundled by `npm run build` |
| `public/` | The pages |

The server holds no keys and never signs or sends anything.
