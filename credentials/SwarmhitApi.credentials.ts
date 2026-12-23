import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class SwarmhitApi implements ICredentialType {
	name = 'swarmhitApi';

	displayName = 'Swarmhit API';

	icon: Icon = { light: 'file:../icons/swarmhit.svg', dark: 'file:../icons/swarmhit.dark.svg' };

	documentationUrl = 'https://docs.swarmhit.com';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'swh_live_...',
			description: 'Create one in Swarmhit on the Access tokens page',
		},
		{
			displayName: 'Workspace ID',
			name: 'workspaceId',
			type: 'string',
			default: '',
			description:
				"Only for an organization's key: the ID of the workspace to act in. Leave empty to use the key's own workspace.",
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			required: true,
			default: 'https://app.swarmhit.com/api/v1',
			description: 'Change it only to use another Swarmhit server, such as a local one',
		},
	];

	// An empty workspace header is ignored by the API.
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
				'X-Swarmhit-Workspace': '={{$credentials.workspaceId}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}',
			url: '/',
		},
	};
}
