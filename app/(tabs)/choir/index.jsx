import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Search, ChevronRight } from 'lucide-react-native';
import { router } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { SafeAreaWrapper } from '@/components/ui/SafeAreaWrapper';
import { TopNavigation } from '@/components/TopNavigation';
import { AppText } from '@/components/ui/AppText';
import { getChoirMaterialsPaginated } from '@/services/dataService';
import debounce from 'lodash.debounce';

export default function ChoirRepositoryScreen() {
  const { colors } = useTheme();
  const { translations } = useLanguage();
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const loadMaterials = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
        setNextCursor(null);
      }
      const result = await getChoirMaterialsPaginated(
        15,
        isRefresh ? null : nextCursor,
      );

      if (isRefresh) {
        setMaterials(result.materials);
      } else {
        setMaterials((prev) => {
          const ids = new Set(prev.map((m) => m.id));
          const unique = result.materials.filter((m) => !ids.has(m.id));
          return [...prev, ...unique];
        });
      }
      setHasMore(result.hasMore);
      setNextCursor(result.nextCursor);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadMore = async () => {
    if (loadingMore || !hasMore || !nextCursor || searchQuery) return;
    setLoadingMore(true);
    try {
      const result = await getChoirMaterialsPaginated(15, nextCursor);
      setMaterials((prev) => {
        const ids = new Set(prev.map((m) => m.id));
        return [...prev, ...result.materials.filter((m) => !ids.has(m.id))];
      });
      setHasMore(result.hasMore);
      setNextCursor(result.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadMaterials(true);
  }, []);

  const filtered = searchQuery.trim()
    ? materials.filter((m) =>
        m.title?.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : materials;

  const renderItem = ({ item }) => (
    <TouchableOpacity
      activeOpacity={0.75}
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
      onPress={() => router.push(`/(tabs)/choir/${item.id}`)}
    >
      <AppText style={[styles.title, { color: colors.text }]} numberOfLines={2}>
        {item.title}
      </AppText>

      <View
        style={[styles.chevronWrap, { backgroundColor: colors.primary + '1F' }]}
      >
        <ChevronRight size={18} color={colors.primary} />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaWrapper>
      <TopNavigation showBackButton />

      <View
        style={[
          styles.searchBar,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Search size={18} color={colors.textSecondary} />
        <TextInput
          placeholder="Search songs..."
          placeholderTextColor={colors.textSecondary}
          style={[styles.input, { color: colors.text }]}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadMaterials(true)}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator color={colors.primary} style={{ margin: 16 }} />
          ) : null
        }
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              color={colors.primary}
              style={{ marginTop: 60 }}
            />
          ) : (
            <AppText style={[styles.empty, { color: colors.textSecondary }]}>
              No choir materials found
            </AppText>
          )
        }
      />
    </SafeAreaWrapper>
  );
}

const styles = StyleSheet.create({
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    gap: 10,
  },
  input: { flex: 1, fontSize: 15 },
  list: { padding: 16, paddingBottom: 40 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 1,
    elevation: 2,
  },
  title: {
    flex: 1,
    paddingRight: 12,
    fontSize: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  chevronWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  empty: { textAlign: 'center', marginTop: 60, fontSize: 15 },
});
