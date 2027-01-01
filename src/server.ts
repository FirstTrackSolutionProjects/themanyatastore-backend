import 'dotenv/config';

import app from './app';
import { BASE_URL, PORT } from './config';

app.listen(PORT, () => {
  console.log(`ManayaStore Backend (TypeScript) running on ${BASE_URL}`);
  console.log(`  - Health:     ${BASE_URL}/api/health`);
  console.log(`  - Products:   ${BASE_URL}/api/products`);
  console.log(`  - Categories: ${BASE_URL}/categories`);
});
