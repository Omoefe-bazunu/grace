import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

export function AudioPlayer({ url, title, duration }) {
  const { colors } = useTheme();

  const player = useAudioPlayer(url ? { uri: url } : null, {
    updateInterval: 500,
  });
  const status = useAudioPlayerStatus(player);

  const isPlaying = status.playing;
  const isBuffering = !status.isLoaded || status.isBuffering;
  const positionMillis = (status.currentTime || 0) * 1000;
  const durationMillis = (status.duration || 0) * 1000;

  // Reset to beginning when finished
  useEffect(() => {
    if (status.didJustFinish) {
      player.seekTo(0);
    }
  }, [status.didJustFinish]);

  const handlePlayPause = () => {
    if (!url) return;
    if (isPlaying) {
      player.pause();
    } else {
      player.play();
    }
  };

  const handleSeek = (value) => {
    if (!url) return;
    player.seekTo(Math.max(0, player.currentTime + value / 1000));
  };

  const formatTime = (millis) => {
    if (isNaN(millis) || millis === 0) return '0:00';
    const totalSeconds = Math.floor(millis / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  if (!url) {
    return (
      <View style={[styles.unavailable, { backgroundColor: colors.border }]}>
        <Text style={[styles.unavailableText, { color: colors.textSecondary }]}>
          Audio not available
        </Text>
      </View>
    );
  }

  const progress =
    durationMillis > 0 ? (positionMillis / durationMillis) * 100 : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.surface }]}>
      <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
        {title}
      </Text>

      {isBuffering && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      )}

      <View style={styles.controls}>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => handleSeek(-10000)}
        >
          <SkipBack size={20} color={colors.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.playButton, { backgroundColor: colors.primary }]}
          onPress={handlePlayPause}
        >
          {isPlaying ? (
            <Pause size={24} color="#FFFFFF" />
          ) : (
            <Play size={24} color="#FFFFFF" />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => handleSeek(10000)}
        >
          <SkipForward size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.timeContainer}>
        <Text style={[styles.time, { color: colors.textSecondary }]}>
          {formatTime(positionMillis)}
        </Text>
        <View
          style={[
            styles.progressBar,
            { backgroundColor: colors.textSecondary + '60' },
          ]}
        >
          <View
            style={[
              styles.progress,
              { backgroundColor: colors.primary, width: `${progress}%` },
            ]}
          />
        </View>
        <Text style={[styles.time, { color: colors.textSecondary }]}>
          {duration ? duration : formatTime(durationMillis)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  controlButton: {
    padding: 8,
    marginHorizontal: 12,
  },
  playButton: {
    borderRadius: 30,
    padding: 16,
    marginHorizontal: 12,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  time: {
    fontSize: 12,
    minWidth: 40,
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    marginHorizontal: 12,
  },
  progress: {
    height: '100%',
    borderRadius: 2,
  },
  unavailable: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginVertical: 8,
  },
  unavailableText: {
    fontStyle: 'italic',
  },
});
