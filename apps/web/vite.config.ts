import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Everything (JS + CSS) is inlined into dist/index.html, so it runs from a double-click with no server and no internet.
export default defineConfig({ base: './', plugins: [react(), viteSingleFile()] });
