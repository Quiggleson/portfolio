// Builds and deploys the dev site (dev.quiggleson.com) as its own Worker, "portfolio-dev".
// NEXT_PUBLIC_SITE_ENV=dev is baked into this build: it marks the nav with "dev" and keeps the
// pages out of search results. Production (`npm run deploy`) is built without it.

import { execSync } from 'node:child_process';

const env = { ...process.env, NEXT_PUBLIC_SITE_ENV: 'dev' };
const run = (cmd) => execSync(cmd, { stdio: 'inherit', env });

run('npx opennextjs-cloudflare build --env dev');
run('npx opennextjs-cloudflare deploy --env dev');
