import React from 'react';
import { StyleSheet, View } from 'react-native';

interface SceneStageProps {
  backgroundColor: string;
  accentColor: string;
  active: boolean;
  children: React.ReactNode;
}

/**
 * Shared Kurzgesagt-style geometric stage canvas:
 * soft flat backdrop, subtle floating ambient orbs, and a clean 280x230 viewport
 * so every slide shares the same visual rhythm and proportions.
 */
export function SceneStage({
  children,
}: SceneStageProps) {
  return (
    <View style={styles.stage}>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    maxWidth: 320,
    height: 236,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
