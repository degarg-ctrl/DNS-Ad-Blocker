// src/components/ThreatBadge.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getThreatColor } from '../constants/threatColors';

export function ThreatBadge({ category, isDangerous }) {
  const theme = getThreatColor(category);
  return (
    <View style={[styles.badge, { backgroundColor: theme.bg }]}>
      {isDangerous && <View style={styles.dot} />}
      <Text style={[styles.label, { color: theme.text }]}>{theme.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  dot:   { width: 5, height: 5, borderRadius: 3, backgroundColor: '#F05454' },
  label: { fontSize: 10, fontWeight: '700', letterSpacing: 0.3, textTransform: 'uppercase' },
});
