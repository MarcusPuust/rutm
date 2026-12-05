/**
 * Ekraan 10: Vali tegevus
 * Vastutaja: Liige 4
 *
 * Jooks / Kõnd / Ratas, nupp Alusta.
 *
 * TODO: asenda PlaceholderScreen päris sisuga. Loogika tuleb src/features/ alla,
 * ekraan ise jääb võimalikult õhukeseks (ainult paigutus ja komponendid).
 */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/theme/colors';
import type { ActivityType } from '@/types';

const ACTIVITIES: {
  id: ActivityType;
  label: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}[] = [
  { id: 'run', label: 'Jooks', icon: 'run' },
  { id: 'walk', label: 'Kõnd', icon: 'walk' },
  { id: 'bike', label: 'Ratas', icon: 'bike' },
];

export default function SelectActivityScreen() {
  const [selected, setSelected] = useState<ActivityType>('run');
  const [gpsStatus, setGpsStatus] = useState<'checking' | 'ready' | 'unavailable'>('checking');

  useEffect(() => {
    let mounted = true;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!mounted) return;

      if (status !== 'granted') {
        setGpsStatus('unavailable');
        return;
      }

      const enabled = await Location.hasServicesEnabledAsync();
      if (mounted) {
        setGpsStatus(enabled ? 'ready' : 'unavailable');
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const handleStart = () => {
    router.replace({
      pathname: '/record/active',
      params: { type: selected },
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Ülemine riba */}
        <View style={styles.header}>
          <Pressable style={styles.closeBtn} onPress={() => router.back()}>
            <Ionicons name="close" size={22} color={colors.ink} />
          </Pressable>

          <View style={styles.gpsBadge}>
            <View
              style={[
                styles.gpsDot,
                {
                  backgroundColor:
                    gpsStatus === 'ready'
                      ? colors.inkSoft
                      : gpsStatus === 'unavailable'
                        ? colors.danger
                        : colors.border,
                },
              ]}
            />
            <Text style={styles.gpsText}>
              {gpsStatus === 'ready'
                ? 'GPS valmis'
                : gpsStatus === 'unavailable'
                  ? 'GPS puudub'
                  : 'Otsib GPS-i'}
            </Text>
          </View>
        </View>

        {/* Pealkiri */}
        <Text style={styles.title}>Mida täna teed?</Text>

        {/* Tegevuse valikud */}
        <View style={styles.list}>
          {ACTIVITIES.map((item) => {
            const isSelected = selected === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setSelected(item.id)}
                style={[
                  styles.optionCard,
                  isSelected ? styles.optionSelected : styles.optionUnselected,
                ]}
              >
                <View
                  style={[
                    styles.iconCircle,
                    { backgroundColor: isSelected ? colors.ink : colors.background },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={22}
                    color={isSelected ? colors.accent : colors.ink}
                  />
                </View>
                <Text style={styles.optionLabel}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Alumine nupp */}
        <View style={styles.footer}>
          <Pressable style={styles.startBtn} onPress={handleStart}>
            <Text style={styles.startBtnText}>Alusta</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gpsDot: { width: 8, height: 8, borderRadius: 4 },
  gpsText: { fontSize: 13, color: colors.muted, fontWeight: '500' },
  title: { fontSize: 30, fontWeight: '800', color: colors.ink, marginBottom: 22 },
  list: { gap: 14 },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 28,
    gap: 16,
  },
  optionSelected: {
    backgroundColor: colors.accent,
    borderWidth: 1.5,
    borderColor: colors.ink,
  },
  optionUnselected: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: { fontSize: 18, fontWeight: '700', color: colors.ink },
  footer: { marginTop: 'auto' },
  startBtn: {
    height: 58,
    borderRadius: 999,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startBtnText: { fontSize: 17, fontWeight: '700', color: colors.ink },
});
