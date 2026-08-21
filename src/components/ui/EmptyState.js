// src/components/ui/EmptyState.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';

export function EmptyState({ icon = 'inbox', title, subtitle }) {
  return (
    <View style={styles.wrap}>
      <Feather name={icon} size={40} color={COLORS.border} />
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap:  { alignItems: 'center', justifyContent: 'center', paddingTop: 64, gap: 10 },
  title: { fontSize: 15, fontWeight: '600', color: COLORS.muted },
  sub:   { fontSize: 13, color: COLORS.border, textAlign: 'center', paddingHorizontal: 32 },
});
