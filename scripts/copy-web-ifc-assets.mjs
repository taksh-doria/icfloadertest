import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const sourceDir = path.join(
  projectRoot,
  'node_modules',
  'three',
  'examples',
  'jsm',
  'loaders',
  'ifc'
);
const targetDir = path.join(projectRoot, 'src', 'assets', 'web-ifc');

const filesToCopy = ['web-ifc-api.js', 'web-ifc.wasm'];

if (!existsSync(targetDir)) {
  mkdirSync(targetDir, { recursive: true });
}

for (const file of filesToCopy) {
  const source = path.join(sourceDir, file);
  const target = path.join(targetDir, file);
  copyFileSync(source, target);
  console.log(`Copied ${file}`);
}
