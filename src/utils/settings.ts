import { SiteSetting } from '../models';

export const DEFAULT_SETTINGS: Array<{
  key: string;
  value: string;
  type: 'string' | 'number' | 'boolean' | 'json';
  description: string;
}> = [
  { key: 'siteName', value: 'Manyatamart', type: 'string', description: 'Store display name' },
  { key: 'announcementText', value: 'Free delivery on orders above ₹499', type: 'string', description: 'Top header announcement banner' },
  { key: 'heroBadge', value: 'Free delivery over ₹499', type: 'string', description: 'Badge above hero heading' },
  { key: 'heroTitle', value: 'Groceries & essentials,', type: 'string', description: 'Main hero heading line 1' },
  { key: 'heroHighlight', value: 'delivered fast.', type: 'string', description: 'Main hero heading gradient line' },
  { key: 'heroSubtitle', value: 'Shop vegetables, dairy, snacks, bakery, personal care and everyday staples from Manyatamart, all at fair prices.', type: 'string', description: 'Hero subtitle copy' },
  { key: 'freeDeliveryThreshold', value: '499', type: 'number', description: 'Order subtotal threshold for free delivery (INR)' },
  { key: 'deliveryFee', value: '40', type: 'number', description: 'Standard delivery fee below threshold (INR)' },
  { key: 'handlingFee', value: '5', type: 'number', description: 'Small handling & packaging fee (INR)' },
  { key: 'defaultEtaMinutes', value: '15', type: 'number', description: 'Default quick-delivery ETA in minutes' },
  { key: 'supportEmail', value: 'support@themanyatastore.com', type: 'string', description: 'Customer support email' },
  { key: 'supportPhone', value: '', type: 'string', description: 'Customer support phone number' },
  { key: 'hideNonGroceryCategories', value: 'false', type: 'boolean', description: 'Hide non-grocery categories on storefront' },
  { key: 'maintenanceMode', value: 'false', type: 'boolean', description: 'Show maintenance notice to visitors' },
];

function parseValue(value: string, type: string): string | number | boolean | unknown {
  if (type === 'number') return Number(value);
  if (type === 'boolean') return value === 'true';
  if (type === 'json') {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
}

export async function getSettingsMap(): Promise<Record<string, unknown>> {
  const rows = await SiteSetting.findAll();
  const map: Record<string, unknown> = {};
  for (const def of DEFAULT_SETTINGS) {
    map[def.key] = parseValue(def.value, def.type);
  }
  for (const row of rows) {
    map[row.key] = parseValue(row.value, row.type);
  }
  return map;
}
