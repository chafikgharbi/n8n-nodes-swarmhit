// The trigger's webhook lifecycle and signature check, on the built node with a fake API and a fake n8n context.
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { beforeEach, test } = require('node:test');

const { SwarmhitTrigger } = require('../dist/nodes/SwarmhitTrigger/SwarmhitTrigger.node.js');

const PRODUCTION = 'https://n8n.test/webhook/abc/webhook';
const TEST = 'https://n8n.test/webhook-test/abc/webhook';
const { checkExists, create, delete: remove } = new SwarmhitTrigger().webhookMethods.default;
const { webhook: receive } = new SwarmhitTrigger();

let hooks;
let staticData;
let calls;

beforeEach(() => {
	hooks = new Map();
	staticData = {};
	calls = [];
});

const answer = (statusCode, body) => ({ statusCode, body });

async function api(_credential, { method, url, body }) {
	const path = url.replace('https://swarmhit.test/api/v1', '');
	calls.push(`${method} ${path}`);
	if (path === '/webhooks' && method === 'GET') return answer(200, { data: [...hooks.values()] });
	if (path === '/webhooks') {
		const id = `wh${calls.length}`;
		hooks.set(id, { id, enabled: true, secret: `whsec_${id}`, ...body });
		return answer(200, { data: hooks.get(id) });
	}
	const id = path.split('/')[2];
	if (!hooks.has(id)) return answer(404, { error: { status: 404, message: 'Webhook not found.' } });
	if (method === 'PATCH') hooks.set(id, { ...hooks.get(id), ...body });
	const data = hooks.get(id);
	if (method === 'DELETE') hooks.delete(id);
	return answer(200, { data });
}

const context = (url, extra = {}) => ({
	getNode: () => ({ name: 'Swarmhit Trigger', type: 'swarmhitTrigger' }),
	getNodeWebhookUrl: () => url,
	getWorkflowStaticData: () => staticData,
	getNodeParameter: (name, fallback) => (name === 'events' ? ['message.received'] : fallback),
	getCredentials: async () => ({ baseUrl: 'https://swarmhit.test/api/v1/' }),
	helpers: { httpRequestWithAuthentication: api, returnJsonArray: (json) => [{ json }] },
	...extra,
});

const activate = async (url) => {
	if (!(await checkExists.call(context(url)))) await create.call(context(url));
};

test('activating creates one webhook, activating again reuses it, deactivating deletes it', async () => {
	await activate(PRODUCTION);
	await activate(PRODUCTION);
	assert.equal(hooks.size, 1);
	assert.equal([...hooks.values()][0].url, PRODUCTION);
	assert.equal(await remove.call(context(PRODUCTION)), true);
	assert.equal(hooks.size, 0);
	assert.deepEqual(staticData, { webhooks: {} });
});

test('listening for a test event leaves the production webhook alone', async () => {
	await activate(PRODUCTION);
	const before = structuredClone([...hooks.values()][0]);
	await activate(TEST);
	assert.equal(hooks.size, 2);
	await remove.call(context(TEST));
	assert.deepEqual([...hooks.values()], [before]);
});

test('a webhook Swarmhit disabled is enabled again', async () => {
	await activate(PRODUCTION);
	const [hook] = hooks.values();
	hook.enabled = false;
	await activate(PRODUCTION);
	assert.equal(hooks.get(hook.id).enabled, true);
	assert.equal(hooks.size, 1);
});

test('a new n8n host moves the webhook instead of adding one', async () => {
	await activate(PRODUCTION);
	const moved = PRODUCTION.replace('n8n.test', 'other.test');
	await activate(moved);
	assert.deepEqual(
		[...hooks.values()].map((hook) => hook.url),
		[moved],
	);
});

test('a webhook deleted in Swarmhit is created again, and deleting it twice is fine', async () => {
	await activate(PRODUCTION);
	hooks.clear();
	await activate(PRODUCTION);
	assert.equal(hooks.size, 1);
	hooks.clear();
	assert.equal(await remove.call(context(PRODUCTION)), true);
});

test('a webhook with the same URL is taken over when n8n lost its ID', async () => {
	await activate(PRODUCTION);
	staticData = {};
	await activate(PRODUCTION);
	assert.equal(hooks.size, 1);
});

const deliver = async (event, { secret, mode = 'trigger' } = {}) => {
	const rawBody = Buffer.from(JSON.stringify({ event, data: { text: 'é' } }));
	const key = secret ?? [...hooks.values()][0].secret;
	const signature = createHmac('sha256', key).update(rawBody).digest('hex');
	let status = 200;
	const response = { status: (code) => ((status = code), response), json: () => response };
	const result = await receive.call(
		context(PRODUCTION, {
			getRequestObject: () => ({ rawBody }),
			getHeaderData: () => ({ 'x-swarmhit-signature': signature }),
			getBodyData: () => JSON.parse(rawBody),
			getResponseObject: () => response,
			getMode: () => mode,
		}),
	);
	return { status, runs: !!result.workflowData };
};

test('only a delivery signed with the webhook secret runs the workflow', async () => {
	await activate(PRODUCTION);
	assert.deepEqual(await deliver('message.received'), { status: 200, runs: true });
	assert.deepEqual(await deliver('message.received', { secret: 'wrong' }), {
		status: 401,
		runs: false,
	});
	staticData = {};
	assert.deepEqual(await deliver('message.received'), { status: 401, runs: false });
});

test('a "Send test" event runs in the editor only', async () => {
	await activate(PRODUCTION);
	assert.deepEqual(await deliver('webhook.test'), { status: 200, runs: false });
	assert.deepEqual(await deliver('webhook.test', { mode: 'manual' }), { status: 200, runs: true });
});

test('a test event is accepted although n8n then gives the production URL', async () => {
	await activate(TEST);
	assert.deepEqual(await deliver('message.received', { mode: 'manual' }), {
		status: 200,
		runs: true,
	});
});
