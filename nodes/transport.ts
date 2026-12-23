import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	ILoadOptionsFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

export type SwarmhitContext = IExecuteFunctions | IHookFunctions | ILoadOptionsFunctions;

export interface RequestOptions {
	body?: IDataObject;
	qs?: IDataObject;
	headers?: IDataObject;
	timeout?: number;
	itemIndex?: number;
}

const PAGE_SIZE = 100;

/** Calls the Swarmhit API and returns its JSON body. An error answer throws, with the API's own message. */
export async function swarmhitRequest(
	this: SwarmhitContext,
	method: IHttpRequestMethods,
	path: string,
	{ body, qs, headers, timeout = 60_000, itemIndex }: RequestOptions = {},
): Promise<IDataObject> {
	const credentials = await this.getCredentials('swarmhitApi');
	const baseUrl = String(credentials.baseUrl).replace(/\/+$/, '');

	let response: { statusCode: number; body: unknown };
	try {
		response = await this.helpers.httpRequestWithAuthentication.call(this, 'swarmhitApi', {
			method,
			url: `${baseUrl}${path}`,
			qs,
			body,
			headers,
			timeout,
			json: true,
			returnFullResponse: true,
			ignoreHttpStatusErrors: true,
		});
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex });
	}

	const answer = (response.body ?? {}) as IDataObject;
	if (response.statusCode >= 400) {
		const { message, code } = (answer.error ?? {}) as { message?: string; code?: string };
		throw new NodeApiError(this.getNode(), answer as JsonObject, {
			message: message ?? `Swarmhit answered with HTTP ${response.statusCode}`,
			description: code ? `Error code: ${code}` : undefined,
			httpCode: String(response.statusCode),
			itemIndex,
		});
	}
	return answer;
}

/** Reads a list page by page, up to `limit` rows (every row without one). */
export async function swarmhitRequestAll(
	this: SwarmhitContext,
	path: string,
	{ limit = Infinity, ...options }: RequestOptions & { limit?: number } = {},
): Promise<IDataObject[]> {
	const rows: IDataObject[] = [];
	while (rows.length < limit) {
		const pageSize = Math.min(PAGE_SIZE, limit - rows.length);
		const answer = await swarmhitRequest.call(this, 'GET', path, {
			...options,
			qs: { ...options.qs, limit: pageSize, offset: rows.length },
		});
		const page = (answer.data ?? []) as IDataObject[];
		rows.push(...page);
		if (page.length < pageSize) break;
	}
	return rows;
}
