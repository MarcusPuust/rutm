import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_DEFAULT } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme/colors';
import type { RoutePoint } from '@/types';

interface RouteMapProps {
  route: RoutePoint[];
  isLive?: boolean; // true on Screen 13, false on Screens 14 & 18
  showRecenterButton?: boolean; // true on Screen 13
  style?: ViewStyle;
}

export function RouteMap({
  route,
  isLive = false,
  showRecenterButton = false,
  style,
}: RouteMapProps) {
  const mapRef = useRef<MapView | null>(null);

  const coords = useMemo(() => route.map((p) => ({ latitude: p.lat, longitude: p.lng })), [route]);

  const startPoint = coords[0];
  const currentPoint = coords[coords.length - 1];

  const recenterOnCurrent = () => {
    if (!currentPoint || !mapRef.current) return;
    mapRef.current.animateToRegion(
      {
        ...currentPoint,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      },
      300,
    );
  };

  useEffect(() => {
    if (isLive && currentPoint) {
      recenterOnCurrent();
    }
  }, [isLive, currentPoint?.latitude, currentPoint?.longitude]);

  useEffect(() => {
    if (!isLive && coords.length >= 2 && mapRef.current) {
      mapRef.current.fitToCoordinates(coords, {
        edgePadding: { top: 40, right: 40, bottom: 40, left: 40 },
        animated: false,
      });
    }
  }, [isLive, coords]);

  return (
    <View style={[styles.container, style]}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_DEFAULT}
        style={StyleSheet.absoluteFill}
        initialRegion={
          currentPoint
            ? {
                ...currentPoint,
                latitudeDelta: 0.006,
                longitudeDelta: 0.006,
              }
            : {
                latitude: 59.437,
                longitude: 24.7536,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              }
        }
      >
        {coords.length >= 2 && (
          <Polyline
            coordinates={coords}
            strokeColor={colors.ink}
            strokeWidth={4}
            lineCap="round"
            lineJoin="round"
          />
        )}

        {startPoint && (
          <Marker coordinate={startPoint} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.startDot} />
          </Marker>
        )}

        {currentPoint && (
          <Marker coordinate={currentPoint} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.currentWrapper}>
              <View style={styles.currentHalo} />
              <View style={styles.currentDot} />
            </View>
          </Marker>
        )}
      </MapView>

      {showRecenterButton && (
        <TouchableOpacity
          style={styles.recenterBtn}
          onPress={recenterOnCurrent}
          activeOpacity={0.8}
        >
          <Ionicons name="locate-outline" size={20} color={colors.ink} />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: colors.divider,
  },
  startDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.surface,
    borderWidth: 2.5,
    borderColor: colors.ink,
  },
  currentWrapper: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentHalo: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 14,
    backgroundColor: colors.ink,
    opacity: 0.16,
  },
  currentDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.accent,
    borderWidth: 2.5,
    borderColor: colors.ink,
  },
  recenterBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.ink,
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
});
