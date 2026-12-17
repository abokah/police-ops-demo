// CITIZEN_REPORT_FLOW_MVP_V1. Navigation data only, never authorization.
import { messageIsUuid,messageId } from './citizenReportMessagesContract';
export type CitizenReportFlowEntry=
 |{kind:'browser'}
 |{kind:'inbox';reportId:string;sourceMessageId:string}
 |{kind:'report';reportId:string};
export function decodeCitizenReportFlowEntry(report:unknown,source:unknown,entry:unknown):CitizenReportFlowEntry|null{
 if(report===undefined&&source===undefined&&entry===undefined)return {kind:'browser'};
 if(entry==='report-detail'&&messageIsUuid(report)&&source===undefined)return {kind:'report',reportId:report};
 if(entry===undefined&&messageIsUuid(report)&&messageId(source))return {kind:'inbox',reportId:report,sourceMessageId:source};
 return null;
}
export function citizenReportFlowLink(reportId:unknown):{entry:'report-detail';reportId:string;sourceMessageId:undefined}{
 if(!messageIsUuid(reportId))throw new Error('VALID_INTERNAL_REPORT_ID_REQUIRED');
 return {entry:'report-detail',reportId,sourceMessageId:undefined};
}
