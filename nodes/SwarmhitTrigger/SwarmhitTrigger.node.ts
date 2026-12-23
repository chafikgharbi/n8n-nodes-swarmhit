import type {
	IDataObject,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { swarmhitRequest, swarmhitRequestAll } from '../transport';
import { eventOptions } from './events';
import { isValidSignature } from './signature';

interface SavedWebhook extends IDataObject {
	id: string;
	secret: string;
}

// What n8n keeps between runs. The test and the production URL each have their own Swarmhit webhook, saved under
// the URL's path: listening for a test event never touches the webhook of the active workflow, and a new host
// (another tunnel) still finds its webhook and moves it.
const savedWebhooks = (staticData: IDataObject) =>
	(staticData.webhooks ??= {}) as Record<string, SavedWebhook>;

const pathOf = (url: string) => new URL(url).pathname;

const urlOf = (context: IHookFunctions) => {
	const url = context.getNodeWebhookUrl('default');
	if (!url) throw new NodeOperationError(context.getNode(), 'n8n gave no URL for this webhook');
	return url;
};

function save(this: IHookFunctions, url: string, webhook: IDataObject) {
	if (!webhook.secret) {
		throw new NodeOperationError(
			this.getNode(),
			'Swarmhit did not give the signing secret of this webhook',
			{ description: 'Delete the webhook in Swarmhit, then activate the workflow again.' },
		);
	}
	savedWebhooks(this.getWorkflowStaticData('node'))[pathOf(url)] = {
		id: webhook.id as string,
		secret: webhook.secret as string,
	};
}

const isNotFound = (error: unknown) => error instanceof NodeApiError && error.httpCode === '404';

/** The Swarmhit webhook of this URL: the saved one, else one already registered with the same URL. */
async function findWebhook(this: IHookFunctions, url: string): Promise<IDataObject | undefined> {
	const saved = savedWebhooks(this.getWorkflowStaticData('node'))[pathOf(url)];
	if (saved) {
		try {
			return (await swarmhitRequest.call(this, 'GET', `/webhooks/${encodeURIComponent(saved.id)}`))
				.data as IDataObject;
		} catch (error) {
			if (!isNotFound(error)) throw new NodeApiError(this.getNode(), error as JsonObject);
		}
	}
	return (await swarmhitRequestAll.call(this, '/webhooks')).find((webhook) => webhook.url === url);
}

export class SwarmhitTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Swarmhit Trigger',
		name: 'swarmhitTrigger',
		icon: { light: 'file:../../icons/swarmhit.svg', dark: 'file:../../icons/swarmhit.dark.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description: 'Starts the workflow when something happens in Swarmhit',
		defaults: { name: 'Swarmhit Trigger' },
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'swarmhitApi', required: true }],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				required: true,
				default: [],
				description: 'The events that start the workflow',
				options: eventOptions,
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Classify Replies',
						name: 'classifyReplies',
						type: 'boolean',
						default: false,
						description:
							'Whether AI says how interested each reply is, in its <code>classification</code>. Uses AI credits of the workspace. Email replies need the Reply Received event selected too.',
					},
				],
			},
		],
		usableAsTool: undefined,
	};

	webhookMethods = {
		default: {
			// Also enables again a webhook Swarmhit disabled after too many failures.
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const url = urlOf(this);
				const webhook = await findWebhook.call(this, url);
				if (!webhook) return false;

				const events = this.getNodeParameter('events') as string[];
				const classifyReplies = this.getNodeParameter('options.classifyReplies', false) as boolean;
				const current = webhook.events as string[];
				const upToDate =
					webhook.enabled === true &&
					webhook.url === url &&
					webhook.classifyReplies === classifyReplies &&
					current.length === events.length &&
					events.every((event) => current.includes(event));
				if (upToDate) {
					save.call(this, url, webhook);
					return true;
				}

				const updated = await swarmhitRequest.call(
					this,
					'PATCH',
					`/webhooks/${encodeURIComponent(webhook.id as string)}`,
					{ body: { url, events, classifyReplies, enabled: true } },
				);
				save.call(this, url, updated.data as IDataObject);
				return true;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const url = urlOf(this);
				const created = await swarmhitRequest.call(this, 'POST', '/webhooks', {
					body: {
						url,
						events: this.getNodeParameter('events') as string[],
						classifyReplies: this.getNodeParameter('options.classifyReplies', false) as boolean,
					},
				});
				save.call(this, url, created.data as IDataObject);
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const webhooks = savedWebhooks(this.getWorkflowStaticData('node'));
				const path = pathOf(urlOf(this));
				const saved = webhooks[path];
				if (!saved) return true;
				try {
					await swarmhitRequest.call(this, 'DELETE', `/webhooks/${encodeURIComponent(saved.id)}`);
				} catch (error) {
					if (!isNotFound(error)) return false;
				}
				delete webhooks[path];
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		// Any of this node's own webhooks: here n8n gives the production URL even for a test event.
		const saved = Object.values(savedWebhooks(this.getWorkflowStaticData('node')));
		const { rawBody } = this.getRequestObject();
		const signature = this.getHeaderData()['x-swarmhit-signature'];
		if (!rawBody || !saved.some(({ secret }) => isValidSignature(rawBody, signature, secret))) {
			this.getResponseObject().status(401).json({ message: 'Invalid signature' });
			return { noWebhookResponse: true };
		}

		const body = this.getBodyData();
		// Swarmhit's "Send test" button shows in the editor, but never runs an active workflow on made-up data.
		if (body.event === 'webhook.test' && this.getMode() !== 'manual') {
			return { webhookResponse: 'OK' };
		}
		return { workflowData: [this.helpers.returnJsonArray(body)] };
	}
}
