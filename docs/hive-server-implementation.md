# Hive server implementation (superseded)

The bot no longer uses custom `GET /api/bot/attention` Bearer routes on the Hive server.

Integration uses the live PhoneHub UI API documented in [needs-attention-api.md](./needs-attention-api.md) and summarized in [hive-contract.md](./hive-contract.md).

**Operator checklist**

1. Create a dedicated PhoneHub account (e.g. `attention-api`) on the hub Automation allow list.
2. Set `HIVE_USERNAME` and `HIVE_PASSWORD` in the bot `.env` (never commit).
3. Run `npm run smoke:hive-api` once to confirm login and `/attention`.
4. Configure `/farm-panel channel` and routing rules using `house` (farm) and `kind` (error type) values from real items.