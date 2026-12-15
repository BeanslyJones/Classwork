// AMANN ASSAULT - build 78 (step 3E): an in-memory WIRE TRANSPORT for TESTS ONLY. [OURS - gap-fill]
// It stands in for the WebSocket transport (a later build; no websocket dependency is added here). It is the other half of the contract
// gateway.js expects from any transport:
//
//   transport.onConnect(handler)        handler(conn) runs once per client that connects
//   conn.token                          what the client presented at connect (a real transport reads it from the upgrade request)
//   conn.id                             a transport-unique id for the connection
//   conn.send(frame)                    server to client: one plain JSON-safe object
//   conn.onMessage(cb)                  client to server: cb(message) for each message
//   conn.onClose(cb)                    cb(reason) when the client goes away (or the server closes it)
//   conn.close(reason)                  server closes the connection
//   transport.close()                   stop accepting; close every open connection
//
// Messages are copied through JSON both ways (like a wire) and delivered on a later microtask, so a test sees the same asynchrony
// a socket would give. The client handle returned by connect() keeps everything it received in `received`.
//   const t = createMemoryTransport();  gateway.start()  (it calls t.onConnect)
//   const c = t.connect({ token: 'alice' });  c.send({ type: 'input', ... });  c.received;  c.closed; c.closeReason;  c.close();
'use strict';

const copy = x => JSON.parse(JSON.stringify(x));
const later = fn => queueMicrotask(fn);

function createMemoryTransport() {
  let handler = null, seq = 0, closed = false;
  const open = new Set();

  function connect(o) {
    o = o || {};
    const id = 'mem-' + (++seq);
    const clientListeners = [];
    const client = { id, token: o.token, received: [], closed: false, closeReason: null,
      onReceive(cb) { clientListeners.push(cb); },
      send(msg) { if (client.closed) return; const m = copy(msg); later(() => { if (!server.closed && server.messageCb) server.messageCb(m); }); },
      close(reason) { client.hangUp(reason === undefined ? 'client-closed' : reason); },
    };
    const server = { id, token: o.token, closed: false, messageCb: null, closeCb: null };
    const conn = {
      id, token: o.token,
      send(frame) {
        if (server.closed) throw new Error('connection closed');
        const m = copy(frame);
        later(() => { if (client.closed) return; client.received.push(m); for (const cb of clientListeners) cb(m); });
      },
      onMessage(cb) { server.messageCb = cb; },
      onClose(cb) { server.closeCb = cb; },
      close(reason) {
        if (server.closed) return;
        server.closed = true; open.delete(client);
        later(() => { client.closed = true; client.closeReason = reason === undefined ? null : reason; });
        if (server.closeCb) { const cb = server.closeCb; server.closeCb = null; cb(reason === undefined ? null : reason); }
      },
    };
    client.hangUp = reason => { // the client side going away: the server hears onClose
      if (client.closed) return;
      client.closed = true; client.closeReason = reason; open.delete(client);
      if (!server.closed) { server.closed = true; if (server.closeCb) { const cb = server.closeCb; server.closeCb = null; cb(reason); } }
    };
    if (closed || !handler) { client.closed = true; client.closeReason = 'no-server'; return client; }
    open.add(client);
    later(() => handler(conn));
    return client;
  }

  return {
    onConnect(h) { handler = h; },
    connect,
    openCount: () => open.size,
    close() { closed = true; handler = null; for (const c of [...open]) c.hangUp('transport-closed'); open.clear(); },
  };
}

module.exports = { createMemoryTransport };
