import { Tabs } from 'expo-router';
import { Platform, Text } from 'react-native';
import {
  Home as HomeIcon,
  Music,
  Mic,
  Video,
  User,
  Podcast,
  Archive,
  MapIcon,
} from 'lucide-react-native';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import { MapMarker } from 'react-native-maps';

export default function TabLayout() {
  const { translations } = useLanguage();
  const { colors, isDark } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: Platform.OS === 'ios' ? 88 : 68,
          paddingTop: 8,
          paddingBottom: Platform.OS === 'ios' ? 28 : 12,
          elevation: isDark ? 0 : 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: isDark ? 0 : 0.05,
          shadowRadius: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
          allowFontScaling: false,
        },
        tabBarAllowFontScaling: false,
        tabBarScrollEnabled: true,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: translations.home,
          tabBarIcon: ({ color }) => (
            <HomeIcon size={24} color={color} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="sermons"
        options={{
          title: translations.sermons,
          tabBarIcon: ({ color }) => (
            <Mic size={24} color={color} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="songs"
        options={{
          title: translations.songs,
          tabBarIcon: ({ color }) => (
            <Music size={24} color={color} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="animations"
        options={{
          title: translations.animations,
          tabBarIcon: ({ color }) => (
            <Video size={24} color={color} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="live"
        options={{
          href: null,
          title: translations.live,
          tabBarIcon: ({ color }) => (
            <Podcast size={24} color={color} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="directory"
        options={{
          title: translations.directory,
          tabBarIcon: ({ color }) => (
            <MapIcon size={24} color={color} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="archive"
        options={{
          title: translations.archive,
          tabBarIcon: ({ color }) => (
            <Archive size={24} color={color} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          href: null,
          title: translations.profile,
          tabBarIcon: ({ color }) => (
            <User size={24} color={color} strokeWidth={2.2} />
          ),
        }}
      />
      <Tabs.Screen
        name="choir"
        options={{
          href: null, // ← this hides it from the tab bar
          title: translations.Choir || 'Choir',
        }}
      />
    </Tabs>
  );
}
