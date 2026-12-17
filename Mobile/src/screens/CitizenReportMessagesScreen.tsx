// CITIZEN_REPORT_FLOW_MVP_V1. Routes select a target; backend still reauthorizes it.
import React from 'react';
import { Button,Text,View } from 'react-native';
import ReportMessagesWorkspace from '../components/ReportMessagesWorkspace';
import { decodeCitizenReportFlowEntry } from '../services/citizenReportFlowLink';
export default function Screen({navigation,route}:any){
 const entry=decodeCitizenReportFlowEntry(route?.params?.reportId,route?.params?.sourceMessageId,route?.params?.entry);
 if(!entry)return <View style={{padding:20}}><Text>Report conversation link is not valid. Return to My Reports and Progress and open the report there. Nothing was sent or marked seen.</Text><Button title="Back to Citizen Home" onPress={()=>navigation.navigate('CitizenHome')}/></View>;
 return <ReportMessagesWorkspace role="citizen" navigation={navigation} inboxReportId={entry.kind==='browser'?undefined:entry.reportId} inboxMessageId={entry.kind==='inbox'?entry.sourceMessageId:undefined} returnReportId={entry.kind==='report'?entry.reportId:undefined}/>;
}
