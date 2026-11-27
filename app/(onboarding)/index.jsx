import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLanguage } from '@/contexts/LanguageContext';

import logoscreen from '../../assets/images/LOGO.png';
import cloudBG from '../../assets/images/CLOUD.png';

export default function OnboardingScreen() {
  const { translations } = useLanguage();

  const navigateToNextScreen = async () => {
    try {
      await AsyncStorage.setItem('hasSeenOnboarding', 'true');
    } catch (error) {
      console.error('Failed to save onboarding status:', error);
    }
    router.replace('/(tabs)/home');
  };

  return (
    <View style={styles.container}>
      <Image
        source={cloudBG}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
      />

      <LinearGradient
        colors={['rgba(0,0,0,0.2)', '#113c83CC', '#022e68']}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.content}>
        <View style={styles.glowContainer}>
          <Image
            source={logoscreen}
            style={styles.foregroundImage}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.subtitle}>
          {translations.onboardingSubtitle1?.toUpperCase()}
        </Text>
        <Text style={styles.title}>{translations.onboardingTitle1}</Text>
        <Text style={styles.subtitle}>{translations.onboardingTagline}</Text>
        <Text style={styles.description}>{translations.onboardingDesc1}</Text>
      </View>

      <View style={styles.bottomControls}>
        <TouchableOpacity
          onPress={navigateToNextScreen}
          style={styles.nextButton}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#ffffff', '#f0f0f0']}
            style={styles.nextButtonGradient}
          >
            <Text style={[styles.nextButtonText, { color: '#022e68' }]}>
              {translations.startBtn || 'START'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#022e68',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingBottom: 120, // extra space so content doesn't sit under the button
  },
  glowContainer: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 100,
    marginBottom: 40,
  },
  foregroundImage: {
    width: 160,
    height: 160,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 2,
    marginBottom: 8,
    textAlign: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 2,
    lineHeight: 32,
  },
  description: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    lineHeight: 24,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center', // ← centers the button horizontally
    paddingHorizontal: 40,
  },
  nextButton: {
    width: '100%', // ← spreads across the available width
    maxWidth: 320, // optional max width so it doesn't get too wide on tablets
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  nextButtonGradient: {
    height: 56,
    borderRadius: 28, // ← rounded rectangle (pill shape)
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  nextButtonText: {
    fontWeight: 'bold',
    fontSize: 16,
    letterSpacing: 1,
  },
});
