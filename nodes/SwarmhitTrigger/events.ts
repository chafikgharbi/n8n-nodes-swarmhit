import type { INodePropertyOptions } from 'n8n-workflow';

// The events a Swarmhit webhook can subscribe to (WebhookInput.events in https://app.swarmhit.com/openapi.yaml).
export const eventOptions: INodePropertyOptions[] = [
	{
		name: 'Account Archived',
		value: 'account.archived',
		description: 'A LinkedIn account was archived',
	},
	{
		name: 'Account Deleted Permanently',
		value: 'account.deleted',
		description:
			'An archived LinkedIn account was deleted permanently, with its conversations and settings',
	},
	{
		name: 'Account Restored',
		value: 'account.restored',
		description: 'An archived LinkedIn account was restored',
	},
	{
		name: 'Call Task Waiting',
		value: 'call_task.pending',
		description: "A campaign's call step made a call task",
	},
	{
		name: 'Campaign Deleted',
		value: 'campaign.deleted',
		description: 'A campaign was deleted; its leads stay in the workspace',
	},
	{
		name: 'Campaign Finished',
		value: 'campaign.finished',
		description: 'A campaign completed every one of its leads',
	},
	{
		name: 'Chat Tags Changed',
		value: 'chat.tags_changed',
		description: "An inbox conversation's tags changed",
	},
	{
		name: 'Comment Awaiting Approval',
		value: 'comment.pending',
		description: 'An AI-drafted comment is waiting for manual approval before it posts',
	},
	{
		name: 'Connection Accepted',
		value: 'connection.accepted',
		description: 'A lead accepted the connection request',
	},
	{
		name: 'Email Auto-Reply',
		value: 'email.auto_replied',
		description:
			'An automatic reply came back to an email: out of office, left the company, or other',
	},
	{
		name: 'Email Bounced',
		value: 'email.bounced',
		description: 'An email from a campaign or the API bounced or was reported as spam',
	},
	{
		name: 'Email Cancelled',
		value: 'email.cancelled',
		description: 'A reply or forward held for later was cancelled before it went',
	},
	{
		name: 'Email Failed',
		value: 'email.failed',
		description: "A reply or forward from the inbox didn't go out",
	},
	{
		name: 'Email Left the Mailbox',
		value: 'email.left',
		description: 'An email has actually left the mailbox, usually seconds after Email Sent',
	},
	{
		name: 'Email Link Clicked',
		value: 'email.clicked',
		description: 'A lead clicked a tracked link in a campaign email',
	},
	{
		name: 'Email Opened',
		value: 'email.opened',
		description: 'A lead opened a tracked campaign email',
	},
	{
		name: 'Email Received',
		value: 'email.received',
		description: 'A lead replied by email',
	},
	{
		name: 'Email Sent',
		value: 'email.sent',
		description: 'A mailbox sent an email',
	},
	{
		name: 'Email Unsubscribed',
		value: 'email.unsubscribed',
		description: 'A lead used the unsubscribe link in a campaign email',
	},
	{
		name: 'Integration Stopped Working',
		value: 'integration.failed',
		description:
			"The workspace's own ElevenLabs account refuses its voice notes, which wait until it works again",
	},
	{
		name: 'Integration Working Again',
		value: 'integration.recovered',
		description: "The workspace's own ElevenLabs account works again",
	},
	{
		name: 'Lead Deleted',
		value: 'lead.deleted',
		description: 'A lead was deleted from the workspace',
	},
	{
		name: 'Lead Enriched',
		value: 'lead.enriched',
		description: 'An email or phone lookup on a lead finished',
	},
	{
		name: 'Lead Imported',
		value: 'lead.imported',
		description: 'A new lead landed in the workspace via a LinkedIn search import',
	},
	{
		name: 'Lead Label Changed',
		value: 'lead.label_changed',
		description:
			"A lead's label in a campaign changed (interested, not interested, neutral, out of office, or none)",
	},
	{
		name: 'Lead Removed From a Campaign',
		value: 'lead.removed_from_campaign',
		description: 'A lead was taken out of a campaign and stays in the workspace',
	},
	{
		name: 'Lead Status Changed',
		value: 'lead.status_changed',
		description: 'A lead reached a new status (replied, done, failed, paused or stopped)',
	},
	{
		name: 'Mailbox Order Delayed Or Cancelled',
		value: 'mailbox_order.failed',
		description: 'A mailbox order needs our team or was cancelled',
	},
	{
		name: 'Mailbox Order Ready',
		value: 'mailbox_order.completed',
		description: 'A mailbox order finished',
	},
	{
		name: 'Mailbox Payment Failed',
		value: 'mailbox_billing.payment_failed',
		description: 'A payment for bought mailboxes failed',
	},
	{
		name: 'Mailbox Payment Recovered',
		value: 'mailbox_billing.payment_recovered',
		description: 'A payment that had failed for bought mailboxes (monthly or renewal) went through',
	},
	{
		name: 'Mailbox Sign-in Ending',
		value: 'account.reconnect_due',
		description: "A mailbox on the workspace's own Google app loses its sign-in tomorrow",
	},
	{
		name: 'Message Sent',
		value: 'message.sent',
		description:
			'The sender account sent an outgoing LinkedIn message (a manual reply, a campaign step, or an API send)',
	},
	{
		name: 'Own Domain Needs Action',
		value: 'managed_domain.action_required',
		description: 'A domain the workspace owns needs someone to act',
	},
	{
		name: 'Own Domain Ready',
		value: 'managed_domain.ready',
		description: 'A domain the workspace owns finished connecting through Swarmhit',
	},
	{
		name: 'Profile Change Updated',
		value: 'account.profile_change_updated',
		description:
			'Our team moved a profile change request on a Swarm Profile (an account rented from us)',
	},
	{
		name: 'Profile Viewed',
		value: 'account.profile_viewed',
		description: "Someone viewed a LinkedIn account's profile",
	},
	{
		name: 'Queued Action Failed',
		value: 'action.failed',
		description: "A direct LinkedIn action that waited for its sender's turn couldn't run",
	},
	{
		name: 'Queued Action Ran',
		value: 'action.completed',
		description: "A direct LinkedIn action that waited for its sender's turn ran",
	},
	{
		name: 'Reply Received',
		value: 'message.received',
		description: 'A lead replied on LinkedIn',
	},
	{
		name: 'Sender Connected',
		value: 'account.connected',
		description: 'A LinkedIn sender account or a mailbox finished connecting successfully',
	},
	{
		name: 'Sender Connection Failed',
		value: 'account.connection_failed',
		description:
			'A LinkedIn sender account or a mailbox sign-in (Google, Microsoft) failed to connect',
	},
	{
		name: 'Sender Needs Verification',
		value: 'account.checkpoint_required',
		description:
			'LinkedIn asked a sender for a verification step (a code, an app approval, a phone number) before it will finish signing in',
	},
	{
		name: 'Sender Paused',
		value: 'account.paused',
		description:
			"A sender account or mailbox was paused, manually or automatically when a LinkedIn sender's InMails could not be sent",
	},
	{
		name: 'Sender Resumed',
		value: 'account.resumed',
		description:
			'A paused sender account or mailbox was resumed, manually or automatically when InMail credits returned',
	},
	{
		name: 'Sender Status Changed',
		value: 'account.status_changed',
		description:
			'A connected sender account or mailbox changed status (active, error, suspended or disconnected)',
	},
	{
		name: 'Sender Warm-up Completed',
		value: 'account.warmup_completed',
		description: "A LinkedIn sender's warm-up reached its full daily caps",
	},
	{
		name: 'Sign-in App Secret Expiring',
		value: 'oauth_app.secret_expiring',
		description:
			"The client secret of the workspace's own Microsoft app expires soon, by the date entered for it",
	},
	{
		name: 'Sign-in App Stopped Working',
		value: 'oauth_app.failing',
		description: "The organization's own Google or Microsoft app is refused by its provider",
	},
	{
		name: 'Sign-in App Working Again',
		value: 'oauth_app.working',
		description: "The workspace's own Google or Microsoft app works again",
	},
	{
		name: 'Voice Note Awaiting Approval',
		value: 'voice_note.pending',
		description: 'A generated AI voice note is waiting for manual approval before it is sent',
	},
	{
		name: 'Warmup Health Changed',
		value: 'warmup.health_changed',
		description: "A bought mailbox's warmup health changed (excellent, good, warning, critical)",
	},
	{
		name: 'Warmup Ready',
		value: 'warmup.ready',
		description: 'A warming mailbox can now send campaign emails',
	},
	{
		name: 'Warmup Status Changed',
		value: 'warmup.status_changed',
		description:
			"A bought mailbox's warmup changed status (pending, active, paused, cancelled, past_due or error)",
	},
	{
		name: 'Warmup Stopped',
		value: 'warmup.stopped',
		description: "A mailbox's warmup stopped",
	},
	{
		name: 'WhatsApp Message Read',
		value: 'whatsapp.read',
		description: 'A lead read a campaign WhatsApp message (blue ticks)',
	},
	{
		name: 'WhatsApp Message Sent',
		value: 'whatsapp.sent',
		description: 'A linked WhatsApp number sent a campaign message or voice note',
	},
	{
		name: 'WhatsApp Reply Received',
		value: 'whatsapp.received',
		description: 'A lead replied on WhatsApp',
	},
];
