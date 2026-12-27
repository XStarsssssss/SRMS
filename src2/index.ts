import { createApp } from './app.ts';
import { port } from './config.ts';

const server = createApp().listen(port, () => {
    console.log(`SRMS jQuery version: http://localhost:${port}/students`);
    console.log(`jQuery examples: http://localhost:${port}/jquery`);
});

process.once('SIGINT', () => server.close());
process.once('SIGTERM', () => server.close());
server.on('error', (error) => {
    console.error(error.message);
    process.exitCode = 1;
});
