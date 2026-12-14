import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

/** Schrijft na het bouwen sw.js met de volledige lijst van bestanden, zodat alles offline klaarstaat. */
const offline = () => ({
  name: 'offline',
  apply: 'build',
  closeBundle() {
    const dist = path.resolve('dist'), hash = createHash('sha256'), lijst = [];
    const bron = fs.readFileSync('src/sw.js', 'utf8');
    for (const f of fs.readdirSync(dist, { recursive: true }).map(String).sort()) {
      const vol = path.join(dist, f), url = f.replaceAll('\\', '/');
      if (!fs.statSync(vol).isFile() || url === 'sw.js') continue;
      hash.update(url).update(fs.readFileSync(vol));
      lijst.push(url === 'index.html' ? './' : url);
    }
    hash.update(bron);
    fs.writeFileSync(path.join(dist, 'sw.js'), bron.replace('__VERSIE__', hash.digest('hex').slice(0, 12)).replace('__BESTANDEN__', JSON.stringify(lijst)));
  },
});

export default defineConfig({
  base: './',
  plugins: [svelte(), offline()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});
