// src/components/DomainRow.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ThreatBadge } from './ThreatBadge';
import { COLORS } from '../constants/colors';
import { formatDistanceToNow } from 'date-fns';

export function DomainRow({ log }) {
  const timeAgo = log.timestamp
    ? formatDistanceToNow(new Date(log.timestamp), { addSuffix: true })
    : '';

  return (
    <View style={[styles.row, log.isDangerous && styles.dangerRow]}>
      <View style={styles.left}>
        <Text style={styles.domain} numberOfLines={1}>{log.domain}</Text>
        <Text style={styles.time}>{timeAgo}</Text>
      </View>
      <ThreatBadge category={log.category} isDangerous={log.isDangerous} />
    </View>
  );
}

const styles = StyleSheet.create({
  row:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 11, paddingHorizontal: 16, marginHorizontal: 16, marginBottom: 6, borderRadius: 10, backgroundColor: COLORS.surface },
  dangerRow: { borderLeftWidth: 2, borderLeftColor: COLORS.danger },
  left:      { flex: 1, marginRight: 10 },
  domain:    { fontSize: 13, fontWeight: '600', color: COLORS.text, fontFamily: 'monospace' },
  time:      { fontSize: 11, color: COLORS.muted, marginTop: 2 },
});
