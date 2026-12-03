const HIVE_NS = 'hive';

export type ParsedHiveCustomId = {
  namespace: typeof HIVE_NS;
  action: string;
  payload: string;
};

export function parseHiveCustomId(raw: string): ParsedHiveCustomId | null {
  const parts = raw.split(':');
  if (parts.length < 3) return null;
  const [namespace, action, ...rest] = parts;
  if (namespace !== HIVE_NS || !action) return null;
  return {
    namespace: HIVE_NS,
    action,
    payload: rest.join(':'),
  };
}
