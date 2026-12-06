/**
 * Ekraan 11: Salvestus
 * Vastutaja: Liige 4
 *
 * Rütm ↔ Kaart vaade, Paus/Jätka (ekraanid 11–13).
 *
 * TODO: asenda PlaceholderScreen päris sisuga. Loogika tuleb src/features/ alla,
 * ekraan ise jääb võimalikult õhukeseks (ainult paigutus ja komponendid).
 */
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '@/theme/colors';
import { formatDistance, formatDuration, formatPace } from '@/lib/format';
import { RouteMap } from '@/components/ui/RouteMap';
import { useWorkoutTracker, type GpsQuality } from '@/features/tracking/useWorkoutTracker';
import type { ActivityType } from '@/types';
import { saveActivityToSupabase } from '@/features/tracking/saveActivity';

const ACTIVITY_LABELS: Record<ActivityType, string> = {
  run: 'Jooks',
  walk: 'Kõnd',
  bike: 'Ratas',
};

const GPS_LABELS: Record<GpsQuality, string> = {
  good: 'GPS hea',
  weak: 'GPS nõrk',
  searching: 'Otsib GPS-i',
  denied: 'GPS puudub',
};

const RING_SIZE = 236;
const STROKE = 16;
const RADIUS = (RING_SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function normalizeActivityType(raw?: string | string[]): ActivityType {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'walk' || value === 'bike' || value === 'run') {
    return value;
  }
  return 'run';
}

export default function ActiveTrackingScreen() {
  const params = useLocalSearchParams<{ type?: string | string[] }>();
  const activityType = normalizeActivityType(params.type);

  const [tab, setTab] = useState<'rhythm' | 'map'>('rhythm');
  const [isSaving, setIsSaving] = useState(false);

  const {
    isPaused,
    gpsQuality,
    elapsedSeconds,
    distanceMeters,
    paceSecPerKm,
    route,
    pause,
    resume,
    finish,
  } = useWorkoutTracker(activityType);

  const targetSeconds = 20 * 60;
  const progress = Math.min(1, elapsedSeconds / targetSeconds);
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);
  const dayComplete = elapsedSeconds >= targetSeconds;

  const formattedTime = formatDuration(elapsedSeconds);
  const formattedDist = formatDistance(distanceMeters);
  const formattedPace = isPaused ? '–' : formatPace(paceSecPerKm);

  const handleFinish = () => {
    if (isSaving) return;

    Alert.alert('Lõpeta trenn?', 'Kas soovid trenni salvestada?', [
      { text: 'Tühista', style: 'cancel' },
      {
        text: 'Lõpeta',
        onPress: async () => {
          try {
            setIsSaving(true);
            const payload = finish();
            const savedActivity = await saveActivityToSupabase(payload);

            router.replace({
              pathname: '/record/summary',
              params: { activity: JSON.stringify(savedActivity) },
            });
          } catch (err) {
            setIsSaving(false);
            Alert.alert(
              'Salvestamine ebaõnnestus',
              err instanceof Error ? err.message : 'Proovi uuesti.',
            );
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Top Status Bar */}
        <View style={styles.topRow}>
          <View style={styles.statusLeft}>
            {isPaused ? (
              <Ionicons name="pause" size={14} color={colors.ink} />
            ) : (
              <View style={styles.recordingDot} />
            )}
            <Text style={styles.statusText}>
              {ACTIVITY_LABELS[activityType]} · {isPaused ? 'peatatud' : 'salvestab'}
            </Text>
          </View>
          <Text style={styles.gpsQuality}>{GPS_LABELS[gpsQuality]}</Text>
        </View>

        {/* Segmented Control: Rütm | Kaart */}
        <View style={styles.segmented}>
          <Pressable
            style={[styles.segmentBtn, tab === 'rhythm' && styles.segmentActive]}
            onPress={() => setTab('rhythm')}
          >
            <Text style={styles.segmentText}>Rütm</Text>
          </Pressable>
          <Pressable
            style={[styles.segmentBtn, tab === 'map' && styles.segmentActive]}
            onPress={() => setTab('map')}
          >
            <Text style={styles.segmentText}>Kaart</Text>
          </Pressable>
        </View>

        {/* Main Content */}
        {tab === 'rhythm' ? (
          <View style={styles.rhythmContent}>
            {/* Screens 11 & 12: Circular Timer Ring */}
            <View style={styles.ringWrapper}>
              <Svg width={RING_SIZE} height={RING_SIZE}>
                <Circle
                  cx={RING_SIZE / 2}
                  cy={RING_SIZE / 2}
                  r={RADIUS}
                  stroke={colors.divider}
                  strokeWidth={STROKE}
                  fill="none"
                />
                <Circle
                  cx={RING_SIZE / 2}
                  cy={RING_SIZE / 2}
                  r={RADIUS}
                  stroke={colors.accent}
                  strokeWidth={STROKE}
                  fill="none"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  rotation="-90"
                  origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
                />
              </Svg>
              <View style={styles.ringCenter}>
                <Text style={[styles.timerLarge, isPaused && styles.mutedText]}>
                  {formattedTime}
                </Text>
                <Text style={styles.ringSubtitle}>
                  {isPaused ? 'Aeg seisab' : dayComplete ? 'Päev on täis ✓' : 'Rütm sees'}
                </Text>
              </View>
            </View>

            {/* 2 Metric Cards */}
            <View style={styles.metricsRowTwo}>
              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>Distants</Text>
                <Text style={[styles.metricValue, isPaused && styles.mutedText]}>
                  {formattedDist}
                </Text>
              </View>
              <View style={styles.metricCard}>
                <Text style={styles.metricLabel}>Tempo</Text>
                <View style={styles.paceRow}>
                  <Text style={[styles.metricValue, isPaused && styles.mutedText]}>
                    {formattedPace}
                  </Text>
                  <Text style={styles.paceUnit}> /km</Text>
                </View>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.mapContent}>
            {/* Screen 13: RouteMap + 3 compact cards */}
            <RouteMap route={route} isLive={!isPaused} showRecenterButton style={styles.mapBox} />

            <View style={styles.metricsRowThree}>
              <View style={styles.compactCard}>
                <Text style={styles.metricLabel}>Aeg</Text>
                <Text style={styles.compactValue}>{formattedTime}</Text>
              </View>
              <View style={styles.compactCard}>
                <Text style={styles.metricLabel}>Distants</Text>
                <Text style={styles.compactValue}>{formattedDist}</Text>
              </View>
              <View style={styles.compactCard}>
                <Text style={styles.metricLabel}>Tempo</Text>
                <View style={styles.paceRow}>
                  <Text style={styles.compactValue}>{formattedPace}</Text>
                  <Text style={styles.compactUnit}> /km</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Bottom Action Buttons */}
        <View style={styles.bottomActions}>
          <Pressable
            style={[styles.actionBtn, isPaused ? styles.resumeBtn : styles.pauseBtn]}
            onPress={isPaused ? resume : pause}
            disabled={isSaving}
          >
            {isPaused && <Ionicons name="play" size={16} color={colors.onDark} />}
            <Text style={isPaused ? styles.resumeText : styles.pauseText}>
              {isPaused ? 'Jätka' : 'Paus'}
            </Text>
          </Pressable>

          <Pressable
            style={[styles.actionBtn, styles.finishBtn]}
            onPress={handleFinish}
            disabled={isSaving}
          >
            <Text style={styles.finishText}>{isSaving ? 'Salvestab...' : 'Lõpeta'}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 20 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.accent,
    borderWidth: 1.5,
    borderColor: colors.ink,
  },
  statusText: { fontSize: 14, fontWeight: '700', color: colors.ink },
  gpsQuality: { fontSize: 13, color: colors.muted },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 999,
    padding: 4,
    marginBottom: 24,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 999,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: colors.accent },
  segmentText: { fontSize: 15, fontWeight: '700', color: colors.ink },
  rhythmContent: { flex: 1, justifyContent: 'space-between', paddingVertical: 12 },
  ringWrapper: {
    alignSelf: 'center',
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: { position: 'absolute', alignItems: 'center' },
  timerLarge: { fontSize: 46, fontWeight: '800', color: colors.ink },
  ringSubtitle: { fontSize: 14, color: colors.inkSoft, marginTop: 4 },
  mutedText: { color: colors.muted },
  metricsRowTwo: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  metricCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
  },
  metricLabel: { fontSize: 13, color: colors.muted, marginBottom: 6 },
  metricValue: { fontSize: 24, fontWeight: '800', color: colors.ink },
  paceRow: { flexDirection: 'row', alignItems: 'baseline' },
  paceUnit: { fontSize: 14, color: colors.muted, fontWeight: '500' },
  mapContent: { flex: 1, gap: 14, marginBottom: 16 },
  mapBox: { flex: 1 },
  metricsRowThree: { flexDirection: 'row', gap: 10 },
  compactCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 14,
  },
  compactValue: { fontSize: 19, fontWeight: '800', color: colors.ink },
  compactUnit: { fontSize: 12, color: colors.muted },
  bottomActions: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flex: 1,
    height: 56,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  pauseBtn: {
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.ink,
  },
  resumeBtn: { backgroundColor: colors.ink },
  finishBtn: { backgroundColor: colors.accent },
  pauseText: { fontSize: 16, fontWeight: '700', color: colors.ink },
  resumeText: { fontSize: 16, fontWeight: '700', color: colors.onDark },
  finishText: { fontSize: 16, fontWeight: '700', color: colors.ink },
});
