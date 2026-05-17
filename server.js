// Zero-dependency Node.js server using only built-in modules.
// Serves static files (index.html, styles.css, script.js) and a small JSON API
// backed by SQLite via the built-in `node:sqlite` module (Node 22+).

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const contactsDb = require('./db');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css':  'text/css; charset=utf-8',
    '.js':   'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg':  'image/svg+xml',
    '.png':  'image/png',
    '.jpg':  'image/jpeg',
    '.ico':  'image/x-icon',
};

// ---------- helpers ----------

function sendJson(res, status, body) {
    const data = JSON.stringify(body);
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(data),
    });
    res.end(data);
}

function readJsonBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > 1e6) { // 1 MB cap
                reject(new Error('Payload too large'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => {
            const raw = Buffer.concat(chunks).toString('utf8');
            if (!raw) return resolve({});
            try { resolve(JSON.parse(raw)); }
            catch { reject(new Error('Invalid JSON')); }
        });
        req.on('error', reject);
    });
}

function serveStatic(req, res) {
    let urlPath = decodeURIComponent(req.url.split('?')[0]);
    if (urlPath === '/' || urlPath === '') urlPath = '/index.html';

    // Prevent path traversal
    const safePath = path
        .normalize(urlPath)
        .replace(/^(\.\.[\/\\])+/, '');
    const filePath = path.join(PUBLIC_DIR, safePath);

    if (!filePath.startsWith(PUBLIC_DIR)) {
        return sendJson(res, 403, { error: 'Forbidden' });
    }

    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            return sendJson(res, 404, { error: 'Not Found' });
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
            'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
            'Content-Length': stats.size,
        });
        fs.createReadStream(filePath).pipe(res);
    });
}

// ---------- API handlers ----------

async function handleApi(req, res, url) {
    // POST /api/contacts
    if (req.method === 'POST' && url.pathname === '/api/contacts') {
        let body;
        try { body = await readJsonBody(req); }
        catch (e) { return sendJson(res, 400, { error: e.message }); }

        const { name, email, message } = body || {};

        if (!name || !email || !message) {
            return sendJson(res, 400, {
                error: 'name, email and message are required',
            });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return sendJson(res, 400, { error: 'Invalid email address' });
        }
        if (name.length > 100 || email.length > 255 || message.length > 2000) {
            return sendJson(res, 400, { error: 'One or more fields are too long' });
        }

        try {
            const contact = contactsDb.addContact({
                name: String(name).trim(),
                email: String(email).trim().toLowerCase(),
                message: String(message).trim(),
            });
            return sendJson(res, 201, { success: true, contact });
        } catch (err) {
            console.error('Insert error:', err);
            return sendJson(res, 500, { error: 'Failed to save contact' });
        }
    }

    // GET /api/contacts
    if (req.method === 'GET' && url.pathname === '/api/contacts') {
        const contacts = contactsDb.getContacts();
        return sendJson(res, 200, { total: contacts.length, contacts });
    }

    // DELETE /api/contacts/:id
    const deleteMatch = url.pathname.match(/^\/api\/contacts\/(\d+)$/);
    if (req.method === 'DELETE' && deleteMatch) {
        const id = Number(deleteMatch[1]);
        const result = contactsDb.deleteContact(id);
        if (result.changes === 0) {
            return sendJson(res, 404, { error: 'Contact not found' });
        }
        return sendJson(res, 200, { success: true });
    }

    // GET /api/health
    if (req.method === 'GET' && url.pathname === '/api/health') {
        return sendJson(res, 200, {
            status: 'ok',
            contacts: contactsDb.countContacts(),
        });
    }

    return sendJson(res, 404, { error: 'Not Found' });
}

// ---------- server ----------

const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (url.pathname.startsWith('/api/')) {
        handleApi(req, res, url).catch((err) => {
            console.error('API error:', err);
            sendJson(res, 500, { error: 'Internal Server Error' });
        });
        return;
    }

    if (req.method === 'GET') {
        return serveStatic(req, res);
    }

    sendJson(res, 405, { error: 'Method Not Allowed' });
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Total contacts in DB: ${contactsDb.countContacts()}`);
});
