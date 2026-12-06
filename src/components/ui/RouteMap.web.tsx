import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors } from '@/theme/colors';
import type { RoutePoint } from '@/types';

interface RouteMapProps {
  route: RoutePoint[];
  isLive?: boolean;
  showRecenterButton?: boolean;
  style?: ViewStyle;
}

export function RouteMap({ route, style }: RouteMapProps) {
  return (
    <View style={[styles.container, style]}>
      <Text style={styles.title}>Kaart on saadaval mobiilis (iOS / Android)</Text>
      <Text style={styles.subtitle}>Salvestatud GPS-punkte: {route.length}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    backgroundColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    minHeight: 220,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: colors.muted,
  },
});
