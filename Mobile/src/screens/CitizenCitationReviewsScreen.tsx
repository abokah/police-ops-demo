// CITIZEN_UPDATES_INBOX_MVP_V1
// CITATION_REVIEW_MVP_V1
import React from 'react';
import CitationReviewWorkspace from '../components/CitationReviewWorkspace';
export default function CitizenCitationReviewsScreen({navigation,route}:{navigation:any;route:any}){const value:unknown=route?.params?.reviewId;return <CitationReviewWorkspace role="citizen" navigation={navigation} initialReviewId={typeof value==='string'?value:undefined}/>;}
