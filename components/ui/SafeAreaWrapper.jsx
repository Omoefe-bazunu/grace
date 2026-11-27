import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function SafeAreaWrapper({ children, style, edges = ['bottom'] }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  // Use ~55% of the real top inset (feels balanced on most devices)
  const topPadding = Math.max(insets.top * 0.85, 14);

  return (
    <SafeAreaView
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: topPadding,
        },
        style,
      ]}
      edges={edges}
    >
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
