// src/components/StatCard.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';

export function StatCard({ label, value, icon, accentColor = COLORS.accent, sub }) {
  return (
    <View style={[styles.card, { borderTopColor: accentColor, borderTopWidth: 2 }]}>
      <View style={styles.row}>
        <Feather name={icon} size={14} color={accentColor} />
        <Text style={styles.label}>{label}</Text>
      </View>
      <Text style={[styles.value, { color: accentColor }]}>{value}</Text>
      {sub ? <Text style={styles.sub}>{sub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card:  { flex: 1, backgroundColor: COLORS.surface, borderRadius: 12, padding: 14 },
  row:   { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 8 },
  label: { fontSize: 10, fontWeight: '600', color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  value: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  sub:   { fontSize: 11, color: COLORS.muted, marginTop: 3 },
});
