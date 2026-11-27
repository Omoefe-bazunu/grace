import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { FileText, Play, Pause } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { usePlayer } from '@/contexts/PlayListContext'; // same player you already use
import { SafeAreaWrapper } from '@/components/ui/SafeAreaWrapper';
import { TopNavigation } from '@/components/TopNavigation';
import { AppText } from '@/components/ui/AppText';
import { getChoirMaterial } from '@/services/dataService';

const PARTS = ['soprano', 'alto', 'tenor', 'bass'];
const CARD_COLORS = {
  full: '#3B82F6', // blue
  soprano: '#EF4444', // red
  alto: '#F97316', // orange
  tenor: '#10B981', // green
  bass: '#8B5CF6', // purple
};

export default function ChoirDetailScreen() {
  const { id } = useLocalSearchParams();
  const { colors } = useTheme();
  const { translations } = useLanguage();
  const { currentSong, isPlaying } = usePlayer();

  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await getChoirMaterial(id);
        setMaterial(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const playAudio = (track, label) => {
    router.push({
      pathname: '/(tabs)/choir/player',
      params: { id, track, label },
    });
  };

  const isCurrent = (url) => currentSong?.audioUrl === url && isPlaying;

  if (loading || !material) {
    return (
      <SafeAreaWrapper>
        <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />
      </SafeAreaWrapper>
    );
  }

  return (
    <SafeAreaWrapper>
      <TopNavigation showBackButton />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText style={[styles.title, { color: colors.text }]}>
          {material.title}
        </AppText>

        {/* PDF / Sofa */}
        {material.pdfUrl ? (
          <TouchableOpacity
            style={[
              styles.pdfCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={() => Linking.openURL(material.pdfUrl)}
          >
            <FileText size={22} color={colors.primary} />
            <AppText style={[styles.pdfText, { color: colors.primary }]}>
              Open Sofa (PDF)
            </AppText>
          </TouchableOpacity>
        ) : null}

        {/* Full Song */}
        {material.fullSongUrl ? (
          <View
            style={[
              styles.partCard,
              {
                backgroundColor: CARD_COLORS.full + '1F',
                borderColor: CARD_COLORS.full + '66',
                marginBottom: 20,
              },
            ]}
          >
            <AppText style={[styles.partTitle, { color: CARD_COLORS.full }]}>
              FULL SONG
            </AppText>
            <TouchableOpacity
              style={[
                styles.audioBtn,
                { backgroundColor: CARD_COLORS.full, alignSelf: 'flex-start' },
              ]}
              onPress={() => playAudio('full', 'Full Song')}
            >
              {isCurrent(material.fullSongUrl) ? (
                <Pause size={16} color="#fff" />
              ) : (
                <Play size={16} color="#fff" />
              )}
              <AppText style={styles.audioBtnText}>Play Full Song</AppText>
            </TouchableOpacity>
          </View>
        ) : null}
        {/* Parts section header */}
        {PARTS.some(
          (p) => material.parts?.[p]?.scoreUrl || material.parts?.[p]?.wordsUrl,
        ) ? (
          <View style={styles.sectionHeader}>
            <View
              style={[styles.sectionLine, { backgroundColor: colors.border }]}
            />
            <AppText
              style={[styles.sectionLabel, { color: colors.textSecondary }]}
            >
              PARTS
            </AppText>
            <View
              style={[styles.sectionLine, { backgroundColor: colors.border }]}
            />
          </View>
        ) : null}

        {/* Parts */}
        {PARTS.map((part) => {
          const data = material.parts?.[part];
          if (!data) return null;
          const accent = CARD_COLORS[part];

          return (
            <View
              key={part}
              style={[
                styles.partCard,
                {
                  backgroundColor: accent + '1F',
                  borderColor: accent + '66',
                },
              ]}
            >
              <AppText style={[styles.partTitle, { color: accent }]}>
                {part.toUpperCase()}
              </AppText>

              <View style={styles.audioRow}>
                {data.scoreUrl && (
                  <TouchableOpacity
                    style={[styles.audioBtn, { backgroundColor: accent }]}
                    onPress={() =>
                      playAudio(`${part}:scoreUrl`, `${part} Score`)
                    }
                  >
                    {isCurrent(data.scoreUrl) ? (
                      <Pause size={16} color="#fff" />
                    ) : (
                      <Play size={16} color="#fff" />
                    )}
                    <AppText style={styles.audioBtnText}>Sofa</AppText>
                  </TouchableOpacity>
                )}

                {data.wordsUrl && (
                  <TouchableOpacity
                    style={[
                      styles.audioBtn,
                      { backgroundColor: accent + 'B3' },
                    ]}
                    onPress={() =>
                      playAudio(`${part}:wordsUrl`, `${part} Words`)
                    }
                  >
                    {isCurrent(data.wordsUrl) ? (
                      <Pause size={16} color="#fff" />
                    ) : (
                      <Play size={16} color="#fff" />
                    )}
                    <AppText style={styles.audioBtnText}>Words</AppText>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaWrapper>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 60 },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 20,
    textAlign: 'center',
  },
  pdfCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 24,
  },
  pdfText: { fontSize: 16, fontWeight: '600' },
  partCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  partTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  audioRow: { flexDirection: 'row', gap: 10 },
  audioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 16,
    gap: 12,
  },
  sectionLine: { flex: 1, height: 1 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  audioBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
});
