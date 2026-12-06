import { useCallback, useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { distanceBetween, paceSecondsPerKm } from '@/features/tracking/geo';
import type { Activity, ActivityType, RoutePoint, Split } from '@/types';

export type GpsQuality = 'searching' | 'good' | 'weak' | 'denied';

export type NewActivityPayload = Omit<Activity, 'id' | 'userId' | 'sharedToTeam'>;

const MAX_ACCURACY_METERS = 35;
const MIN_STEP_METERS = 2;
const MAX_SPEED_MPS = 20; // ~72 km/h, filters GPS teleports even while biking

export function useWorkoutTracker(activityType: ActivityType) {
  const [isPaused, setIsPaused] = useState(false);
  const [gpsQuality, setGpsQuality] = useState<GpsQuality>('searching');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [distanceMeters, setDistanceMeters] = useState(0);
  const [route, setRoute] = useState<RoutePoint[]>([]);
  const [splits, setSplits] = useState<Split[]>([]);

  const isPausedRef = useRef(false);
  const justResumedRef = useRef(false);
  const elapsedRef = useRef(0);
  const distanceRef = useRef(0);
  const lastSplitKmRef = useRef(0);
  const lastSplitTimeRef = useRef(0);
  const startedAtRef = useRef<string>(new Date().toISOString());
  const subRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  //stops while paused
  useEffect(() => {
    if (isPaused) return;
    const intervalId = setInterval(() => {
      elapsedRef.current += 1;
      setElapsedSeconds(elapsedRef.current);
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isPaused]);

  // Foreground GPS watcher
  useEffect(() => {
    let mounted = true;

    async function startTracking() {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!mounted) return;

      if (status !== 'granted') {
        setGpsQuality('denied');
        return;
      }

      // Seed initial point quickly if available so RouteMap isn't blank on start
      const lastKnown = await Location.getLastKnownPositionAsync();
      if (mounted && lastKnown) {
        setRoute((prev) =>
          prev.length === 0
            ? [
                {
                  lat: lastKnown.coords.latitude,
                  lng: lastKnown.coords.longitude,
                  timestamp: lastKnown.timestamp,
                },
              ]
            : prev
        );
      }

      subRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 2000,
          distanceInterval: 3,
        },
        (loc) => {
          if (!mounted) return;

          const accuracy = loc.coords.accuracy ?? 99;
          setGpsQuality(accuracy <= 20 ? 'good' : 'weak');

          if (isPausedRef.current) return;
          if (accuracy > MAX_ACCURACY_METERS) return;

          const nextPoint: RoutePoint = {
            lat: loc.coords.latitude,
            lng: loc.coords.longitude,
            timestamp: loc.timestamp,
          };

          setRoute((prev) => {
            if (prev.length === 0) {
              return [nextPoint];
            }

            // First fix after resuming: anchor point without adding distance jumped while paused
            if (justResumedRef.current) {
              justResumedRef.current = false;
              return [...prev, nextPoint];
            }

            const lastPoint = prev[prev.length - 1];
            const deltaMeters = distanceBetween(lastPoint, nextPoint);

            if (deltaMeters < MIN_STEP_METERS) {
              return prev;
            }

            const deltaSeconds = Math.max(
              1,
              (nextPoint.timestamp - lastPoint.timestamp) / 1000
            );
            if (deltaMeters / deltaSeconds > MAX_SPEED_MPS) {
              return prev;
            }

            const nextDistance = distanceRef.current + deltaMeters;
            distanceRef.current = nextDistance;
            setDistanceMeters(nextDistance);

            const completedKm = Math.floor(nextDistance / 1000);
            if (completedKm > lastSplitKmRef.current) {
              const splitPaceSeconds =
                elapsedRef.current - lastSplitTimeRef.current;
              lastSplitKmRef.current = completedKm;
              lastSplitTimeRef.current = elapsedRef.current;

              setSplits((prevSplits) => [
                ...prevSplits,
                { km: completedKm, paceSeconds: splitPaceSeconds },
              ]);
            }

            return [...prev, nextPoint];
          });
        }
      );
    }

    startTracking();

    return () => {
      mounted = false;
      subRef.current?.remove();
      subRef.current = null;
    };
  }, []);

  const pause = useCallback(() => {
    setIsPaused(true);
  }, []);

  const resume = useCallback(() => {
    justResumedRef.current = true;
    setIsPaused(false);
  }, []);

  const finish = useCallback((): NewActivityPayload => {
    subRef.current?.remove();
    subRef.current = null;

    return {
      type: activityType,
      startedAt: startedAtRef.current,
      durationSeconds: elapsedRef.current,
      distanceMeters: Math.round(distanceRef.current),
      route,
      splits,
    };
  }, [activityType, route, splits]);

  const paceSecPerKm = paceSecondsPerKm(elapsedSeconds, distanceMeters);

  return {
    isPaused,
    gpsQuality,
    elapsedSeconds,
    distanceMeters,
    paceSecPerKm,
    route,
    splits,
    pause,
    resume,
    finish,
  };
}