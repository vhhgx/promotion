import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 3456);

function isListening(host, port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

const children = [];
let shuttingDown = false;

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

const backendUp = await isListening(HOST, PORT);
if (backendUp) {
  console.log(`ℹ️ 检测到后端服务已在 http://${HOST}:${PORT} 运行，将直接复用。`);
} else {
  const api = spawn(process.execPath, [path.join(ROOT, 'server.mjs')], {
    cwd: ROOT,
    env: { ...process.env, HOST, PORT: String(PORT) },
    stdio: 'inherit',
  });
  children.push(api);
  api.on('exit', (code) => {
    if (!shuttingDown) shutdown(code ?? 1);
  });
}

const viteBin = path.join(
  ROOT,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'vite.cmd' : 'vite',
);
const vite = spawn(viteBin, process.argv.slice(2), {
  cwd: ROOT,
  env: process.env,
  stdio: 'inherit',
});
children.push(vite);
vite.on('exit', (code) => shutdown(code ?? 0));
