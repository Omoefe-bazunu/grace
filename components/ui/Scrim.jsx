import React from 'react';
import { View, StyleSheet } from 'react-native';

/**
 * Dependency-free vertical gradient overlay (transparent -> dark by default).
 *  from / to : opacity at the top / bottom (0-1)
 *  startAt   : fraction of the height where the fade begins (0-1)
 *  color     : "r,g,b"
 *  reverse   : true = dark at the top instead of the bottom
 */
export function Scrim({
  from = 0,
  to = 0.9,
  startAt = 0,
  color = '0,0,0',
  steps = 24,
  reverse = false,
  style,
}) {
  const bands = Array.from({ length: steps }, (_, i) => {
    const t = steps === 1 ? 1 : i / (steps - 1);
    const k = Math.min(1, Math.max(0, (t - startAt) / (1 - startAt || 1)));
    return from + (to - from) * k;
  });
  if (reverse) bands.reverse();

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      {bands.map((opacity, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            backgroundColor: `rgba(${color},${opacity.toFixed(3)})`,
          }}
        />
      ))}
    </View>
  );
}
