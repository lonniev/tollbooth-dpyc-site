import assert from 'node:assert/strict';
import test from 'node:test';
import { AUTHORITY_MCP, adminMcpProxy, proofProxyAllows } from '../functions/mcp.js';

async function readBody(body) {
  if (typeof body === 'string') return body;
  if (body) return new Response(body).text();
  return '';
}

function proxy() {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, body: await readBody(init?.body) });
    return new Response('upstream', { status: 200, headers: { 'content-type': 'text/plain' } });
  };
  return { calls, onRequest: adminMcpProxy(fetchImpl) };
}

function post(onRequest, body) {
  return onRequest({
    request: new Request('https://tollbooth-dpyc.com/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body,
    }),
  });
}

function call(name) {
  return JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: {} } });
}

test('the proof proxy allows the handshake and the three proof tools only', () => {
  assert.equal(proofProxyAllows(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })), true);
  assert.equal(proofProxyAllows(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })), true);
  assert.equal(proofProxyAllows(call('authority_request_npub_proof')), true);
  assert.equal(proofProxyAllows(call('authority_receive_npub_proof')), true);
  assert.equal(proofProxyAllows(call('authority_check_proof_status')), true);
  assert.equal(proofProxyAllows(call('authority_certify_operator')), false);
  assert.equal(proofProxyAllows(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })), false);
  assert.equal(proofProxyAllows('not json'), false);
  assert.equal(proofProxyAllows(JSON.stringify([call('authority_check_proof_status')])), false);
});

test('allowed proof tools are forwarded and other tools get 403', async () => {
  const { calls, onRequest } = proxy();
  for (const name of ['authority_request_npub_proof', 'authority_receive_npub_proof', 'authority_check_proof_status']) {
    calls.length = 0;
    const body = call(name);
    const response = await post(onRequest, body);
    assert.equal(response.status, 200, name);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, AUTHORITY_MCP);
    assert.equal(calls[0].body, body);
  }

  calls.length = 0;
  const refused = await post(onRequest, call('authority_oracle_about'));
  assert.equal(refused.status, 403);
  assert.match((await refused.json()).error, /npub proof/);
  assert.equal(calls.length, 0);

  const listed = await post(onRequest, JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }));
  assert.equal(listed.status, 403);
  assert.equal(calls.length, 0);

  const handshake = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  const init = await post(onRequest, handshake);
  assert.equal(init.status, 200);
  assert.equal(calls[0].body, handshake);

  const opened = await onRequest({ request: new Request('https://tollbooth-dpyc.com/mcp', { method: 'GET' }) });
  assert.equal(opened.status, 200);
  assert.equal(calls.at(-1).url, AUTHORITY_MCP);
});
