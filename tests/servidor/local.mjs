// O servidor verdadeiro, a correr neste computador para os testes no navegador.
import { createServer } from 'node:http';
import servidor from '../../servidor/copias.js';
import { d1 } from './d1.mjs';
const env = { BD: d1(), ORIGENS: 'http://localhost:4329', MAX_COPIAS: '10000' }, porta = 4330;
createServer(async (q, s) => {
  const partes = []; for await (const p of q) partes.push(p);
  const r = await servidor.fetch(new Request(`http://localhost:${porta}${q.url}`, { method: q.method, headers: q.headers, body: partes.length ? Buffer.concat(partes) : undefined }), env);
  s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer()));
}).listen(porta);
