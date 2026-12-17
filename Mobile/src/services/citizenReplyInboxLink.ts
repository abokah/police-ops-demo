// CITIZEN_REPLY_INBOX_MVP_V1. Pure routing metadata; not authentication/authorization.
import { inboxUuid,inboxIdValid } from './citizenUpdatesClient';
import type { InboxUpdate } from './citizenUpdatesClient';
export function replyInboxLink(update:InboxUpdate):{reportId:string;sourceMessageId:string}{if(update.kind!=='REPORT_ADMIN_REPLY'||update.source.kind!=='REPORT_MESSAGE'||!inboxUuid(update.source.id)||!inboxIdValid(update.source.messageId)||update.recordedStatus!=='ADMIN_REPLY_RECORDED'||update.previousStatus!==null||update.dispatchVersion!==null)throw new Error('REPLY_LINK_UNCONFIRMED');return {reportId:update.source.id,sourceMessageId:update.source.messageId};}
