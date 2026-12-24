import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

const localEnv = new URL('../.env.local', import.meta.url);
if (existsSync(localEnv)) loadEnvFile(localEnv);
