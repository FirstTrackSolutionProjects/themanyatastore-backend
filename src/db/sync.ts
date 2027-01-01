import { connectDatabase, sequelize } from '../config/database';
import '../models';

async function runSync() {
  await connectDatabase();
  const force = process.argv.includes('--force');
  const alter = !force && process.argv.includes('--alter');
  await sequelize.sync({ force, alter });
  console.log(`Sequelize sync completed (force=${force}, alter=${alter}).`);
  await sequelize.close();
}

runSync().catch((err) => {
  console.error('Database sync failed:', err);
  process.exit(1);
});
