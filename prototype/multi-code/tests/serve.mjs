// Serves the finished build to the browser tests.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const types = {
	'.html': 'text/html',
	'.js': 'text/javascript',
	'.css': 'text/css',
	'.wasm': 'application/wasm'
};

createServer(async (request, response) => {
	const path = normalize(new URL(request.url, 'http://localhost').pathname);
	try {
		const body = await readFile(join('dist', path === '/' ? 'index.html' : path));
		response.writeHead(200, { 'content-type': types[extname(path)] ?? 'text/html' }).end(body);
	} catch {
		response.writeHead(404).end();
	}
}).listen(4173);
