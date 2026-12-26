// Serves the finished build to the browser tests.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const FOLDER = '/digital-bequest';
const types = {
	'.html': 'text/html',
	'.js': 'text/javascript',
	'.css': 'text/css',
	'.wasm': 'application/wasm',
	'.svg': 'image/svg+xml',
	'.woff2': 'font/woff2'
};

createServer(async (request, response) => {
	const { pathname } = new URL(request.url, 'http://localhost');
	const path = normalize(pathname.replace(FOLDER, ''));
	try {
		const body = await readFile(join('docs', path === '/' ? 'index.html' : path));
		response.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(body);
	} catch {
		response.writeHead(404).end();
	}
}).listen(4173);
