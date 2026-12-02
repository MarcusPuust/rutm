/** Tume kaart tiimi kutselingiga: kopeerimine ja jagamine. Vastutaja: Liige 3. */
import { useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import { AppText, Card, Icon } from '@/components/ui';
import { colors, fonts, radius, sizes, spacing } from '@/theme';
import type { TeamRow } from '@/types/database';
import { inviteLink } from '../team';

export function InviteCard({ team }: { team: TeamRow }) {
  const [copied, setCopied] = useState(false);
  const link = inviteLink(team.invite_code);

  async function copy() {
    setCopied(await Clipboard.setStringAsync(link));
  }

  async function share() {
    try {
      // Kood on ka tekstis, sest kõik vestlusäpid ei tee rutm:// linki vajutatavaks.
      await Share.share({
        message: `Liitu minu tiimiga „${team.name}“ Rütmis: ${link}\nKui link ei avane, sisesta rakenduses kood ${team.invite_code}.`,
      });
    } catch {
      // Jagamismenüü puudumisel (nt brauseris) saab lingi kopeerida.
    }
  }

  return (
    <Card variant="dark" style={styles.card}>
      <AppText variant="label" color="onDarkMuted" style={styles.overline}>
        Kutselink
      </AppText>
      <View style={styles.row}>
        <AppText
          variant="heading"
          color="onDark"
          numberOfLines={1}
          ellipsizeMode="middle"
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={styles.link}
        >
          {link}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={copied ? 'Link kopeeritud' : 'Kopeeri link'}
          onPress={copy}
          style={styles.copy}
        >
          <Icon name={copied ? 'check' : 'copy'} size={20} color={colors.onDark} />
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" onPress={share} style={styles.share}>
        <Icon name="share" size={20} />
        <AppText style={styles.shareLabel}>Jaga kutset</AppText>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.cardLarge, gap: spacing.md },
  overline: { textTransform: 'uppercase', letterSpacing: 1.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  link: { flex: 1 },
  copy: {
    width: sizes.touch,
    height: sizes.touch,
    borderRadius: radius.pill,
    backgroundColor: colors.inkRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  share: {
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.onDark,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  shareLabel: { fontFamily: fonts.display, fontSize: 17 },
});
