import { spawn } from 'node:child_process';
import { access, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const native = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const project = join(native, 'android');
const generated = join(project, 'app', 'build', 'generated', 'portableAssets');

async function sync() {
  const config = await readFile(join(native, 'capacitor.config.json'), 'utf8');
  const webDir = resolve(native, JSON.parse(config).webDir);
  await access(join(webDir, 'index.html'));
  await mkdir(generated, { recursive: true });
  const webOutput = join(generated, 'public');
  await rm(webOutput, { recursive: true, force: true });
  await cp(webDir, webOutput, { recursive: true });
  await writeFile(join(generated, 'capacitor.config.json'), config);
  // No Cordova or extra native plugins are registered in this app.
  await writeFile(join(generated, 'capacitor.plugins.json'), '[]\n');
  await writeFile(join(webOutput, 'cordova.js'), '');
  await writeFile(join(webOutput, 'cordova_plugins.js'), '');
}

function openStudio() {
  const override = process.env.CAPACITOR_ANDROID_STUDIO_PATH;
  let executable = override;
  let args = [project];
  if (!executable) {
    if (process.platform === 'darwin') {
      executable = 'open';
      args = ['-a', 'Android Studio', project];
    } else if (process.platform === 'win32') {
      executable = join(process.env.ProgramFiles || 'C:\\Program Files', 'Android', 'Android Studio', 'bin', 'studio64.exe');
    } else {
      executable = 'studio';
    }
  }
  const studio = spawn(executable, args, { detached: true, stdio: 'ignore' });
  studio.on('error', (error) => {
    console.error('Cannot launch Android Studio. Set CAPACITOR_ANDROID_STUDIO_PATH to its executable.', error.message);
    process.exitCode = 1;
  });
  studio.unref();
}

switch (process.argv[2]) {
  case 'sync': await sync(); break;
  case 'open': openStudio(); break;
  default: throw new Error('Use sync or open.');
}
