import { $ } from 'bun';
import { join } from 'path';
import { mkdirSync, existsSync } from 'fs';

const rootDir = import.meta.dir;
const publicDir = join(rootDir, 'public');
const assetsDir = join(publicDir, 'assets');
const dataDir = join(rootDir, 'data');

// Ensure directories exist
if (!existsSync(publicDir)) mkdirSync(publicDir, { recursive: true });
if (!existsSync(assetsDir)) mkdirSync(assetsDir, { recursive: true });
if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });

console.log('📦 Building frontend...');

// Bundle React app with Bun's bundler
const result = await Bun.build({
  entrypoints: [join(rootDir, 'src/client/index.tsx')],
  outdir: assetsDir,
  naming: '[name].[ext]',
  minify: true,
  target: 'browser',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

if (!result.success) {
  console.error('❌ Build failed:');
  for (const log of result.logs) {
    console.error(log);
  }
  process.exit(1);
}

console.log('✅ JS bundle built');

// Build CSS with Tailwind
console.log('🎨 Building CSS...');
await $`bunx @tailwindcss/cli -i src/client/styles.css -o public/assets/styles.css --minify`;
console.log('✅ CSS built');

// Create index.html
const indexHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TaskFlow — Gerenciador de Tarefas</title>
  <link rel="stylesheet" href="/assets/styles.css" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet" />
</head>
<body>
  <div id="root"></div>
  <script src="/assets/index.js"></script>
</body>
</html>`;

await Bun.write(join(publicDir, 'index.html'), indexHtml);
console.log('✅ index.html created');
console.log('🎉 Build complete!');
