import app from './app';
import { connectDatabase, sequelize } from './config/database';
import { env } from './config/env';
import './models';

async function startServer() {
  try {
    await connectDatabase();

    if (env.db.autoSync) {
      await sequelize.sync();
      console.log('Sequelize models synchronized with database.');
    }

    const server = app.listen(env.port, () => {
      console.log(`ManyataStore API (${env.nodeEnv}) listening on ${env.baseUrl}`);
    });

    const shutdown = async (signal: string) => {
      console.log(`Received ${signal}, shutting down gracefully...`);
      server.close(async () => {
        await sequelize.close();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

void startServer();
