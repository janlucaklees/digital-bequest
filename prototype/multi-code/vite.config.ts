import { defineConfig } from 'vite';

// Relative paths, so the build works under any address, also in a fork with another name.
export default defineConfig({ base: './', build: { target: 'es2022' } });
