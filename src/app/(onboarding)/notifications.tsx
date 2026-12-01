/** Ekraan 7: Teavitused. Vastutaja: Liige 3. */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card, Icon, Screen, ScreenHeader, StepIndicator } from '@/components/ui';
import { requestNotificationPermission, scheduleWeeklyReminder } from '@/features/notifications';
import { colors, fonts, radius, spacing } from '@/theme';

/** Näidisteavitused disainist – ainult illustratsioon. */
const examples = [
  { title: 'Kadri müksas sind', body: 'Veel 1 päev ja tiimi nädal on täis!' },
  { title: 'Martin andis sulle hoogu', body: 'Sinu õhtusel kõnnil on nüüd 2 hoogu.' },
  { title: 'Sinu nädal: 2 / 3', body: 'Pühapäevani on aega 2 päeva.' },
];

const benefits = ['Müksud ja hood tiimikaaslastelt', 'Meeldetuletus, kui nädala eesmärk on ohus'];

function next() {
  router.push('/invite');
}

async function allow() {
  if (await requestNotificationPermission()) await scheduleWeeklyReminder();
  next();
}

export default function NotificationsScreen() {
  return (
    <Screen style={styles.screen}>
      <ScreenHeader
        center={<StepIndicator step={4} total={5} />}
        trailing={<Button variant="text" label="Hiljem" onPress={next} style={styles.later} />}
      />

      <Card style={styles.preview}>
        {examples.map((example) => (
          <View key={example.title} style={styles.notification}>
            <View style={styles.appIcon}>
              <AppText variant="heading">R</AppText>
            </View>
            <View style={styles.notificationText}>
              <AppText style={styles.bold}>{example.title}</AppText>
              <AppText color="inkSoft">{example.body}</AppText>
            </View>
          </View>
        ))}
      </Card>

      <View style={styles.intro}>
        <AppText variant="title">Ära lase rütmil katkeda</AppText>
        <AppText color="muted" style={styles.subtitle}>
          Anname märku vaid siis, kui sellest on kasu – mitte iga päev.
        </AppText>
      </View>

      <View style={styles.benefits}>
        {benefits.map((benefit) => (
          <View key={benefit} style={styles.benefit}>
            <Icon name="check" />
            <AppText style={styles.benefitText}>{benefit}</AppText>
          </View>
        ))}
      </View>

      <View style={styles.spacer} />
      <Button label="Luba teavitused" onPress={allow} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: spacing.lg, paddingBottom: spacing.xl },
  later: { paddingHorizontal: 0 },
  preview: { borderRadius: radius.cardLarge, padding: spacing.lg, gap: spacing.md },
  notification: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.card,
    backgroundColor: colors.background,
  },
  appIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationText: { flex: 1, gap: 2 },
  bold: { fontFamily: fonts.bodySemiBold },
  intro: { gap: spacing.md },
  subtitle: { fontSize: 17, lineHeight: 24 },
  benefits: { gap: spacing.lg },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  benefitText: { flex: 1, fontSize: 16 },
  spacer: { flex: 1 },
});
