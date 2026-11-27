import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  TouchableOpacity,
  Image,
  Animated,
  Easing,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Play, Pause, FastForward, Rewind, Repeat } from 'lucide-react-native';
import { setAudioModeAsync } from 'expo-audio';
import { useTheme } from '@/contexts/ThemeContext';
import { usePlayer } from '@/contexts/PlayListContext';
import { SafeAreaWrapper } from '@/components/ui/SafeAreaWrapper';
import { TopNavigation } from '@/components/TopNavigation';
import { AppText } from '@/components/ui/AppText';
import ChoirImage from '@/assets/images/songbg.jpg';
import { getChoirMaterial } from '@/services/dataService';

export default function ChoirPlayerScreen() {
  const { id, track, label } = useLocalSearchParams();
  const { colors } = useTheme();
  const {
    currentSong,
    isPlaying,
    playSong,
    togglePlayPause,
    position,
    duration,
    seek,
    isLooping,
    toggleLoop,
  } = usePlayer();

  const [material, setMaterial] = useState(null);
  const [loadingMaterial, setLoadingMaterial] = useState(true);

  const pulse = useRef(new Animated.Value(1)).current;

  // Fetch the material by id (URL never travels through router params)
  useEffect(() => {
    let active = true;
    setLoadingMaterial(true);
    getChoirMaterial(id)
      .then((data) => {
        if (active) setMaterial(data);
      })
      .catch((e) => console.error('Choir material error:', e))
      .finally(() => {
        if (active) setLoadingMaterial(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  // Resolve the audio URL from the track key:
  //   'full'            -> material.fullSongUrl
  //   'soprano:scoreUrl' -> material.parts.soprano.scoreUrl
  const url = useMemo(() => {
    if (!material) return null;
    if (track === 'full') return material.fullSongUrl || null;
    const [part, field] = String(track).split(':');
    return material.parts?.[part]?.[field] || null;
  }, [material, track]);

  const title = material?.title || '';
  const songId = `${id}-${label}`;
  const isCurrent = !!url && currentSong?.audioUrl === url;

  const buildSong = () => ({
    id: songId,
    title: `${title} – ${label}`,
    audioUrl: url,
    category: 'Choir',
  });

  useEffect(() => {
    setAudioModeAsync({
      shouldPlayInBackground: true,
      playsInSilentMode: true,
      interruptionMode: 'duckOthers',
      shouldRouteThroughEarpiece: false,
    }).catch((e) => console.error('Audio mode error:', e));
  }, []);

  // Start playback once the URL has been resolved
  useEffect(() => {
    if (!url || isCurrent) return;
    const song = buildSong();
    console.log('CHOIR PLAY URL:', url);
    playSong(song, [song]).catch((e) => console.error('Choir play error:', e));
  }, [url]);

  useEffect(() => {
    if (isCurrent && isPlaying) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1.05,
            duration: 1000,
            easing: Easing.ease,
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 1,
            duration: 1000,
            easing: Easing.ease,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    } else {
      pulse.stopAnimation();
      pulse.setValue(1);
    }
  }, [isPlaying, isCurrent]);

  const handlePlayPause = async () => {
    if (!url) return;
    if (isCurrent) {
      togglePlayPause();
    } else {
      const song = buildSong();
      await playSong(song, [song]);
    }
  };

  const formatTime = (millis) => {
    if (!millis || millis < 0) return '0:00';
    const minutes = Math.floor(millis / 60000);
    const seconds = Math.floor((millis % 60000) / 1000);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  if (loadingMaterial) {
    return (
      <SafeAreaWrapper>
        <TopNavigation showBackButton />
        <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />
      </SafeAreaWrapper>
    );
  }

  const displayIsPlaying = isCurrent ? isPlaying : false;
  const displayPosition = isCurrent ? position : 0;
  const displayDuration = isCurrent && duration ? duration : 1;

  return (
    <SafeAreaWrapper>
      <TopNavigation showBackButton />
      <ScrollView style={{ flex: 1, paddingHorizontal: 20 }}>
        <View style={{ alignItems: 'center', marginVertical: 20 }}>
          <Animated.View
            style={{
              transform: [{ scale: pulse }],
              borderRadius: 125,
              elevation: 10,
            }}
          >
            <Image
              source={ChoirImage}
              style={{
                width: 250,
                height: 250,
                borderRadius: 125,
                backgroundColor: '#fff',
              }}
            />
          </Animated.View>
        </View>

        <View style={{ alignItems: 'center', marginBottom: 30 }}>
          <AppText
            style={{
              fontSize: 24,
              fontWeight: 'bold',
              color: colors.text,
              textAlign: 'center',
            }}
          >
            {title}
          </AppText>
          <AppText style={{ fontSize: 16, color: colors.textSecondary }}>
            {label}
          </AppText>
        </View>

        <View style={{ marginBottom: 30 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: 10,
            }}
          >
            <AppText style={{ color: colors.textSecondary }}>
              {formatTime(displayPosition)}
            </AppText>
            <AppText style={{ color: colors.textSecondary }}>
              {formatTime(isCurrent ? duration : 0)}
            </AppText>
          </View>
          <View
            style={{
              height: 4,
              backgroundColor: colors.border,
              borderRadius: 2,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                width: `${Math.min(100, (displayPosition / displayDuration) * 100)}%`,
                height: '100%',
                backgroundColor: colors.primary,
              }}
            />
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 40,
            paddingHorizontal: 20,
          }}
        >
          <TouchableOpacity onPress={toggleLoop}>
            <Repeat
              color={isLooping ? colors.primary : colors.textSecondary}
              size={24}
            />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => isCurrent && seek(position - 10000)}>
            <Rewind color={colors.text} size={32} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handlePlayPause}
            style={{
              width: 70,
              height: 70,
              borderRadius: 35,
              backgroundColor: colors.primary,
              justifyContent: 'center',
              alignItems: 'center',
              elevation: 5,
            }}
          >
            {displayIsPlaying ? (
              <Pause color="#fff" size={32} />
            ) : (
              <Play color="#fff" size={32} />
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => isCurrent && seek(position + 10000)}>
            <FastForward color={colors.text} size={32} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaWrapper>
  );
}
