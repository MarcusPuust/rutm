/** Sisselogitud kasutaja profiili, nime, eesmärkide ja pildi haldus Supabase'is. */
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { isAuthSessionMissingError, type User } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';
import type { ProfileRow, ProfileUpdate } from '@/types/database';

type ProfileState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'error'; message: string }
  | { status: 'ready'; profile: ProfileRow; email: string | null; avatarUrl: string | null };

/** Google'i pilti kasutatakse ainult kuvamiseks, mitte õiguste kontrollimiseks. */
function googleAvatarUrl(user: User): string | null {
  const value: unknown = user.user_metadata.avatar_url ?? user.user_metadata.picture;
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      (url.hostname === 'googleusercontent.com' || url.hostname.endsWith('.googleusercontent.com'))
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

/** Storage'i objektitee ei ole avalik URL; lugemiseks luuakse tunniajane allkirjastatud link. */
async function resolveAvatarUrl(path: string | null, user: User): Promise<string | null> {
  if (path === `${user.id}/avatar.jpg`) {
    try {
      const { data, error } = await getSupabase()
        .storage.from('avatars')
        .createSignedUrl(path, 3600);
      if (!error && data?.signedUrl) return data.signedUrl;
    } catch {
      // Pildi laadimise tõrge ei takista ülejäänud profiili kasutamist.
    }
  }
  return googleAvatarUrl(user);
}

/** Laeb enda profiili vahekaardi avamisel; vana konto hilinenud vastust ei kuvata. */
export function useProfile() {
  const [state, setState] = useState<ProfileState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      let sequence = attempt;
      let unsubscribe: (() => void) | undefined;

      /** Kontrollib kasutajat Auth serveris ja loeb ainult tema ID-ga profiilirea. */
      async function load(): Promise<void> {
        const request = ++sequence;
        setState({ status: 'loading' });
        try {
          const client = getSupabase();
          const {
            data: { user },
            error: authError,
          } = await client.auth.getUser();
          if (!active || request !== sequence) return;
          if (authError && !isAuthSessionMissingError(authError)) throw authError;
          if (!user) {
            setState({ status: 'signed-out' });
            return;
          }

          const { data: profile, error } = await client
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();
          if (!active || request !== sequence) return;
          if (error) throw error;
          const avatarUrl = profile ? await resolveAvatarUrl(profile.avatar_url, user) : null;
          if (!active || request !== sequence) return;
          setState(
            profile
              ? { status: 'ready', profile, email: user.email ?? null, avatarUrl }
              : {
                  status: 'error',
                  message: 'Sinu kontoga seotud profiili ei leitud. Proovi uuesti.',
                },
          );
        } catch {
          if (active && request === sequence) {
            setState({
              status: 'error',
              message: 'Profiili laadimine ebaõnnestus. Kontrolli ühendust ja proovi uuesti.',
            });
          }
        }
      }

      void load();
      try {
        const {
          data: { subscription },
        } = getSupabase().auth.onAuthStateChange((event) => {
          if (!active || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return;
          // Callback'is ei tee Auth päringuid: uus Reacti render käivitab laadimise.
          sequence += 1;
          setState({ status: 'loading' });
          setAttempt((value) => value + 1);
        });
        unsubscribe = () => subscription.unsubscribe();
      } catch {
        // Seadistusvea kuvab load; kuulajat ei õnnestunud sellisel juhul luua.
      }

      return () => {
        active = false;
        sequence += 1;
        unsubscribe?.();
      };
    }, [attempt]),
  );

  /** Uuendab ainult avatud profiili omaniku välju ja kasutab serveri tagastatud väärtusi. */
  async function saveValues(
    values: Pick<ProfileUpdate, 'name' | 'weekly_goal_days' | 'min_minutes'>,
  ): Promise<void> {
    if (state.status !== 'ready') throw new Error('Profiil ei ole laaditud.');
    const profileId = state.profile.id;
    const client = getSupabase();
    const {
      data: { user },
      error: authError,
    } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user || user.id !== profileId) throw new Error('Sisselogitud kasutaja on muutunud.');

    const { data: updated, error } = await client
      .from('profiles')
      .update(values)
      .eq('id', profileId)
      .select('*')
      .single();
    if (error) throw error;
    setState((current) =>
      current.status === 'ready' && current.profile.id === profileId
        ? { ...current, profile: updated }
        : current,
    );
  }

  /** Valideerib ja salvestab kuvatava nime. */
  async function saveName(name: string): Promise<void> {
    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length > 100) {
      throw new Error('Nimi peab olema 1–100 tähemärki.');
    }
    await saveValues({ name: trimmedName });
  }

  /** Salvestab mõlemad eesmärgid koos; piirid vastavad andmebaasi reeglitele. */
  async function saveGoals(weeklyGoalDays: number, minMinutes: number): Promise<void> {
    if (!Number.isInteger(weeklyGoalDays) || weeklyGoalDays < 2 || weeklyGoalDays > 5) {
      throw new Error('Nädala eesmärk peab olema 2–5 päeva.');
    }
    if (!Number.isInteger(minMinutes) || minMinutes < 1 || minMinutes > 1440) {
      throw new Error('Päeva miinimum peab olema 1–1440 minutit.');
    }
    await saveValues({ weekly_goal_days: weeklyGoalDays, min_minutes: minMinutes });
  }

  /** Valib foto ja salvestab ühe väikese JPEG; katkestamine ei muuda profiili. */
  async function pickAndSaveAvatar(): Promise<void> {
    if (state.status !== 'ready') throw new Error('Profiil ei ole laaditud.');
    const profileId = state.profile.id;
    // Veebis peab valija avanema otse nupuvajutusest, enne võrgupäringuid.
    const selection = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (selection.canceled) return;
    const asset = selection.assets[0];
    if (!asset || asset.width <= 0 || asset.height <= 0) {
      throw new Error('Valitud pilti ei saa kasutada.');
    }

    const client = getSupabase();
    const {
      data: { user },
      error: authError,
    } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user || user.id !== profileId) throw new Error('Sisselogitud kasutaja on muutunud.');

    // Ka veebis, kus valija kärpimist ei paku, tehakse pilt ruudukujuliseks.
    const edge = Math.min(asset.width, asset.height);
    const context = ImageManipulator.manipulate(asset.uri);
    context.crop({
      originX: Math.floor((asset.width - edge) / 2),
      originY: Math.floor((asset.height - edge) / 2),
      width: edge,
      height: edge,
    });
    context.resize({ width: 512, height: 512 });
    const rendered = await context.renderAsync();
    const image = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: 0.8,
      base64: true,
    });
    if (!image.base64) throw new Error('Pildi töötlemine ebaõnnestus.');
    // ArrayBuffer töötab ka React Native'is, kus Blob/FormData üleslaadimine ei ole töökindel.
    const bytes = Uint8Array.from(atob(image.base64), (char) => char.charCodeAt(0));
    if (bytes.byteLength > 2097152) throw new Error('Pilt on liiga suur.');
    const path = `${user.id}/avatar.jpg`;
    const { error: uploadError } = await client.storage.from('avatars').upload(path, bytes.buffer, {
      contentType: 'image/jpeg',
      cacheControl: '0',
      upsert: true,
    });
    if (uploadError) throw uploadError;

    const { data: updated, error } = await client
      .from('profiles')
      .update({ avatar_url: path })
      .eq('id', profileId)
      .select('*')
      .single();
    if (error) throw error;
    setState((current) =>
      current.status === 'ready' && current.profile.id === profileId
        ? { ...current, profile: updated, avatarUrl: image.uri }
        : current,
    );
  }

  return {
    state,
    saveName,
    saveGoals,
    pickAndSaveAvatar,
    retry: () => setAttempt((value) => value + 1),
  };
}
