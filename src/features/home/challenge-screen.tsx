import { useTheme } from '../../shared/ui/theme';
import { Text, View } from 'react-native';
import { Button, Card, ProgressBar, Header } from '../../shared/ui/tab-elements';
import { shiftDateKey } from '../../shared/format';
import { useStyles } from '../../shared/ui/tab-styles';
import type { MainTabProps } from '../../navigation/use-main-tabs';

export default function ChallengeScreen({
  state,
  challengeDay,
  beginChallenge,
  challengeProgressDay,
  challengeStreak,
  challengeCheckIns,
  checkedInToday,
  checkInChallenge,
  today,
  shareMilestone,
}: MainTabProps['challenge']) {
  const styles = useStyles();
  const { colors: COLORS } = useTheme();
  const joined = Boolean(state.challengeStartDate);
  const challengeFinished = joined && challengeDay > 30;
  const challengeDates = joined
    ? Array.from({ length: 30 }, (_, index) => shiftDateKey(state.challengeStartDate!, index))
    : [];
  return (
    <>
      <Header eyebrow="CONSISTENCY CHALLENGE" title="30 days, one step at a time" />
      {!joined ? (
        <>
          <Card style={styles.challengeHero}>
            <Text style={styles.challengeHeroEyebrow}>MY 30-DAY CHALLENGE</Text>
            <Text style={styles.challengeHeroTitle}>Small habits add up.</Text>
            <Text style={styles.challengeHeroBody}>
              Follow your own workout and food plan, check in each day, and celebrate the milestones
              you reach.
            </Text>
            <View style={styles.challengePreview}>
              <Text style={styles.challengePreviewDay}>7</Text>
              <Text style={styles.challengePreviewLabel}>day milestone</Text>
              <Text style={styles.challengePreviewDivider}>·</Text>
              <Text style={styles.challengePreviewDay}>14</Text>
              <Text style={styles.challengePreviewLabel}>day milestone</Text>
              <Text style={styles.challengePreviewDivider}>·</Text>
              <Text style={styles.challengePreviewDay}>30</Text>
              <Text style={styles.challengePreviewLabel}>day finish</Text>
            </View>
          </Card>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>How it works</Text>
          </View>
          <Card>
            <View style={styles.challengeStep}>
              <Text style={styles.challengeStepNumber}>01</Text>
              <View style={styles.flexOne}>
                <Text style={styles.cardTitle}>Do one healthy action</Text>
                <Text style={styles.cardHint}>Complete a workout or log a meal for the day.</Text>
              </View>
            </View>
            <View style={styles.challengeStep}>
              <Text style={styles.challengeStepNumber}>02</Text>
              <View style={styles.flexOne}>
                <Text style={styles.cardTitle}>Check in</Text>
                <Text style={styles.cardHint}>Your calendar and streak update on this device.</Text>
              </View>
            </View>
            <View style={styles.challengeStep}>
              <Text style={styles.challengeStepNumber}>03</Text>
              <View style={styles.flexOne}>
                <Text style={styles.cardTitle}>Share a milestone</Text>
                <Text style={styles.cardHint}>
                  Celebrate at days 7, 14, and 30. Shared messages exclude your private stats.
                </Text>
              </View>
            </View>
          </Card>
          <Button label="Start my 30-day challenge" onPress={beginChallenge} />
        </>
      ) : (
        <>
          <Card style={styles.challengeHero}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.challengeHeroEyebrow}>
                  {challengeFinished ? 'CHALLENGE FINISHED' : `DAY ${challengeProgressDay} OF 30`}
                </Text>
                <Text style={styles.challengeHeroTitle}>
                  {challengeFinished ? 'You showed up.' : 'Keep your promise to yourself.'}
                </Text>
              </View>
              <View style={styles.streakBadge}>
                <Text style={styles.streakNumber}>{challengeStreak}</Text>
                <Text style={styles.streakLabel}>day streak</Text>
              </View>
            </View>
            <Text style={styles.challengeHeroBody}>
              {challengeCheckIns.length} check-ins completed since{' '}
              {new Date(`${state.challengeStartDate}T12:00:00`).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
              .
            </Text>
            <ProgressBar value={challengeProgressDay} max={30} color={COLORS.lime} />
            <View style={styles.rowBetween}>
              <Text style={styles.challengeLightText}>Challenge progress</Text>
              <Text style={styles.challengeLightText}>
                {Math.min(challengeProgressDay, 30)} / 30 days
              </Text>
            </View>
          </Card>
          <Card style={styles.checkinCard}>
            <View style={styles.rowBetween}>
              <View style={styles.flexOne}>
                <Text style={styles.cardTitle}>Today’s check-in</Text>
                <Text style={styles.cardHint}>
                  {checkedInToday
                    ? 'You’re checked in. Nice work.'
                    : 'Complete a workout or log a meal first.'}
                </Text>
              </View>
              <Text style={styles.checkinIcon}>{checkedInToday ? '✓' : '○'}</Text>
            </View>
            <View style={styles.checkinAction}>
              {checkedInToday ? (
                <Button label="Checked in today" secondary onPress={() => undefined} />
              ) : (
                <Button label="Check in for today" onPress={checkInChallenge} />
              )}
            </View>
          </Card>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Your 30-day calendar</Text>
            <Text style={styles.cardHint}>{challengeCheckIns.length} done</Text>
          </View>
          <Card>
            <View style={styles.challengeCalendar}>
              {challengeDates.map((date, index) => {
                const isDone = state.challengeCheckIns.includes(date);
                const isToday = date === today;
                const isPast = date < today;
                const color = isDone ? COLORS.green : isPast ? COLORS.red : COLORS.line;
                return (
                  <View
                    key={date}
                    accessibilityLabel={`Day ${index + 1}, ${date}, ${isDone ? 'complete' : isPast ? 'missed' : 'upcoming'}`}
                    style={[
                      styles.challengeDayCell,
                      { backgroundColor: color },
                      isToday && styles.challengeDayToday,
                    ]}
                  >
                    <Text
                      style={[
                        styles.challengeDayNumber,
                        (isDone || isPast) && styles.challengeDayNumberLight,
                      ]}
                    >
                      {index + 1}
                    </Text>
                  </View>
                );
              })}
            </View>
            <View style={styles.legendRow}>
              <View style={[styles.legendSquare, { backgroundColor: COLORS.green }]} />
              <Text style={styles.legendText}>Complete</Text>
              <View style={[styles.legendSquare, { backgroundColor: COLORS.red }]} />
              <Text style={styles.legendText}>Missed</Text>
              <View style={[styles.legendSquare, { backgroundColor: COLORS.line }]} />
              <Text style={styles.legendText}>Upcoming</Text>
            </View>
          </Card>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Milestones</Text>
          </View>
          {[7, 14, 30].map((milestone) => {
            const achieved = challengeCheckIns.length >= milestone;
            return (
              <Card
                key={milestone}
                style={[styles.milestoneCard, achieved && styles.milestoneAchieved]}
              >
                <View style={styles.rowBetween}>
                  <View style={styles.flexOne}>
                    <Text style={styles.cardTitle}>{milestone}-day milestone</Text>
                    <Text style={styles.cardHint}>
                      {achieved
                        ? 'Earned through your daily check-ins.'
                        : `${milestone - challengeCheckIns.length} more check-ins to unlock.`}
                    </Text>
                  </View>
                  {achieved ? (
                    <Button compact label="Share" onPress={() => shareMilestone(milestone)} />
                  ) : (
                    <Text style={styles.lockedMilestone}>○</Text>
                  )}
                </View>
              </Card>
            );
          })}
          <View style={styles.infoNote}>
            <Text style={styles.infoIcon}>i</Text>
            <Text style={styles.infoText}>
              Sharing includes only your milestone message. Your weight, food log, and photos are ``
              not shared.
            </Text>
          </View>
          {challengeFinished ? (
            <Button secondary label="Start a new 30-day challenge" onPress={beginChallenge} />
          ) : null}
        </>
      )}
    </>
  );
}
