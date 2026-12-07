/** Small animations. All of them stand still when the phone asks for reduced motion. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from './theme';

const native = Platform.OS !== 'web';

let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled().then((on) => (reduceMotion = on)).catch(() => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', (on) => (reduceMotion = on));

/** Springs into place when it mounts. `delay` staggers a list. */
export function Appear({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const [v] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  useEffect(() => {
    if (reduceMotion) return;
    const a = Animated.spring(v, { toValue: 1, delay, friction: 7, tension: 70, useNativeDriver: native });
    a.start();
    return () => a.stop();
  }, [v, delay]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }),
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Bounces its content each time `on` turns true: used when Mum's answer lands in the recipe. */
export function Pop({ on, children, style }: { on: boolean; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [v] = useState(() => new Animated.Value(1));
  const before = useRef(on);
  useEffect(() => {
    if (on && !before.current && !reduceMotion) {
      v.setValue(0.9);
      Animated.spring(v, { toValue: 1, friction: 3, tension: 120, useNativeDriver: native }).start();
    }
    before.current = on;
  }, [on, v]);
  return <Animated.View style={[style, { transform: [{ scale: v }] }]}>{children}</Animated.View>;
}

function useLoop(duration: number, delay = 0) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduceMotion) {
      v.setValue(0.5);
      return;
    }
    const step = (toValue: number) =>
      Animated.timing(v, { toValue, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: native });
    const a = Animated.sequence([Animated.delay(delay), Animated.loop(Animated.sequence([step(1), step(0)]))]);
    a.start();
    return () => a.stop();
  }, [v, duration, delay]);
  return v;
}

function Bar({ n }: { n: number }) {
  const v = useLoop(260 + (n % 3) * 90, n * 70);
  return <Animated.View style={[styles.bar, { transform: [{ scaleY: v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }] }]} />;
}

/** Moving bars shown while the microphone is on or a reply is being prepared. */
export function VoiceBars({ small }: { small?: boolean }) {
  return (
    <View style={styles.bars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: small ? 5 : 13 }, (_, n) => (
        <Bar key={n} n={n} />
      ))}
    </View>
  );
}

/** Three wisps rising from a dish. */
export function Steam({ size }: { size: number }) {
  return (
    <View style={[styles.steam, { top: -size * 0.06, width: size }]} pointerEvents="none">
      {[0, 1, 2].map((n) => (
        <Wisp key={n} n={n} size={size} />
      ))}
    </View>
  );
}

function Wisp({ n, size }: { n: number; size: number }) {
  const v = useLoop(1300, n * 450);
  return (
    <Animated.View
      style={{
        width: 3,
        height: size * 0.18,
        borderRadius: 2,
        backgroundColor: colors.ink,
        opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.75, 0.1] }),
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [size * 0.08, -size * 0.06] }) },
          { rotate: n === 1 ? '-10deg' : '10deg' },
        ],
      }}
    />
  );
}

/** Gently lifts and tilts what's inside, like the dishes on the landing page. */
export function Bob({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useLoop(2200);
  return (
    <Animated.View
      style={[
        style,
        {
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-5, 6] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-3deg', '3deg'] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Rings spreading from the round microphone button while it listens. */
export function Rings({ size, color }: { size: number; color: string }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {[0, 1].map((n) => (
        <Ring key={n} size={size} color={color} delay={n * 500} />
      ))}
    </View>
  );
}

function Ring({ size, color, delay }: { size: number; color: string; delay: number }) {
  const v = useLoop(900, delay);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.15] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }],
      }}
    />
  );
}

/** A value that springs to `to`: used for sliding highlights. */
export function useSpring(to: number) {
  const [v] = useState(() => new Animated.Value(to));
  useEffect(() => {
    if (reduceMotion) {
      v.setValue(to);
      return;
    }
    const a = Animated.spring(v, { toValue: to, friction: 8, tension: 90, useNativeDriver: native });
    a.start();
    return () => a.stop();
  }, [v, to]);
  return v;
}

/** A highlighter line that sweeps down the page photo while it is being read. */
export function ScanLine({ height }: { height: number }) {
  const v = useLoop(1300);
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.scan, { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, height - 36] }) }] }]}
    />
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, height: 48 },
  bar: { width: 8, height: 44, borderRadius: 4, backgroundColor: colors.ink },
  steam: { position: 'absolute', left: 0, zIndex: 1, flexDirection: 'row', justifyContent: 'center', gap: 12 },
  scan: { position: 'absolute', left: 0, right: 0, top: 0, height: 32, backgroundColor: colors.marigold, opacity: 0.5 },
});
