import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  ImageSourcePropType,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Camera } from 'lucide-react-native';
import { MOTION_EASING } from '../common/motion';
import {
  GuideHighlightBox,
  GuideHighlightOverlay,
  GuidePointerOverlay,
} from './GuidePointerOverlay';

export interface InteractiveGuideStep {
  readonly id: string;
  readonly image: ImageSourcePropType;
  readonly imageAspect: number;
  readonly caption: string;
  readonly durationMs: number;
  readonly camera: {
    readonly focusX: number;
    readonly focusY: number;
    readonly scale: number;
  };
  readonly pointer?: {
    readonly x: number;
    readonly y: number;
    readonly glideMs?: number;
    readonly tapAtMs?: number;
  };
  readonly highlight?: GuideHighlightBox;
  readonly isScreenshot?: boolean;
}

interface InteractiveGuidePlayerProps {
  readonly steps: readonly InteractiveGuideStep[];
  readonly frameHeight?: number;
  readonly accentColor?: string;
}

interface FittedRect {
  readonly imgW: number;
  readonly imgH: number;
  readonly offsetX: number;
  readonly offsetY: number;
}

const FRAME_PADDING = 8;
const FRAME_INSET = FRAME_PADDING * 2;

function fitContainRect(
  frameW: number,
  frameH: number,
  aspect: number
): FittedRect {
  if (frameW <= 0 || frameH <= 0 || aspect <= 0) {
    return { imgW: 0, imgH: 0, offsetX: 0, offsetY: 0 };
  }
  const frameAspect = frameW / frameH;
  const imgW = frameAspect > aspect ? frameH * aspect : frameW;
  const imgH = frameAspect > aspect ? frameH : frameW / aspect;
  return {
    imgW,
    imgH,
    offsetX: (frameW - imgW) / 2,
    offsetY: (frameH - imgH) / 2,
  };
}

function computeCameraTransform(
  frameW: number,
  frameH: number,
  rect: FittedRect,
  focusX: number,
  focusY: number,
  scale: number
): { tx: number; ty: number; scale: number } {
  const px = rect.offsetX + focusX * rect.imgW;
  const py = rect.offsetY + focusY * rect.imgH;
  const dx = px - frameW / 2;
  const dy = py - frameH / 2;

  const maxTx = Math.max(0, (rect.imgW * scale - frameW) / 2);
  const maxTy = Math.max(0, (rect.imgH * scale - frameH) / 2);

  const tx = Math.max(-maxTx, Math.min(maxTx, -scale * dx));
  const ty = Math.max(-maxTy, Math.min(maxTy, -scale * dy));
  return { tx, ty, scale };
}

export const InteractiveGuidePlayer: React.FC<InteractiveGuidePlayerProps> = ({
  steps,
  frameHeight = 300,
  accentColor = '#215cd4',
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [frameSize, setFrameSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const safeIndex = stepIndex < steps.length ? stepIndex : 0;
  const currentStep = steps[safeIndex];
  const sequenceKey = steps[0]?.id ?? 'guide';

  // Deduplicate image sources so each screenshot stays mounted without flicker on transition
  const uniqueImages = useMemo(() => {
    const seen: { source: ImageSourcePropType; aspect: number }[] = [];
    for (const s of steps) {
      if (!seen.some((item) => item.source === s.image)) {
        seen.push({ source: s.image, aspect: s.imageAspect });
      }
    }
    return seen;
  }, [steps]);

  const activeImageIndex = uniqueImages.findIndex(
    (item) => item.source === currentStep.image
  );

  const activeRect = useMemo(
    () =>
      frameSize
        ? fitContainRect(
            frameSize.width,
            frameSize.height,
            currentStep.imageAspect
          )
        : null,
    [frameSize, currentStep.imageAspect]
  );

  const cameraScale = useSharedValue(currentStep.camera.scale);
  const cameraTx = useSharedValue(0);
  const cameraTy = useSharedValue(0);
  const ptrX = useSharedValue(currentStep.pointer?.x ?? 0.5);
  const ptrY = useSharedValue(currentStep.pointer?.y ?? 0.5);
  const ptrOpacity = useSharedValue(currentStep.pointer ? 1 : 0);
  const ptrPressScale = useSharedValue(1);
  const rippleProgress = useSharedValue(0);
  const highlightOpacity = useSharedValue(currentStep.highlight ? 1 : 0);
  const shutterFlash = useSharedValue(0);
  const screenshotToast = useSharedValue(0);

  // Reset to step 0 when the step sequence changes (e.g., switching source app)
  useEffect(() => {
    setStepIndex(0);
  }, [steps]);

  // Auto-advance timer
  useEffect(() => {
    if (!frameSize || steps.length <= 1) return;
    const timer = setTimeout(() => {
      setStepIndex((prev) => (prev + 1) % steps.length);
    }, currentStep.durationMs);
    return () => clearTimeout(timer);
  }, [frameSize, safeIndex, steps.length, currentStep.durationMs]);

  // Drive camera, pointer glide/tap, ripple, and highlight on the UI thread
  useEffect(() => {
    if (!frameSize || !activeRect) return;
    const cam = computeCameraTransform(
      frameSize.width,
      frameSize.height,
      activeRect,
      currentStep.camera.focusX,
      currentStep.camera.focusY,
      currentStep.camera.scale
    );

    const camTiming = { duration: 520, easing: MOTION_EASING.standard };
    cameraScale.value = withTiming(cam.scale, camTiming);
    cameraTx.value = withTiming(cam.tx, camTiming);
    cameraTy.value = withTiming(cam.ty, camTiming);

    cancelAnimation(ptrPressScale);
    cancelAnimation(rippleProgress);
    cancelAnimation(shutterFlash);
    cancelAnimation(screenshotToast);
    ptrPressScale.value = 1;
    rippleProgress.value = 0;
    shutterFlash.value = 0;
    screenshotToast.value = 0;

    if (currentStep.isScreenshot) {
      cameraScale.value = withSequence(
        withTiming(cam.scale, camTiming),
        withDelay(
          160,
          withTiming(cam.scale * 0.95, {
            duration: 110,
            easing: Easing.out(Easing.quad),
          })
        ),
        withTiming(cam.scale, { duration: 240, easing: Easing.out(Easing.quad) })
      );
      shutterFlash.value = withSequence(
        withDelay(
          680,
          withTiming(0.88, { duration: 110, easing: Easing.out(Easing.quad) })
        ),
        withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) })
      );
      screenshotToast.value = withDelay(
        820,
        withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) })
      );
    }

    if (currentStep.pointer) {
      const glideMs = currentStep.pointer.glideMs ?? 420;
      ptrOpacity.value = withTiming(1, { duration: 180 });
      ptrX.value = withTiming(currentStep.pointer.x, {
        duration: glideMs,
        easing: MOTION_EASING.standard,
      });
      ptrY.value = withTiming(currentStep.pointer.y, {
        duration: glideMs,
        easing: MOTION_EASING.standard,
      });

      if (typeof currentStep.pointer.tapAtMs === 'number') {
        const tapDelay = currentStep.pointer.tapAtMs;
        ptrPressScale.value = withDelay(
          tapDelay,
          withSequence(
            withTiming(0.84, { duration: 110, easing: Easing.out(Easing.quad) }),
            withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) })
          )
        );
        rippleProgress.value = withDelay(
          tapDelay + 40,
          withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })
        );
      }
    } else {
      ptrOpacity.value = withTiming(0, { duration: 200 });
    }

    if (currentStep.highlight) {
      highlightOpacity.value = withDelay(
        180,
        withSequence(
          withTiming(1, { duration: 220 }),
          withTiming(0.45, { duration: 360 }),
          withTiming(1, { duration: 300 })
        )
      );
    } else {
      highlightOpacity.value = withTiming(0, { duration: 160 });
    }
  }, [
    safeIndex,
    currentStep,
    frameSize,
    activeRect,
    cameraScale,
    cameraTx,
    cameraTy,
    ptrX,
    ptrY,
    ptrOpacity,
    ptrPressScale,
    rippleProgress,
    highlightOpacity,
    shutterFlash,
    screenshotToast,
  ]);

  const cameraAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: cameraTx.value },
      { translateY: cameraTy.value },
      { scale: cameraScale.value },
    ],
  }));

  const shutterFlashStyle = useAnimatedStyle(() => ({
    opacity: shutterFlash.value,
  }));

  const screenshotToastStyle = useAnimatedStyle(() => ({
    opacity: screenshotToast.value,
    transform: [{ translateY: (1 - screenshotToast.value) * 6 }],
  }));

  return (
    <View style={styles.container}>
      <View
        style={[styles.frame, { height: frameHeight }]}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          const innerW = Math.max(1, width - FRAME_INSET);
          const innerH = Math.max(1, height - FRAME_INSET);
          setFrameSize((prev) =>
            prev && prev.width === innerW && prev.height === innerH
              ? prev
              : { width: innerW, height: innerH }
          );
        }}
      >
        {frameSize && activeRect ? (
          <>
            <Animated.View style={[styles.cameraStage, cameraAnimatedStyle]}>
              {uniqueImages.map((item, idx) => {
                const isActive = idx === activeImageIndex;
                const rect = fitContainRect(
                  frameSize.width,
                  frameSize.height,
                  item.aspect
                );
                return (
                  <Image
                    key={`${sequenceKey}-${idx}`}
                    source={item.source}
                    resizeMode="contain"
                    style={[
                      styles.stageImage,
                      {
                        left: rect.offsetX,
                        top: rect.offsetY,
                        width: rect.imgW,
                        height: rect.imgH,
                        opacity: isActive ? 1 : 0,
                      },
                    ]}
                  />
                );
              })}

              <View
                pointerEvents="none"
                style={[
                  styles.overlayBox,
                  {
                    left: activeRect.offsetX,
                    top: activeRect.offsetY,
                    width: activeRect.imgW,
                    height: activeRect.imgH,
                  },
                ]}
              >
                {currentStep.highlight ? (
                  <GuideHighlightOverlay
                    box={currentStep.highlight}
                    imgWidth={activeRect.imgW}
                    imgHeight={activeRect.imgH}
                    opacity={highlightOpacity}
                    accentColor={accentColor}
                  />
                ) : null}
              </View>
            </Animated.View>

            <View pointerEvents="none" style={styles.pointerStage}>
              <GuidePointerOverlay
                frameWidth={frameSize.width}
                frameHeight={frameSize.height}
                imgWidth={activeRect.imgW}
                imgHeight={activeRect.imgH}
                offsetX={activeRect.offsetX}
                offsetY={activeRect.offsetY}
                ptrX={ptrX}
                ptrY={ptrY}
                ptrOpacity={ptrOpacity}
                ptrPressScale={ptrPressScale}
                rippleProgress={rippleProgress}
                cameraTx={cameraTx}
                cameraTy={cameraTy}
                cameraScale={cameraScale}
                accentColor={accentColor}
              />
            </View>

            <Animated.View
              pointerEvents="none"
              style={[styles.shutterFlash, shutterFlashStyle]}
            />

            {currentStep.isScreenshot ? (
              <Animated.View
                pointerEvents="none"
                style={[styles.screenshotToastWrap, screenshotToastStyle]}
              >
                <View style={styles.screenshotToast}>
                  <Camera size={12} color="#FFFFFF" strokeWidth={2.3} />
                  <Text style={styles.screenshotToastText}>Screenshotted</Text>
                </View>
              </Animated.View>
            ) : null}
          </>
        ) : null}
      </View>

      <Text style={styles.caption} numberOfLines={1}>
        {currentStep.caption}
      </Text>

      <View style={styles.dotsRow}>
        {steps.map((step, idx) => (
          <TouchableOpacity
            key={step.id}
            activeOpacity={0.7}
            onPress={() => setStepIndex(idx)}
            hitSlop={{ top: 8, bottom: 8, left: 5, right: 5 }}
          >
            <View
              style={[
                styles.dot,
                safeIndex === idx
                  ? [styles.dotActive, { backgroundColor: accentColor }]
                  : styles.dotInactive,
              ]}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 14,
  },
  frame: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#f1f5f9',
    padding: FRAME_PADDING,
  },
  cameraStage: {
    width: '100%',
    height: '100%',
  },
  stageImage: {
    position: 'absolute',
    borderRadius: 10,
  },
  overlayBox: {
    position: 'absolute',
  },
  pointerStage: {
    position: 'absolute',
    left: FRAME_PADDING,
    top: FRAME_PADDING,
    right: FRAME_PADDING,
    bottom: FRAME_PADDING,
  },
  caption: {
    marginTop: 12,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1e293b',
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
  },
  dot: {
    height: 5,
    borderRadius: 2.5,
  },
  dotActive: {
    width: 18,
  },
  dotInactive: {
    width: 5,
    backgroundColor: '#cbd5e1',
  },
  shutterFlash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#FFFFFF',
  },
  screenshotToastWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 14,
    alignItems: 'center',
  },
  screenshotToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.86)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  screenshotToastText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: 0.1,
  },
});
