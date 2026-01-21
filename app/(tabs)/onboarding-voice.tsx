import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ActionButton } from '../../components/ActionButton';
import { Card } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { useRealtimeOnboarding } from '../../hooks/use-realtime-onboarding';
import { radius, spacing } from '../../constants/layout';
import { colors, fonts } from '../../constants/theme';
import {
  getFilledProfileFieldCount,
  getProfileHighlights,
} from '../../lib/profile/format';

const stageTone = {
  idle: { color: colors.surfaceStrong, text: colors.ink },
  connecting: { color: colors.accentSoft, text: colors.ink },
  listening: { color: colors.accentCool, text: colors.surface },
  processing: { color: colors.surfaceMuted, text: colors.ink },
  review: { color: colors.surfaceStrong, text: colors.ink },
  error: { color: colors.errorSurface, text: colors.error },
} as const;

type StageCopy = {
  title: string;
  body: string;
};

export default function OnboardingVoiceScreen() {
  const router = useRouter();
  const {
    stage,
    status,
    error,
    transcript,
    assistantDraft,
    profileDraft,
    suggestedIssues,
    completionReason,
    extractionStatus,
    extractionError,
    isMuted,
    canStart,
    canFinish,
    canCancel,
    canMute,
    start,
    finish,
    cancel,
    toggleMute,
    reset,
  } = useRealtimeOnboarding();

  const [showPreflight, setShowPreflight] = useState(true);
  const [showFullTranscript, setShowFullTranscript] = useState(false);
  const [reduceMotionEnabled, setReduceMotionEnabled] = useState(false);
  const pulse = useRef(new Animated.Value(0)).current;

  const filledFields = getFilledProfileFieldCount(profileDraft);
  const profileHighlights = getProfileHighlights(profileDraft).filter(
    (item) => item.value.length > 0
  );
  const transcriptItems = showFullTranscript ? transcript : transcript.slice(-2);
  const tone = stageTone[stage];

  const stageCopy = useMemo<StageCopy>(() => {
    switch (stage) {
      case 'connecting':
        return {
          title: 'Connecting…',
          body: 'This can take a moment on slower networks.',
        };
      case 'listening':
        return {
          title: isMuted ? 'Microphone muted' : 'Recording',
          body: isMuted
            ? 'Tap unmute when you want to continue speaking.'
            : 'Speak naturally. We will ask one question at a time.',
        };
      case 'processing':
        return {
          title: 'Building your profile…',
          body: 'We are summarizing what you said into editable fields.',
        };
      case 'review':
        return {
          title: 'Review your draft',
          body: 'Make sure this reflects you before choosing issues.',
        };
      case 'error':
        return {
          title: 'Voice onboarding unavailable',
          body: error ?? 'You can try again or switch to text instead.',
        };
      case 'idle':
      default:
        return {
          title: 'Ready when you are',
          body: 'Open mic is on while you are in session. You can mute anytime.',
        };
    }
  }, [error, isMuted, stage]);

  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (isMounted) {
        setReduceMotionEnabled(enabled);
      }
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        setReduceMotionEnabled(enabled);
      }
    );
    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (stage !== 'listening' || isMuted || reduceMotionEnabled) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1200,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, [isMuted, pulse, reduceMotionEnabled, stage]);

  const ringStyle = {
    transform: [
      {
        scale: pulse.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 1.4],
        }),
      },
    ],
    opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
  };

  const shouldShowTranscript = transcriptItems.length > 0 || assistantDraft.length > 0;

  return (
    <Screen showBackground={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.kicker}>Voice onboarding</Text>
        <Text style={styles.title}>Tell us how you want to help</Text>
        <Text style={styles.subtitle}>
          We will ask one question at a time. You can stop at any moment and review
          everything before saving.
        </Text>

        {stage === 'idle' && showPreflight ? (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Before we start</Text>
            <Text style={styles.cardBody}>
              We need your microphone to capture your responses. We will summarize
              what you say and you can edit it before saving.
            </Text>
            <View style={styles.buttonColumn}>
              <ActionButton
                label="Continue"
                onPress={() => {
                  setShowPreflight(false);
                  void start();
                }}
              />
              <ActionButton
                label="Use text instead"
                variant="secondary"
                onPress={() => router.push('/onboarding-text')}
              />
            </View>
          </Card>
        ) : (
          <Card style={styles.card}>
            <View style={styles.statusRow}>
              <View style={styles.micWrap}>
                {stage === 'listening' ? (
                  <View style={styles.micPulseWrap}>
                    {!reduceMotionEnabled && !isMuted ? (
                      <Animated.View style={[styles.micPulse, ringStyle]} />
                    ) : null}
                    <View
                      style={[
                        styles.micDot,
                        isMuted ? styles.micDotMuted : styles.micDotActive,
                      ]}
                    />
                  </View>
                ) : stage === 'processing' ? (
                  <ActivityIndicator color={colors.accentCool} />
                ) : null}
              </View>
              <View style={styles.statusCopy}>
                <Text style={styles.statusTitle}>{stageCopy.title}</Text>
                <Text style={styles.statusBody}>{stageCopy.body}</Text>
              </View>
            </View>
            {stage === 'error' && error ? (
              <Text style={styles.errorBody}>{error}</Text>
            ) : null}
            <View style={[styles.statusPill, { backgroundColor: tone.color }]}
              accessibilityRole="text"
            >
              <Text style={[styles.statusText, { color: tone.text }]}>
                {stage === 'listening' && isMuted ? 'Muted' : stage}
              </Text>
            </View>
          </Card>
        )}

        {stage === 'idle' && !showPreflight ? (
          <View style={styles.buttonColumn}>
            <ActionButton label="Start voice onboarding" onPress={start} disabled={!canStart} />
            <ActionButton
              label="Use text instead"
              variant="secondary"
              onPress={() => router.push('/onboarding-text')}
            />
          </View>
        ) : null}

        {stage === 'connecting' ? (
          <View style={styles.buttonColumn}>
            <ActionButton label="Cancel" variant="secondary" onPress={cancel} disabled={!canCancel} />
          </View>
        ) : null}

        {stage === 'listening' ? (
          <View style={styles.buttonRow}>
            <ActionButton
              label={isMuted ? 'Unmute' : 'Mute'}
              variant="secondary"
              onPress={toggleMute}
              disabled={!canMute}
              style={styles.buttonFlex}
            />
            <ActionButton
              label="End & build my profile"
              onPress={finish}
              disabled={!canFinish}
              style={styles.buttonFlex}
            />
          </View>
        ) : null}

        {stage === 'error' ? (
          <View style={styles.buttonColumn}>
            <ActionButton label="Try again" onPress={start} />
            <ActionButton
              label="Use text instead"
              variant="secondary"
              onPress={() => router.push('/onboarding-text')}
            />
          </View>
        ) : null}

        {stage === 'review' ? (
          <View style={styles.buttonColumn}>
            <ActionButton
              label="Continue to issue selection"
              onPress={() => router.push('/issue-selection')}
            />
          </View>
        ) : null}

        {shouldShowTranscript ? (
          <Card style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Conversation</Text>
              <Text style={styles.cardMeta}>
                {showFullTranscript ? 'Full transcript' : 'Recent messages'}
              </Text>
            </View>
            <View style={styles.transcriptList}>
              {transcriptItems.map((item) => (
                <View
                  key={item.id}
                  style={[
                    styles.bubble,
                    item.role === 'assistant' ? styles.assistantBubble : styles.userBubble,
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      item.role === 'assistant' ? styles.assistantText : styles.userText,
                    ]}
                  >
                    {item.text}
                  </Text>
                </View>
              ))}
              {assistantDraft ? (
                <View style={[styles.bubble, styles.assistantBubble]}>
                  <Text style={[styles.bubbleText, styles.assistantText]}>{assistantDraft}</Text>
                  <Text style={styles.draftLabel}>Speaking…</Text>
                </View>
              ) : null}
            </View>
            {transcript.length > 2 ? (
              <ActionButton
                label={showFullTranscript ? 'Collapse transcript' : 'View full transcript'}
                variant="secondary"
                onPress={() => setShowFullTranscript((current) => !current)}
              />
            ) : null}
          </Card>
        ) : null}

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Your draft so far</Text>
          {profileHighlights.length === 0 ? (
            <Text style={styles.cardBody}>
              We will fill this in as you talk. You can edit everything later.
            </Text>
          ) : (
            <View style={styles.highlightList}>
              {profileHighlights.map((item) => (
                <View key={item.label} style={styles.highlightRow}>
                  <Text style={styles.highlightLabel}>{item.label}</Text>
                  <Text style={styles.highlightValue}>{item.value}</Text>
                </View>
              ))}
            </View>
          )}
          {__DEV__ ? (
            <>
              <Text style={styles.cardMeta}>Filled fields: {filledFields}</Text>
              {suggestedIssues.length > 0 ? (
                <Text style={styles.cardBody}>
                  Suggested issues: {suggestedIssues.join(', ')}
                </Text>
              ) : null}
              {completionReason ? (
                <Text style={styles.cardMeta}>Completion note: {completionReason}</Text>
              ) : null}
            </>
          ) : null}
        </Card>

        {__DEV__ ? (
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Debug</Text>
            <Text style={styles.cardBody}>Stage: {stage}</Text>
            <Text style={styles.cardBody}>Session status: {status}</Text>
            <Text style={styles.cardBody}>Extraction: {extractionStatus}</Text>
            {extractionError ? (
              <Text style={styles.errorBody}>{extractionError}</Text>
            ) : null}
            <ActionButton label="Reset session" variant="secondary" onPress={reset} />
            <Text style={styles.cardMeta}>Base URL: {process.env.EXPO_PUBLIC_API_BASE_URL ?? 'unset'}</Text>
          </Card>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xl,
  },
  kicker: {
    fontFamily: fonts.body,
    color: colors.muted,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    fontSize: 12,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 30,
    color: colors.ink,
    marginTop: spacing.sm,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.muted,
    marginTop: spacing.sm,
    lineHeight: 22,
  },
  card: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  cardTitle: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: colors.ink,
  },
  cardBody: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
  cardMeta: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  micWrap: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micPulseWrap: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micPulse: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.accentCool,
    opacity: 0.4,
  },
  micDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  micDotActive: {
    backgroundColor: colors.accentCool,
  },
  micDotMuted: {
    backgroundColor: colors.muted,
  },
  statusCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  statusTitle: {
    fontFamily: fonts.display,
    fontSize: 16,
    color: colors.ink,
  },
  statusBody: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.muted,
    lineHeight: 18,
  },
  statusPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  statusText: {
    fontFamily: fonts.body,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  errorBody: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.error,
    lineHeight: 18,
  },
  buttonRow: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  buttonColumn: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  buttonFlex: {
    flex: 1,
  },
  transcriptList: {
    gap: spacing.sm,
  },
  bubble: {
    alignSelf: 'stretch',
    padding: spacing.md,
    borderRadius: radius.md,
  },
  assistantBubble: {
    backgroundColor: colors.surfaceStrong,
  },
  userBubble: {
    backgroundColor: colors.bubbleUser,
  },
  bubbleText: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  assistantText: {
    color: colors.ink,
  },
  userText: {
    color: colors.ink,
  },
  draftLabel: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.muted,
    marginTop: spacing.xs,
  },
  highlightList: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  highlightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  highlightLabel: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  highlightValue: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.ink,
  },
});
