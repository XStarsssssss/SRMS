import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';

config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });

// A separate port lets students compare both implementations side by side.
export const port = Number(process.env.PORT2 ?? 3001);
export const studentDataFile = fileURLToPath(new URL('../data/students.json', import.meta.url));

if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT2 must be an integer from 1 to 65535.');
}
