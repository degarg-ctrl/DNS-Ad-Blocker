// src/components/BlockToggle.js
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../constants/colors';

export function BlockToggle({ isBlocking, onToggle, loading }) {
  const color  = isBlocking ? COLORS.accent : COLORS.muted;
  const label  = isBlocking ? 'Blocking Active' : 'Blocking Paused';
  const sublabel = isBlocking ? 'Tap to pause' : 'Tap to resume';

  return (
    <View style={styles.wrap}>
      {/* Outer glow ring */}
      <View style={[styles.ring, { borderColor: color + '40' }]}>
        <TouchableOpacity
          style={[styles.btn, { backgroundColor: color + '18', borderColor: color }]}
          onPress={onToggle}
          disabled={loading}
          activeOpacity={0.75}
        >
          {loading
            ? <ActivityIndicator color={color} size="large" />
            : <Feather name={isBlocking ? 'shield' : 'shield-off'} size={44} color={color} />
          }
        </TouchableOpacity>
      </View>
      <Text style={[styles.label, { color }]}>{label}</Text>
      <Text style={styles.sub}>{sublabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap:  { alignItems: 'center', gap: 12, paddingVertical: 8 },
  ring:  { width: 140, height: 140, borderRadius: 70, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  btn:   { width: 112, height: 112, borderRadius: 56, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
  sub:   { fontSize: 12, color: COLORS.muted },
});
