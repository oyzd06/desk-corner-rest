/**
 * 一键打包 Windows 安装包（自动配置国内镜像，规避 GitHub 下载慢）
 * 用法：node scripts/build-installer.js [--dir] [--ia32]
 */
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const ebArgs = ['electron-builder', '--win', '--x64'];
if (args.includes('--dir')) ebArgs.push('--dir');
if (args.includes('--ia32')) { ebArgs.push('--ia32'); }

const env = {
  ...process.env,
  ELECTRON_MIRROR: process.env.ELECTRON_MIRROR || 'https://npmmirror.com/mirrors/electron/',
  ELECTRON_BUILDER_BINARIES_MIRROR: process.env.ELECTRON_BUILDER_BINARIES_MIRROR || 'https://npmmirror.com/mirrors/electron-builder-binaries/',
};

console.log('[build] 使用镜像：', env.ELECTRON_MIRROR);
console.log('[build] 命令：npx', ebArgs.join(' '));

const cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const res = spawnSync(cmd, ebArgs, { cwd: root, env, stdio: 'inherit', shell: process.platform === 'win32' });
process.exit(res.status == null ? 1 : res.status);
