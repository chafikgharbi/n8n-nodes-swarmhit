import { createHash } from 'crypto';
import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodeListSearchResult,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { swarmhitRequest, swarmhitRequestAll } from '../transport';
import { properties } from './descriptions';

const PAGE_SIZE = 100;
// Find by Lead reads this many of the most recently answered chats: the API can't filter chats by lead.
const FIND_CHAT_LIMIT = 1000;
// A lookup that finds nothing can take a minute.
const ENRICH_TIMEOUT = 120_000;

const splitTags = (tags: string) =>
	tags
		.split(',')
		.map((tag) => tag.trim())
		.filter(Boolean);

/** A fields collection as the API takes it: custom variables as a map, tags as a list. */
const leadBody = ({ customVariables, tags, ...fields }: IDataObject): IDataObject => {
	const body: IDataObject = { ...fields };
	const variables = (customVariables as IDataObject | undefined)?.variable as
		| Array<{ name: string; value: string }>
		| undefined;
	if (variables?.length) {
		body.customVariables = Object.fromEntries(variables.map(({ name, value }) => [name, value]));
	}
	if (typeof tags === 'string') body.tags = splitTags(tags);
	return body;
};

/** One key per message of an execution: n8n's "Retry On Fail" can't send it twice. */
function replyKey(this: IExecuteFunctions, i: number, chatId: string, body: IDataObject) {
	const message = createHash('sha256')
		.update(JSON.stringify([chatId, body]))
		.digest('hex');
	const { $runIndex } = this.getWorkflowDataProxy(i);
	return `n8n-${this.getExecutionId()}-${this.getNode().id}-${$runIndex}-${i}-${message.slice(0, 32)}`;
}

async function searchByName(
	this: ILoadOptionsFunctions,
	path: string,
	filter?: string,
	paginationToken?: string,
): Promise<INodeListSearchResult> {
	const toResult = ({ id, name }: IDataObject) => ({
		name: (name as string) || (id as string),
		value: id as string,
	});
	if (filter) {
		const wanted = filter.toLowerCase();
		const rows = await swarmhitRequestAll.call(this, path);
		return {
			results: rows.map(toResult).filter(({ name }) => name.toLowerCase().includes(wanted)),
		};
	}
	const offset = Number(paginationToken) || 0;
	const answer = await swarmhitRequest.call(this, 'GET', path, {
		qs: { limit: PAGE_SIZE, offset },
	});
	const rows = answer.data as IDataObject[];
	return {
		results: rows.map(toResult),
		paginationToken: rows.length === PAGE_SIZE ? String(offset + PAGE_SIZE) : undefined,
	};
}

async function run(this: IExecuteFunctions, i: number): Promise<IDataObject | IDataObject[]> {
	const operation = `${this.getNodeParameter('resource', i)}.${this.getNodeParameter('operation', i)}`;

	const idOf = (name: string) => {
		const id = String(this.getNodeParameter(name, i, '', { extractValue: true }) ?? '').trim();
		if (!id) {
			throw new NodeOperationError(this.getNode(), `The "${name}" is empty`, { itemIndex: i });
		}
		return encodeURIComponent(id);
	};
	const get = async (path: string) =>
		(await swarmhitRequest.call(this, 'GET', path, { itemIndex: i })).data as IDataObject;
	const send = async (
		method: 'POST' | 'PATCH',
		path: string,
		body?: IDataObject,
		options: { headers?: IDataObject; timeout?: number } = {},
	) =>
		(await swarmhitRequest.call(this, method, path, { body, itemIndex: i, ...options }))
			.data as IDataObject;
	const getAll = async (path: string, qs: IDataObject = {}) =>
		await swarmhitRequestAll.call(this, path, {
			qs,
			itemIndex: i,
			limit: this.getNodeParameter('returnAll', i)
				? undefined
				: (this.getNodeParameter('limit', i) as number),
		});

	// The API skips a lead it can't identify without an error.
	const newLead = () => {
		const lead = leadBody({
			profileUrl: this.getNodeParameter('profileUrl', i) as string,
			...(this.getNodeParameter('leadFields', i) as IDataObject),
		});
		if (!lead.profileUrl) delete lead.profileUrl;
		if (!lead.profileUrl && !lead.email && !lead.phone) {
			throw new NodeOperationError(
				this.getNode(),
				'A lead needs a LinkedIn profile URL, an email or a phone',
				{ itemIndex: i },
			);
		}
		return { leads: [lead] };
	};
	const tagsBody = () => ({
		chatIds: [decodeURIComponent(idOf('chatId'))],
		tags: splitTags(this.getNodeParameter('tags', i) as string),
	});

	switch (operation) {
		case 'campaign.get':
			return await get(`/campaigns/${idOf('campaignId')}`);
		case 'campaign.getAll':
			return await getAll('/campaigns');

		case 'campaignLead.add':
			return await send('POST', `/campaigns/${idOf('campaignId')}/leads`, newLead());
		case 'campaignLead.get':
			return await get(`/campaigns/${idOf('campaignId')}/leads/${idOf('leadId')}`);
		case 'campaignLead.getAll':
			return await getAll(
				`/campaigns/${idOf('campaignId')}/leads`,
				this.getNodeParameter('filters', i) as IDataObject,
			);
		case 'campaignLead.pause':
		case 'campaignLead.resume':
		case 'campaignLead.stop':
			return await send(
				'POST',
				`/campaigns/${idOf('campaignId')}/leads/${idOf('leadId')}/${operation.split('.')[1]}`,
			);

		case 'chat.addTags':
			return await send('POST', '/inbox/chats/tag', tagsBody());
		case 'chat.removeTags':
			return await send('POST', '/inbox/chats/untag', tagsBody());
		case 'chat.getAll':
			return await getAll('/inbox/chats', this.getNodeParameter('filters', i) as IDataObject);
		case 'chat.getMessages':
			return await getAll(`/inbox/chats/${idOf('chatId')}/messages`);
		case 'chat.findByLead': {
			const leadId = decodeURIComponent(idOf('leadId'));
			const accountId = this.getNodeParameter('accountId', i) as string;
			for (let offset = 0; offset < FIND_CHAT_LIMIT; offset += PAGE_SIZE) {
				const answer = await swarmhitRequest.call(this, 'GET', '/inbox/chats', {
					qs: { replied: true, limit: PAGE_SIZE, offset },
					itemIndex: i,
				});
				const chats = answer.data as IDataObject[];
				const chat = chats.find(
					(row) => row.leadId === leadId && (!accountId || row.accountId === accountId),
				);
				if (chat) return chat;
				if (chats.length < PAGE_SIZE) break;
			}
			throw new NodeOperationError(this.getNode(), 'No chat found for this lead', {
				itemIndex: i,
				description: `Looked in the ${FIND_CHAT_LIMIT} chats answered most recently.`,
			});
		}
		case 'chat.reply': {
			const chatId = idOf('chatId');
			const sequenceAction = this.getNodeParameter('sequenceAction', i) as string;
			const body: IDataObject = { text: this.getNodeParameter('text', i) as string };
			if (sequenceAction !== 'none') body.sequenceAction = sequenceAction;
			return await send('POST', `/inbox/chats/${chatId}/messages`, body, {
				headers: { 'Idempotency-Key': replyKey.call(this, i, chatId, body) },
			});
		}

		case 'lead.enrich':
			return await send(
				'POST',
				`/leads/${idOf('leadId')}/enrich`,
				{
					email: this.getNodeParameter('findEmail', i) as boolean,
					phone: this.getNodeParameter('findPhone', i) as boolean,
				},
				{ timeout: ENRICH_TIMEOUT },
			);
		case 'lead.get':
			return await get(`/leads/${idOf('leadId')}`);
		case 'lead.getAll': {
			const search = this.getNodeParameter('search', i) as string;
			return await getAll('/leads', search ? { search } : {});
		}
		case 'lead.update':
			return await send(
				'PATCH',
				`/leads/${idOf('leadId')}`,
				leadBody(this.getNodeParameter('updateFields', i) as IDataObject),
			);

		case 'list.addLead':
			return await send('POST', `/lists/${idOf('listId')}/leads`, newLead());
		case 'list.getAll':
			return await getAll('/lists');

		default:
			throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, {
				itemIndex: i,
			});
	}
}

export class Swarmhit implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Swarmhit',
		name: 'swarmhit',
		icon: { light: 'file:../../icons/swarmhit.svg', dark: 'file:../../icons/swarmhit.dark.svg' },
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Manage Swarmhit campaigns, leads and inbox chats',
		defaults: { name: 'Swarmhit' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'swarmhitApi', required: true }],
		properties,
	};

	methods = {
		listSearch: {
			async searchCampaigns(this: ILoadOptionsFunctions, filter?: string, token?: string) {
				return await searchByName.call(this, '/campaigns', filter, token);
			},
			async searchLists(this: ILoadOptionsFunctions, filter?: string, token?: string) {
				return await searchByName.call(this, '/lists', filter, token);
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		for (let i = 0; i < items.length; i++) {
			try {
				const result = await run.call(this, i);
				for (const json of Array.isArray(result) ? result : [result]) {
					returnData.push({ json, pairedItem: { item: i } });
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				// Already one of n8n's errors: each comes back as it is.
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error, { itemIndex: i });
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}
		return [returnData];
	}
}
