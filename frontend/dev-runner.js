import { spawn } from 'child_process';

const args = process.argv.slice(2);
process.env.ELECTRON_ARGS = JSON.stringify(args);

const child = spawn('npx', ['vite'], {
  stdio: 'inherit',
  env: process.env,
  shell: true
});

child.on('close', (code) => {
  process.exit(code || 0);
});
