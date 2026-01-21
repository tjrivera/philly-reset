import type { ReactNode } from 'react';
import { SafeAreaView, StyleSheet, View, type ViewStyle } from 'react-native';
import { spacing } from '../constants/layout';
import { colors } from '../constants/theme';

type ScreenProps = {
  children: ReactNode;
  style?: ViewStyle;
  showBackground?: boolean;
};

export function Screen({ children, style, showBackground = true }: ScreenProps) {
  return (
    <SafeAreaView style={[styles.root, style]}>
      {showBackground ? (
        <View pointerEvents="none" style={styles.background}>
          <View style={styles.blobTop} />
          <View style={styles.blobBottom} />
        </View>
      ) : null}
      <View style={styles.content}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
  },
  blobTop: {
    position: 'absolute',
    top: -80,
    right: -40,
    width: 200,
    height: 200,
    backgroundColor: colors.accentSoft,
    borderRadius: 100,
    opacity: 0.4,
  },
  blobBottom: {
    position: 'absolute',
    bottom: -120,
    left: -60,
    width: 240,
    height: 240,
    backgroundColor: colors.accentCool,
    borderRadius: 120,
    opacity: 0.18,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
});
