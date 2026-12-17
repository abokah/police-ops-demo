// FORM_KEYBOARD_SCROLL_REPAIR_V3
// Measure native View containers, never the ScrollView component instance.
// Explicitly bounded ScrollView, measured overlap, and focused-field reveal.
// No data/network/submission operations. Input text is never read.
import React, { useEffect, useRef, useState } from 'react';
import { AppState, Keyboard, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import type { KeyboardEvent, ScrollViewProps } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

export default function KeyboardForm({ children }: { children: React.ReactNode }) {
  const child = React.Children.only(children);
  if (!React.isValidElement<ScrollViewProps & React.RefAttributes<React.ComponentRef<typeof ScrollView>>>(child) || child.type !== ScrollView) {
    throw new Error('KeyboardForm requires its existing single ScrollView child.');
  }
  const focused = useIsFocused(), focusedRef = useRef(focused); focusedRef.current = focused;
  const root = useRef<React.ComponentRef<typeof View>>(null), viewport = useRef<React.ComponentRef<typeof View>>(null), scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const mounted = useRef(true), top = useRef<number | null>(null), offset = useRef(0);
  const lastInput = useRef<unknown>(null), dragging = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [overlap, setOverlap] = useState(0), [keyboardShown, setKeyboardShown] = useState(false);
  const live = () => mounted.current && focusedRef.current && AppState.currentState === 'active';

  function revealFocusedField() {
    if (!live() || top.current === null || dragging.current) return;
    const input = TextInput.State.currentlyFocusedInput();
    if (!input) return;
    input.measureInWindow((_x: number, y: number, width: number, height: number) => {
      if (!live() || width <= 0 || height <= 0 || TextInput.State.currentlyFocusedInput() !== input) return;
      // The inner native View excludes the keyboard padding. ScrollView itself
      // is used only for scrolling; its public type has no measureInWindow.
      viewport.current?.measureInWindow((_sx: number, sy: number, sw: number, sh: number) => {
        if (!live() || dragging.current || sw <= 0 || sh <= 0 || top.current === null
          || TextInput.State.currentlyFocusedInput() !== input) return;
        const bottom = Math.min(sy + sh, top.current) - 24;
        if (y + height > bottom) {
          scroll.current?.scrollTo({ y: Math.max(0, offset.current + y + height - bottom), animated: true });
        } else if (y < sy + 12) {
          scroll.current?.scrollTo({ y: Math.max(0, offset.current + y - sy - 12), animated: true });
        }
      });
    });
  }
  function scheduleReveal() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { timer.current = undefined; revealFocusedField(); }, 100);
  }
  function measureViewport() {
    if (!live()) return;
    const keyboard = Keyboard.metrics();
    if (keyboard && Number.isFinite(keyboard.screenY)) top.current = keyboard.screenY;
    else if (!Keyboard.isVisible()) top.current = null;
    setKeyboardShown(top.current !== null);
    root.current?.measureInWindow((_x: number, y: number, width: number, height: number) => {
      if (!live() || width <= 0 || height <= 0) return;
      // If Android already resized the window, overlap is zero: no double shrink.
      const amount = top.current === null ? 0 : Math.max(0, Math.min(height - 80, y + height - top.current));
      setOverlap(Math.max(0, amount)); scheduleReveal();
    });
  }
  useEffect(() => {
    mounted.current = true;
    if (!focused) {
      top.current = null; lastInput.current = null; setOverlap(0); setKeyboardShown(false);
      return () => { mounted.current = false; };
    }
    function shown(event: KeyboardEvent) {
      if (!live()) return;
      if (Number.isFinite(event.endCoordinates.screenY)) top.current = event.endCoordinates.screenY;
      setKeyboardShown(true); measureViewport();
    }
    function hidden() {
      top.current = null; lastInput.current = null;
      if (mounted.current) { setOverlap(0); setKeyboardShown(false); }
    }
    const show = Keyboard.addListener('keyboardDidShow', shown);
    const frame = Keyboard.addListener('keyboardDidChangeFrame', shown);
    const hide = Keyboard.addListener('keyboardDidHide', hidden);
    // A focus switch with the keyboard already open may emit no keyboard event.
    // Observe only native focus/geometry, never field contents; no background work.
    const poll = setInterval(() => {
      if (!live()) return;
      const metrics = Keyboard.metrics();
      if (!metrics) return;
      const input = TextInput.State.currentlyFocusedInput();
      if (input !== lastInput.current || top.current !== metrics.screenY) {
        lastInput.current = input; measureViewport();
      }
    }, 200);
    measureViewport();
    return () => {
      mounted.current = false; show.remove(); frame.remove(); hide.remove(); clearInterval(poll);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [focused]);

  const content = StyleSheet.flatten(child.props.contentContainerStyle) || {};
  const bottomPadding = typeof content.paddingBottom === 'number' ? content.paddingBottom : 24;
  const form = React.cloneElement(child, {
    ref: scroll,
    style: [child.props.style, styles.scroll],
    contentContainerStyle: [child.props.contentContainerStyle, { flexGrow: 1, paddingBottom: bottomPadding + (keyboardShown ? 48 : 0) }],
    keyboardDismissMode: 'none', keyboardShouldPersistTaps: 'handled',
    automaticallyAdjustKeyboardInsets: false, scrollEnabled: true, removeClippedSubviews: false,
    scrollEventThrottle: 16,
    onScroll: event => { offset.current = event.nativeEvent.contentOffset.y; child.props.onScroll?.(event); },
    onScrollBeginDrag: event => { dragging.current = true; child.props.onScrollBeginDrag?.(event); },
    onScrollEndDrag: event => { dragging.current = false; child.props.onScrollEndDrag?.(event); },
    onMomentumScrollEnd: event => { dragging.current = false; child.props.onMomentumScrollEnd?.(event); },
    onLayout: event => { child.props.onLayout?.(event); scheduleReveal(); },
    onContentSizeChange: (width, height) => { child.props.onContentSizeChange?.(width, height); scheduleReveal(); }
  });
  return <View ref={root} collapsable={false} style={styles.fill} onLayout={measureViewport}>
    <View style={[styles.fill, { paddingBottom: overlap }]}>
      <View ref={viewport} collapsable={false} style={styles.fill}>{form}</View>
    </View>
  </View>;
}
const styles = StyleSheet.create({ fill: { flex: 1, minHeight: 0 }, scroll: { flex: 1, minHeight: 0 } });
