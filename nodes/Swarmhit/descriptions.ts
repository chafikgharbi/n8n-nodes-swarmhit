import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';

const show = (resource: string[], operation: string[]) => ({ show: { resource, operation } });

const labelOptions: INodePropertyOptions[] = [
	{ name: 'Interested', value: 'interested' },
	{ name: 'Neutral', value: 'neutral' },
	{ name: 'No Label', value: 'none' },
	{ name: 'Not Interested', value: 'not_interested' },
	{ name: 'Out of Office', value: 'out_of_office' },
];

const operations = (
	resource: string,
	first: string,
	options: INodePropertyOptions[],
): INodeProperties => ({
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: [resource] } },
	options,
	default: first,
});

const locator = (
	name: string,
	displayName: string,
	searchListMethod: string,
	displayOptions: INodeProperties['displayOptions'],
): INodeProperties => ({
	displayName,
	name,
	type: 'resourceLocator',
	default: { mode: 'list', value: '' },
	required: true,
	displayOptions,
	modes: [
		{
			displayName: 'From List',
			name: 'list',
			type: 'list',
			typeOptions: { searchListMethod, searchable: true },
		},
		{ displayName: 'By ID', name: 'id', type: 'string' },
	],
});

const customVariables: INodeProperties = {
	displayName: 'Custom Variables',
	name: 'customVariables',
	type: 'fixedCollection',
	typeOptions: { multipleValues: true },
	placeholder: 'Add Variable',
	default: {},
	description: "Merged into the lead's own: variables not given here stay as they are",
	options: [
		{
			displayName: 'Variable',
			name: 'variable',
			values: [
				{ displayName: 'Name', name: 'name', type: 'string', default: '' },
				{ displayName: 'Value', name: 'value', type: 'string', default: '' },
			],
		},
	],
};

const text = (displayName: string, name: string, extra: Partial<INodeProperties> = {}) =>
	({ displayName, name, type: 'string', default: '', ...extra }) as INodeProperties;

const company = text('Company', 'company');
const email = text('Email', 'email', { placeholder: 'name@email.com' });
const firstName = text('First Name', 'firstName');
const headline = text('Headline', 'headline');
const jobTitle = text('Job Title', 'jobTitle');
const lastName = text('Last Name', 'lastName');
const location = text('Location', 'location');
const phone = text('Phone', 'phone', {
	description: 'With its country code, such as +33612345678',
});
const profileUrl = text('LinkedIn Profile URL', 'profileUrl', {
	placeholder: 'https://www.linkedin.com/in/jane-doe',
});

export const properties: INodeProperties[] = [
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Campaign', value: 'campaign' },
			{ name: 'Campaign Lead', value: 'campaignLead' },
			{ name: 'Chat', value: 'chat' },
			{ name: 'Lead', value: 'lead' },
			{ name: 'List', value: 'list' },
		],
		default: 'campaignLead',
	},

	operations('campaign', 'getAll', [
		{
			name: 'Get',
			value: 'get',
			action: 'Get a campaign',
			description: 'Get a campaign and its settings',
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many campaigns',
			description: 'Get many campaigns, most recently updated first',
		},
	]),
	operations('campaignLead', 'add', [
		{
			name: 'Add',
			value: 'add',
			action: 'Add a lead to a campaign',
			description: 'Create or update a lead and add it to a campaign',
		},
		{
			name: 'Get',
			value: 'get',
			action: 'Get a lead in a campaign',
			description: "Get a lead's progress and history in a campaign",
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many leads in a campaign',
			description: 'Get many leads of a campaign with their progress',
		},
		{
			name: 'Pause',
			value: 'pause',
			action: 'Pause a lead in a campaign',
			description: "Hold a lead's sequence until it is resumed",
		},
		{
			name: 'Resume',
			value: 'resume',
			action: 'Resume a lead in a campaign',
			description: "Continue a paused lead's sequence where it left off",
		},
		{
			name: 'Stop',
			value: 'stop',
			action: 'Stop a lead in a campaign',
			description: "End a lead's sequence for good",
		},
	]),
	operations('chat', 'reply', [
		{
			name: 'Add Tags',
			value: 'addTags',
			action: 'Add tags to a chat',
			description: 'Add tags to a chat, keeping its other tags',
		},
		{
			name: 'Find by Lead',
			value: 'findByLead',
			action: 'Find the chat of a lead',
			description:
				'Find the chat of a lead who replied, such as on a LinkedIn or WhatsApp trigger event',
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many chats',
			description: 'Get many inbox chats, most recent activity first',
		},
		{
			name: 'Get Messages',
			value: 'getMessages',
			action: 'Get the messages of a chat',
			description: 'Get the messages of a chat, newest first',
		},
		{
			name: 'Remove Tags',
			value: 'removeTags',
			action: 'Remove tags from a chat',
			description: 'Remove tags from a chat, keeping its other tags',
		},
		{
			name: 'Reply',
			value: 'reply',
			action: 'Reply in a chat',
			description: "Send a message from the chat's sender",
		},
	]),
	operations('lead', 'get', [
		{
			name: 'Enrich',
			value: 'enrich',
			action: 'Enrich a lead',
			description: "Find a lead's email or phone. Uses credits for each one found.",
		},
		{ name: 'Get', value: 'get', action: 'Get a lead', description: 'Get a lead of the workspace' },
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many leads',
			description: 'Get many leads of the workspace, or search them',
		},
		{
			name: 'Update',
			value: 'update',
			action: 'Update a lead',
			description: "Change a lead's fields, tags or custom variables",
		},
	]),
	operations('list', 'addLead', [
		{
			name: 'Add Lead',
			value: 'addLead',
			action: 'Add a lead to a list',
			description: 'Create or update a lead and add it to a list',
		},
		{
			name: 'Get Many',
			value: 'getAll',
			action: 'Get many lists',
			description: 'Get many lead lists, most recently updated first',
		},
	]),

	locator('campaignId', 'Campaign', 'searchCampaigns', {
		show: { resource: ['campaign', 'campaignLead'] },
		hide: { operation: ['getAll'] },
	}),
	locator('campaignId', 'Campaign', 'searchCampaigns', show(['campaignLead'], ['getAll'])),
	locator('listId', 'List', 'searchLists', show(['list'], ['addLead'])),

	text('Lead ID', 'leadId', {
		required: true,
		displayOptions: show(['campaignLead'], ['get', 'pause', 'resume', 'stop']),
	}),
	text('Lead ID', 'leadId', {
		required: true,
		displayOptions: show(['lead'], ['enrich', 'get', 'update']),
	}),
	text('Lead ID', 'leadId', { required: true, displayOptions: show(['chat'], ['findByLead']) }),
	text('Account ID', 'accountId', {
		displayOptions: show(['chat'], ['findByLead']),
		description:
			"Only the chat with this sender account or mailbox: a trigger event's accountId. Leave empty for the lead's most recent reply on any.",
	}),
	text('Chat ID', 'chatId', {
		required: true,
		displayOptions: show(['chat'], ['addTags', 'getMessages', 'removeTags', 'reply']),
		description:
			"The inbox chat's ID: the inboxChatId of an email or tag event, else from Get Many or Find by Lead. The chatId of a trigger event is another ID.",
	}),

	// Adding a lead, to a campaign or a list
	...[show(['campaignLead'], ['add']), show(['list'], ['addLead'])].flatMap(
		(displayOptions): INodeProperties[] => [
			{
				...profileUrl,
				displayOptions,
				description:
					'Identifies the lead. Leave empty only to add one by the email or phone in Lead Fields.',
			},
			{
				displayName: 'Lead Fields',
				name: 'leadFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions,
				options: [
					company,
					customVariables,
					email,
					firstName,
					headline,
					jobTitle,
					lastName,
					location,
					phone,
				],
			},
		],
	),

	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: show(['lead'], ['update']),
		options: [
			company,
			customVariables,
			email,
			firstName,
			headline,
			jobTitle,
			lastName,
			profileUrl,
			location,
			text('Notes', 'notes', { typeOptions: { rows: 4 } }),
			phone,
			text('Tags', 'tags', {
				description: "Separated by commas. They replace the lead's current tags.",
			}),
		],
	},

	{
		displayName: 'Find Email',
		name: 'findEmail',
		type: 'boolean',
		default: true,
		displayOptions: show(['lead'], ['enrich']),
		description: 'Whether to look up the work email',
	},
	{
		displayName: 'Find Phone',
		name: 'findPhone',
		type: 'boolean',
		default: false,
		displayOptions: show(['lead'], ['enrich']),
		description: 'Whether to look up the mobile phone',
	},

	text('Message', 'text', {
		required: true,
		typeOptions: { rows: 4 },
		displayOptions: show(['chat'], ['reply']),
	}),
	{
		displayName: 'Campaign Sequence',
		name: 'sequenceAction',
		type: 'options',
		options: [
			{ name: 'Leave Running', value: 'none' },
			{ name: 'Pause', value: 'pause' },
			{ name: 'Stop for Good', value: 'stop' },
		],
		default: 'none',
		displayOptions: show(['chat'], ['reply']),
		description: "What to do with the lead's campaign sequence once the message is sent",
	},
	text('Tags', 'tags', {
		required: true,
		displayOptions: show(['chat'], ['addTags', 'removeTags']),
		description: 'Separated by commas',
	}),

	// Lists of results
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		displayOptions: { show: { operation: ['getAll', 'getMessages'] } },
		description: 'Whether to return all results or only up to a given limit',
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		displayOptions: { show: { operation: ['getAll', 'getMessages'], returnAll: [false] } },
		description: 'Max number of results to return',
	},
	text('Search', 'search', {
		displayOptions: show(['lead'], ['getAll']),
		description: 'Matches the name, headline, job title, email, company or LinkedIn profile URL',
	}),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show(['campaignLead'], ['getAll']),
		options: [
			{
				displayName: 'Label',
				name: 'label',
				type: 'options',
				options: labelOptions,
				default: 'interested',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Done', value: 'done' },
					{ name: 'Failed', value: 'failed' },
					{ name: 'Paused', value: 'paused' },
					{ name: 'Pending', value: 'pending' },
					{ name: 'Replied', value: 'replied' },
					{ name: 'Running', value: 'running' },
					{ name: 'Stopped', value: 'stopped' },
				],
				default: 'replied',
			},
		],
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: show(['chat'], ['getAll']),
		options: [
			{
				displayName: 'Channel',
				name: 'channel',
				type: 'options',
				options: [
					{ name: 'Email', value: 'email' },
					{ name: 'LinkedIn', value: 'linkedin' },
					{ name: 'WhatsApp', value: 'whatsapp' },
				],
				default: 'linkedin',
			},
			{
				displayName: 'Label',
				name: 'label',
				type: 'options',
				options: labelOptions,
				default: 'interested',
			},
			{
				displayName: 'Replied',
				name: 'replied',
				type: 'boolean',
				default: true,
				description: 'Whether the lead has sent at least one message',
			},
			text('Tag', 'tag', { description: 'Only the chats with this tag' }),
		],
	},
];
