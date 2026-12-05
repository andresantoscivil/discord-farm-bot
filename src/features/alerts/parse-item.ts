import { type AttentionItem, attentionItemSchema } from '../../hive/schemas.js';

export function parseHiveItem(hiveJson: string): AttentionItem | undefined {
  try {
    return attentionItemSchema.parse(JSON.parse(hiveJson));
  } catch {
    return undefined;
  }
}