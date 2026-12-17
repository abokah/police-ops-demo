import { returnToExistingOrNavigate } from '../services/navigationReturnCompatService';
import React from 'react';
import { Button, StyleSheet, Text, View } from 'react-native';

export default function CitizenHistoryScreen({ navigation }: any) {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Citizen History</Text>
      <Text style={styles.text}>
        View previously submitted help requests and reports.
      </Text>

      <Button
        title="Help Request History"
        onPress={() => navigation.navigate('CitizenHelpHistory')}
      />
      <View style={styles.spacer} />

      <Button
        title="Report History"
        onPress={() => navigation.navigate('CitizenReportHistory')}
      />
      <View style={styles.spacer} />

      <Button
        title="Back to Citizen Home"
        onPress={() => returnToExistingOrNavigate(navigation, 'CitizenHome')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 20 },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: 12 },
  text: { fontSize: 16, marginBottom: 20 },
  spacer: { height: 12 }
});