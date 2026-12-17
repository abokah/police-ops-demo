// SHARED_PAGE_FRAME_MVP_V1: visual only. Native headers/back/menu remain native.
// Flag ribbon above native headers; borders surround header AND content.
// Own safe-area provider supports both navigation and the separate menu Modal.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { appTheme } from '../config/appTheme';
const C=appTheme.colors;
const F={red:'#CE1126',white:'#FFFFFF',blue:'#0C1C8C',edge:'#3F8CFF',green:'#3A7728'};
function Flag({small=false}:{small?:boolean}){
 return <View accessible accessibilityRole="image" accessibilityLabel="Flag of The Gambia" style={small?S.flag:S.band}>
  <View style={{flex:6,backgroundColor:F.red}}/><View style={{flex:1,backgroundColor:F.white}}/>
  <View style={{flex:4,backgroundColor:F.blue}}/><View style={{flex:1,backgroundColor:F.white}}/>
  <View style={{flex:6,backgroundColor:F.green}}/>
 </View>;
}
export default function AppFrame({children,transparentBody=false}:{children:React.ReactNode;transparentBody?:boolean}){
 return <SafeAreaProvider style={S.fill}><SafeAreaView style={[S.safe,transparentBody&&S.clear]} edges={['top','bottom','left','right']}>
  <View style={S.red}><View style={S.white}><View style={[S.blue,transparentBody&&S.clear]}>
   <Flag/><View style={S.ribbon}><Flag small/><Text style={S.country}>THE GAMBIA</Text><Text style={S.brand}>{appTheme.branding.appName}</Text></View>
   <View style={[S.body,transparentBody&&S.clear]}>{children}</View>
  </View></View></View>
 </SafeAreaView></SafeAreaProvider>;
}
const S=StyleSheet.create({fill:{flex:1},safe:{flex:1,backgroundColor:C.primary},clear:{backgroundColor:'transparent'},
 red:{flex:1,borderWidth:3,borderColor:F.red},white:{flex:1,borderWidth:2,borderColor:F.white},
 blue:{flex:1,borderWidth:3,borderColor:F.edge,backgroundColor:C.background},
 // Small flag is 3:2; wide band is only a decorative flag-color accent.
 band:{height:12,width:'100%'},flag:{width:36,height:24},
 ribbon:{minHeight:38,paddingVertical:6,paddingHorizontal:12,flexDirection:'row',alignItems:'center',backgroundColor:C.primary},
 country:{flex:1,flexShrink:1,marginHorizontal:10,color:C.onPrimary,fontSize:12,fontWeight:'700'},
 brand:{flexShrink:1,color:C.onPrimary,fontSize:12,fontWeight:'700'},body:{flex:1,backgroundColor:C.background}});
