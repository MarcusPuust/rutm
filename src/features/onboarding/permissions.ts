/**
 * Asukoha loa kontrollimine ja küsimine.
 * Vastutaja: Liige 3
 *
 * Ainult esiplaanil (trenni ajal). "Alati" luba taustal jälgimiseks küsitakse hiljem.
 *
 * Kasutus ekraanil 5 "Asukoht":
 *   const granted = await requestLocationPermission();
 */
import * as Location from 'expo-location';

/**
 * Kas kasutaja on asukoha lubanud?
 * @returns true, kui luba on olemas
 */
export async function hasLocationPermission(): Promise<boolean> {
  const { granted } = await Location.getForegroundPermissionsAsync();
  return granted;
}

/**
 * Küsib asukoha luba (näitab süsteemi akent, kui seda pole veel küsitud).
 * @returns true, kui kasutaja lubas
 */
export async function requestLocationPermission(): Promise<boolean> {
  if (await hasLocationPermission()) return true;
  const { granted } = await Location.requestForegroundPermissionsAsync();
  return granted;
}
