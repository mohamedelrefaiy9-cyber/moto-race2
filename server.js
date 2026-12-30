const http = require('http'), fs = require('fs'), path = require('path');
const { WebSocketServer } = require('ws');
const page = path.join(__dirname, 'public', 'index.html');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  fs.createReadStream(page).pipe(res);
});
const wss = new WebSocketServer({ server, maxPayload: 2048 });
let nextId = 1;

wss.on('connection', ws => {
  ws.id = nextId++;
  ws.state = {};
  ws.on('error', () => {});
  ws.on('message', data => {
    try {
      const p = JSON.parse(data);
      if (typeof p.n === 'string') ws.state.n = p.n.slice(0, 14);
      if (typeof p.m === 'string') ws.state.m = p.m.slice(0, 120);
      for (const k of ['d', 'l', 'i']) if (Number.isFinite(p[k])) ws.state[k] = p[k];
      if (typeof p.c === 'boolean') ws.state.c = p.c;
    } catch {}
  });
  ws.send(JSON.stringify({ me: ws.id }));
});

// ابعت حالة كل اللاعبين 7 مرات في الثانية
setInterval(() => {
  const msg = JSON.stringify({ peers: [...wss.clients].map(c => ({ id: c.id, s: c.state })) });
  for (const c of wss.clients) if (c.readyState === 1) c.send(msg);
}, 150);

server.listen(process.env.PORT || 3000, () => console.log('running'));
