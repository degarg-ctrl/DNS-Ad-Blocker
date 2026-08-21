// src/components/TopDomainsChart.js
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { format } from 'date-fns';
import { COLORS } from '../constants/colors';

const CHART_WIDTH = Dimensions.get('window').width - 64;

export function TopDomainsChart({ history }) {
  const data = useMemo(() => {
    if (!history || !Array.isArray(history) || history.length === 0) return [];
    return history.map((d) => {
      let label = '';
      try {
        const dateObj = new Date(d.date ? `${d.date}T00:00:00` : Date.now());
        label = isNaN(dateObj.getTime()) ? '' : format(dateObj, 'EEE');
      } catch {
        label = '';
      }
      return {
        value:      Number(d.totalBlocked) || 0,
        label,
        frontColor: (d.totalBlocked || 0) > 0 ? COLORS.accent : COLORS.border,
      };
    });
  }, [history]);

  if (data.length === 0) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>Blocked — Last 7 Days</Text>
      <BarChart
        data={data}
        width={CHART_WIDTH}
        height={130}
        barWidth={28}
        spacing={14}
        roundedTop
        hideRules={false}
        rulesColor={COLORS.border}
        rulesType="dashed"
        xAxisColor={COLORS.border}
        yAxisColor="transparent"
        yAxisTextStyle={{ color: COLORS.muted, fontSize: 9 }}
        xAxisLabelTextStyle={{ color: COLORS.muted, fontSize: 10, fontWeight: '600' }}
        noOfSections={3}
        isAnimated
        animationDuration={500}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap:  { marginHorizontal: 16, marginBottom: 16, backgroundColor: COLORS.surface, borderRadius: 14, paddingTop: 14, paddingBottom: 10, paddingHorizontal: 16 },
  title: { fontSize: 11, fontWeight: '600', color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },
});
