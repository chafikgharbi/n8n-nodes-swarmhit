# @swarmhit/n8n-nodes-swarmhit

[n8n](https://n8n.io) nodes for [Swarmhit](https://www.swarmhit.com), LinkedIn and email outreach.

- **Swarmhit Trigger** starts a workflow on Swarmhit events: a reply, an accepted connection, a lead's new status or label, email opens and bounces, and more. It registers its webhook in Swarmhit when the workflow is activated, deletes it when it is deactivated, and checks the signature of every event.
- **Swarmhit** acts on:

| Resource | Operations |
|---|---|
| Campaign | Get, Get Many |
| Campaign Lead | Add, Get, Get Many, Pause, Resume, Stop |
| Chat | Add Tags, Find by Lead, Get Many, Get Messages, Remove Tags, Reply |
| Lead | Enrich, Get, Get Many, Update |
| List | Add Lead, Get Many |

For any other endpoint, use n8n's HTTP Request node with the Swarmhit API credential.

## Installation

In a self-hosted n8n, go to **Settings > Community nodes**, choose **Install** and enter `@swarmhit/n8n-nodes-swarmhit`. See n8n's [installation guide](https://docs.n8n.io/integrations/community-nodes/installation-and-management/gui-installation).

## Credentials

1. In Swarmhit, create an API key on the **Access tokens** page.
2. In n8n, add a **Swarmhit API** credential and paste the key.
3. With an organization's key, set **Workspace ID** to act in one of its workspaces.

## Example: answer interested replies

1. **Swarmhit Trigger**: event *Reply Received*, option *Classify Replies* on (uses AI credits).
2. **If**: `{{ $json.data.classification.interest }}` is equal to `interested`.
3. **Swarmhit**, Chat > Find by Lead: Lead ID `{{ $json.data.leadId }}`, Account ID `{{ $json.data.accountId }}`.
4. **Swarmhit**, Chat > Reply: Chat ID `{{ $json.id }}`.

For an email reply (*Email Received*), skip step 3: its `{{ $json.data.inboxChatId }}` is the Chat ID. A LinkedIn or WhatsApp event has no `inboxChatId`, and its `chatId` is another ID, so find the chat by its lead.

## Good to know

- *Email Received* is a lead's reply to an email of a campaign or of the API. An email from anyone else starts nothing.
- Each active trigger uses one of the workspace's 25 webhooks.
- An event can arrive more than once: its `id` stays the same.
- Swarmhit disables a webhook that keeps failing. Deactivate and activate the workflow to get it working again.
- Swarmhit's "Send test" event shows while you listen in the editor, and never runs an active workflow.

## Development

Needs Node.js 22.

```sh
npm install
npm test        # build, then the tests
npm run lint
```

To load it in an n8n running in Docker, mount the build and restart n8n:

```yaml
services:
  n8n:
    volumes:
      - /path/to/n8n-nodes-swarmhit/dist:/home/node/.n8n/custom/n8n-nodes-swarmhit:ro
```

After a change, run `npm run build` and restart n8n.

## License

[MIT](LICENSE)
