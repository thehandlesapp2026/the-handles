/**
 * Wireless-ADB-safe Android runner.
 * Gradle's installDebug often fails with InstallException: EOF when pushing
 * large debug APKs over wireless debugging. This builds, then installs via
 * adb push + pm install, which is reliable on the same link.
 */
const {spawnSync, execSync} = require('child_process');
const fs = require('fs');
const path = require('path');
const net = require('net');

const root = path.resolve(__dirname, '..');
const androidDir = path.join(root, 'android');
const apkPath = path.join(
  androidDir,
  'app',
  'build',
  'outputs',
  'apk',
  'debug',
  'app-debug.apk',
);
const packageId = 'com.hingeapp';
const activity = 'com.hingeapp.MainActivity';
const remoteApk = '/data/local/tmp/hingeapp-debug.apk';
const metroPort = process.env.RCT_METRO_PORT || '8081';

function run(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, {
    cwd: opts.cwd || root,
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });
  if (result.status !== 0 && !opts.allowFail) {
    process.exit(result.status || 1);
  }
  return result;
}

function adb(args, opts = {}) {
  return run('adb', args, opts);
}

function getDeviceSerial() {
  const out = execSync('adb devices', {encoding: 'utf8'});
  const lines = out
    .split(/\r?\n/)
    .slice(1)
    .map(l => l.trim())
    .filter(l => l && l.endsWith('\tdevice'));
  if (!lines.length) {
    console.error(
      'No Android device online. Connect USB or Wireless debugging, then retry.',
    );
    process.exit(1);
  }
  return lines[0].split('\t')[0];
}

function portInUse(port) {
  return new Promise(resolve => {
    const server = net.createServer();
    server.once('error', () => resolve(true));
    server.once('listening', () => {
      server.close(() => resolve(false));
    });
    server.listen(port, '127.0.0.1');
  });
}

async function ensureMetro() {
  const busy = await portInUse(Number(metroPort));
  if (busy) {
    console.log(`Metro already running on ${metroPort}`);
    return;
  }
  console.log(`Starting Metro on ${metroPort}...`);
  const child = require('child_process').spawn(
    'npx',
    ['react-native', 'start', '--port', metroPort],
    {
      cwd: root,
      stdio: 'ignore',
      shell: true,
      detached: true,
      env: process.env,
    },
  );
  child.unref();
  // Give Metro a moment to bind
  await new Promise(r => setTimeout(r, 2500));
}

async function main() {
  const serial = getDeviceSerial();
  console.log(`Device: ${serial}`);

  const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
  console.log('Building debug APK (arm64-v8a)...');
  run(gradlew, ['app:assembleDebug', '-PreactNativeArchitectures=arm64-v8a'], {
    cwd: androidDir,
  });

  if (!fs.existsSync(apkPath)) {
    console.error(`APK not found at ${apkPath}`);
    process.exit(1);
  }

  console.log('Installing via adb push + pm install (wireless-safe)...');
  adb(['-s', serial, 'shell', 'rm', '-f', remoteApk], {allowFail: true});
  adb(['-s', serial, 'push', apkPath, remoteApk]);
  const install = spawnSync(
    'adb',
    ['-s', serial, 'shell', 'pm', 'install', '-r', '-t', '-g', remoteApk],
    {encoding: 'utf8', shell: true},
  );
  process.stdout.write(install.stdout || '');
  process.stderr.write(install.stderr || '');
  if (install.status !== 0 || !String(install.stdout || '').includes('Success')) {
    console.error('pm install failed; retrying with adb install --no-streaming...');
    adb(['-s', serial, 'install', '-r', '-t', '--no-streaming', apkPath]);
  }
  adb(['-s', serial, 'shell', 'rm', '-f', remoteApk], {allowFail: true});

  console.log(`Setting up Metro port reverse (${metroPort})...`);
  adb(['-s', serial, 'reverse', `tcp:${metroPort}`, `tcp:${metroPort}`], {
    allowFail: true,
  });
  // API: phone 127.0.0.1:4000 -> host :4000 (avoids Windows Firewall / CORS LAN blocks)
  console.log('Setting up API port reverse (4000)...');
  adb(['-s', serial, 'reverse', 'tcp:4000', 'tcp:4000'], {
    allowFail: true,
  });


  await ensureMetro();

  console.log('Launching app...');
  adb([
    '-s',
    serial,
    'shell',
    'am',
    'start',
    '-n',
    `${packageId}/${activity}`,
  ]);
  console.log('Done. App installed and launched.');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
