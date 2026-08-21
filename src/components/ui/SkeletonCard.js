// src/components/ui/SkeletonCard.js
import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { COLORS } from '../../constants/colors';

function Bone({ style }) {
  const opacity = useRef(new Animated.Value(0.2)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.5, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.2, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, [opacity]);
  return <Animated.View style={[{ backgroundColor: COLORS.border, borderRadius: 4, opacity }, style]} />;
}

export function SkeletonCard({ lines = 2 }) {
  return (
    <View style={styles.card}>
      <Bone style={styles.icon} />
      <View style={{ flex: 1, gap: 6 }}>
        <Bone style={{ height: 13, width: '60%' }} />
        {lines > 1 && <Bone style={{ height: 11, width: '40%' }} />}
      </View>
      <Bone style={{ width: 48, height: 13 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginHorizontal: 16, marginBottom: 8, borderRadius: 12, backgroundColor: COLORS.surface },
  icon: { width: 36, height: 36, borderRadius: 8 },
});
