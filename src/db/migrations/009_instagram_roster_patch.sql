DELETE FROM instagram_accounts WHERE username = 'alwaysangiee';

INSERT INTO instagram_accounts (guild_id, username)
SELECT DISTINCT guild_id, 'iadonis'
FROM instagram_accounts
ON CONFLICT (guild_id, username) DO NOTHING;