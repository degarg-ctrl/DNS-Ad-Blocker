// src/screens/DashboardScreen.js
import React, { useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, SafeAreaView, StatusBar, RefreshControl } from 'react-native';
import { useDNSStore } from '../store/dnsStore';
import { BlockToggle } from '../components/BlockToggle';
import { StatCard } from '../components/StatCard';
import { TopDomainsChart } from '../components/TopDomainsChart';
import { COLORS } from '../constants/colors';

export function DashboardScreen() {
  const { stats, history, isBlocking, blocklistSize, loading, fetchStats, fetchSettings, toggleBlocking } = useDNSStore();

  useEffect(() => {
    fetchSettings();
    fetchStats();
  }, []);

  const todayBlocked   = stats?.today?.totalBlocked   ?? '—';
  const allTimeBlocked = stats?.allTime?.totalBlocked  ?? '—';
  const dangerousCount = stats?.allTime?.dangerousCount ?? '—';

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading.stats}
            onRefresh={() => { fetchSettings(); fetchStats(); }}
            tintColor={COLORS.accent}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.wordmark}>ShieldDNS</Text>
          <Text style={styles.tagline}>DNS-level protection</Text>
        </View>

        {/* Toggle */}
        <View style={styles.toggleWrap}>
          <BlockToggle isBlocking={isBlocking} onToggle={toggleBlocking} loading={false} />
        </View>

        {/* Blocklist size pill */}
        <View style={styles.pillWrap}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>
              {blocklistSize ? blocklistSize.toLocaleString() : '—'} domains in blocklist
            </Text>
          </View>
        </View>

        {/* Stat cards */}
        <View style={styles.cards}>
          <StatCard label="Today"      value={String(todayBlocked)}   icon="slash"       accentColor={COLORS.accent} />
          <StatCard label="All Time"   value={String(allTimeBlocked)}  icon="shield"      accentColor={COLORS.info} />
          <StatCard label="Dangerous"  value={String(dangerousCount)}  icon="alert-circle" accentColor={COLORS.danger} />
        </View>

        {/* 7-day chart */}
        <TopDomainsChart history={history} />

        {/* Setup hint */}
        <View style={styles.hint}>
          <Text style={styles.hintTitle}>Android Setup</Text>
          <Text style={styles.hintText}>
            Go to Settings → Network → Private DNS → enter your Railway hostname to activate blocking on your device.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:        { flex: 1, backgroundColor: COLORS.bg },
  scroll:      { paddingBottom: 40 },
  header:      { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 },
  wordmark:    { fontSize: 26, fontWeight: '900', color: COLORS.text, letterSpacing: 2 },
  tagline:     { fontSize: 12, color: COLORS.muted, marginTop: 2, letterSpacing: 0.5 },
  toggleWrap:  { alignItems: 'center', paddingVertical: 16 },
  pillWrap:    { alignItems: 'center', marginBottom: 24 },
  pill:        { backgroundColor: COLORS.surface, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, borderWidth: 0.5, borderColor: COLORS.border },
  pillText:    { fontSize: 12, color: COLORS.muted, fontWeight: '500' },
  cards:       { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 16 },
  hint:        { marginHorizontal: 16, marginTop: 8, backgroundColor: COLORS.surface, borderRadius: 12, padding: 16, borderLeftWidth: 2, borderLeftColor: COLORS.info },
  hintTitle:   { fontSize: 13, fontWeight: '700', color: COLORS.info, marginBottom: 6 },
  hintText:    { fontSize: 12, color: COLORS.muted, lineHeight: 18 },
});
