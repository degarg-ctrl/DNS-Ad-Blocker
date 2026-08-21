// src/screens/BlacklistScreen.js
import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, StatusBar, Alert, ActivityIndicator, RefreshControl,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useDNSStore } from '../store/dnsStore';
import { EmptyState } from '../components/ui/EmptyState';
import { COLORS } from '../constants/colors';

export function BlacklistScreen() {
  const { blacklist, loading, fetchBlacklist, addToBlacklist, removeFromBlacklist } = useDNSStore();
  const [domain, setDomain] = useState('');
  const [note,   setNote]   = useState('');
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { fetchBlacklist(); }, []);

  const handleAdd = async () => {
    if (!domain.trim()) return;
    setSaving(true);
    const result = await addToBlacklist(domain.trim(), note.trim());
    setSaving(false);
    if (result.success) {
      setDomain('');
      setNote('');
      setShowForm(false);
    } else {
      Alert.alert('Error', result.error || 'Could not add domain');
    }
  };

  const handleRemove = (item) => {
    Alert.alert(
      'Remove Domain',
      `Remove "${item.domain}" from your blacklist?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => removeFromBlacklist(item._id) },
      ]
    );
  };

  const renderItem = ({ item }) => (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <Text style={styles.domain}>{item.domain}</Text>
        {item.note ? <Text style={styles.note}>{item.note}</Text> : null}
      </View>
      <TouchableOpacity onPress={() => handleRemove(item)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Feather name="trash-2" size={15} color={COLORS.muted} />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bg} />

      <FlatList
        data={blacklist}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        ListHeaderComponent={
          <View>
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>Custom Blacklist</Text>
                <Text style={styles.sub}>{blacklist.length} domains</Text>
              </View>
              <TouchableOpacity style={styles.addBtn} onPress={() => setShowForm((v) => !v)}>
                <Feather name={showForm ? 'x' : 'plus'} size={18} color={COLORS.bg} />
              </TouchableOpacity>
            </View>

            {showForm && (
              <View style={styles.form}>
                <TextInput
                  style={styles.input}
                  value={domain}
                  onChangeText={setDomain}
                  placeholder="e.g. ads.example.com"
                  placeholderTextColor={COLORS.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
                <TextInput
                  style={[styles.input, { marginTop: 8 }]}
                  value={note}
                  onChangeText={setNote}
                  placeholder="Note (optional)"
                  placeholderTextColor={COLORS.muted}
                  maxLength={200}
                />
                <TouchableOpacity
                  style={[styles.saveBtn, saving && { opacity: 0.6 }]}
                  onPress={handleAdd}
                  disabled={saving}
                >
                  {saving
                    ? <ActivityIndicator color={COLORS.bg} size="small" />
                    : <Text style={styles.saveBtnText}>Add to Blacklist</Text>
                  }
                </TouchableOpacity>
              </View>
            )}

            {blacklist.length > 0 && (
              <Text style={styles.sectionLabel}>Blocked Domains</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          !showForm ? (
            <EmptyState
              icon="slash"
              title="No custom domains"
              subtitle={'Tap + to block a specific domain\nacross your entire device'}
            />
          ) : null
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading.blacklist} onRefresh={fetchBlacklist} tintColor={COLORS.accent} />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:         { flex: 1, backgroundColor: COLORS.bg },
  header:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 },
  title:        { fontSize: 22, fontWeight: '800', color: COLORS.text, letterSpacing: -0.3 },
  sub:          { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  addBtn:       { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center' },
  form:         { marginHorizontal: 16, marginBottom: 16, padding: 16, backgroundColor: COLORS.surface, borderRadius: 12 },
  input:        { backgroundColor: COLORS.surfaceAlt, borderRadius: 8, padding: 12, color: COLORS.text, fontSize: 14, borderWidth: 0.5, borderColor: COLORS.border },
  saveBtn:      { marginTop: 12, backgroundColor: COLORS.accent, borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  saveBtnText:  { fontSize: 14, fontWeight: '700', color: COLORS.bg },
  sectionLabel: { fontSize: 11, fontWeight: '600', color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.5, paddingHorizontal: 20, marginBottom: 8 },
  list:         { paddingBottom: 32 },
  row:          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 16, marginHorizontal: 16, marginBottom: 6, borderRadius: 10, backgroundColor: COLORS.surface },
  rowLeft:      { flex: 1, marginRight: 10 },
  domain:       { fontSize: 13, fontWeight: '600', color: COLORS.text, fontFamily: 'monospace' },
  note:         { fontSize: 11, color: COLORS.muted, marginTop: 2 },
});
