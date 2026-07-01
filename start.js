const { spawn } = require('child_process');
const path = require('path');

const root = __dirname;
const backendDir = path.join(root, 'backend');
const frontendDir = path.join(root, 'frontend');

const backend = spawn('npm', ['run', 'start'], {
  cwd: backendDir,
  shell: true,
  stdio: 'inherit',
  env: { ...process.env, SKIP_LOGIN_RATE_LIMIT: 'true' },
});

const frontend = spawn('npm', ['start'], {
  cwd: frontendDir,
  shell: true,
  stdio: 'inherit',
  env: { ...process.env, SKIP_LOGIN_RATE_LIMIT: 'true' },
});

backend.on('exit', (code) => {
  if (code !== 0) {
    console.error(`Backend exited with code ${code}`);
  }
  frontend.kill();
  process.exit(code || 0);
});

frontend.on('exit', (code) => {
  if (code !== 0) {
    console.error(`Frontend exited with code ${code}`);
  }
  backend.kill();
  process.exit(code || 0);
});
