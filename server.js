const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT) || 3000;
const root = __dirname;
const dataFile = path.join(root, 'rsvps.json');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

function sendJson(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload));
}

async function readBody(request) {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > 20_000) throw new Error('La solicitud es demasiado grande.');
    chunks.push(chunk);
  }

  const rawBody = Buffer.concat(chunks).toString('utf8');
  const contentType = String(request.headers['content-type'] || '');
  return contentType.includes('application/json')
    ? JSON.parse(rawBody)
    : Object.fromEntries(new URLSearchParams(rawBody));
}

async function saveRsvp(request, response) {
  try {
    const body = await readBody(request);
    const name = String(body.name || '').trim();
    const attendance = String(body.attendance || '').trim();
    const guests = Number(body.guests);

    if (!name || !attendance || !Number.isInteger(guests) || guests < 0 || guests > 8) {
      return sendJson(response, 400, { error: 'Revisa los datos del formulario.' });
    }

    let entries = [];
    try {
      entries = JSON.parse(await fs.readFile(dataFile, 'utf8'));
      if (!Array.isArray(entries)) entries = [];
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }

    entries.push({
      name,
      contact: String(body.contact || '').trim(),
      attendance,
      guests,
      registeredAt: new Date().toISOString()
    });

    await fs.writeFile(dataFile, `${JSON.stringify(entries, null, 2)}\n`, 'utf8');
    return sendJson(response, 201, { ok: true });
  } catch (error) {
    const status = error instanceof SyntaxError ? 400 : 500;
    return sendJson(response, status, { error: status === 400 ? 'Solicitud inválida.' : 'No fue posible guardar la respuesta.' });
  }
}

async function serveFile(request, response) {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  const requestedPath = pathname === '/' ? 'index.html' : pathname.slice(1);
  const filePath = path.resolve(root, requestedPath);

  if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
    return sendJson(response, 403, { error: 'Ruta no permitida.' });
  }

  try {
    const content = await fs.readFile(filePath);
    response.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    response.end(content);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EISDIR') {
      return sendJson(response, 404, { error: 'Archivo no encontrado.' });
    }
    return sendJson(response, 500, { error: 'Error interno del servidor.' });
  }
}

const server = http.createServer(async (request, response) => {
  if (request.method === 'POST' && (request.url === '/api/rsvp' || request.url === '/')) {
    return saveRsvp(request, response);
  }

  if (request.method === 'GET' || request.method === 'HEAD') {
    return serveFile(request, response);
  }

  return sendJson(response, 405, { error: 'Método no permitido.' });
});

server.listen(port, host, () => {
  console.log(`Invitación disponible en http://${host}:${port}`);
});
