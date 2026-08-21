// src/screens/LogsScreen.js
import React, { useEffect } from 'react';
import { View, Text, FlatList, StyleSheet, SafeAreaView, StatusBar, RefreshControl } from 'react-native';
import { useDNSStore } from '../store/dnsStore';
import { DomainRow } from '../components/DomainRow';
import { SkeletonCard } from '../components/ui/SkeletonCard';
import { EmptyState } from '../components/ui/EmptyState';
import { COLORS } from '../constants/colors';

export function LogsScreen() {
  const { logs, loading, fetchLogs } = useDNSStore();

  useEffect(() => { fetchLogs(); }, []);

  if (loading.logs && logs.length === 0) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}><Text style={styles.title}>Block Logs</Text></View>
        {[1,2,3,4,5,6].map((i) => <SkeletonCard key={i} />)}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />
      <FlatList
        data={logs}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => <DomainRow log={item} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>Block Logs</Text>
            <Text style={styles.sub}>Last {logs.length} blocked queries</Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="check-circle" title="No blocks yet" subtitle="Blocked domains will appear here once your device uses ShieldDNS" />
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading.logs} onRefresh={fetchLogs} tintColor={COLORS.accent} />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 },
  title:  { fontSize: 22, fontWeight: '800', color: COLORS.text, letterSpacing: -0.3 },
  sub:    { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  list:   { paddingBottom: 32 },
});
