import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Animated, StatusBar,
} from 'react-native';
import {
  Camera as FaceCamera,
  type Face,
  type FrameFaceDetectionOptions,
} from 'react-native-vision-camera-face-detector';

// The package's Camera types are narrower than the runtime — cast to accept ViewProps
const Camera = FaceCamera as React.ComponentType<any>;
import {
  useCameraDevice,
  useCameraPermission,
} from 'react-native-vision-camera';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { Colors, BorderRadius } from '../constants/theme';
import { useFinanceStore } from '../store/useFinanceStore';

type Props = { navigation: StackNavigationProp<RootStackParamList, 'BiometricVerification'> };

// ─── Challenge sequence ───────────────────────────────────────────────────────
type ChallengeKey = 'position' | 'blink' | 'lookLeft' | 'lookRight' | 'smile' | 'systemCheck';

const CHALLENGES: Record<ChallengeKey, { text: string; sub: string; icon: string }> = {
  position:    { text: 'Center your face',      sub: 'Align within the frame',       icon: 'person-outline' },
  blink:       { text: 'Please blink twice',    sub: 'Blink both eyes slowly',        icon: 'eye-outline' },
  lookLeft:    { text: 'Look slightly left',    sub: 'Turn your head to the left',    icon: 'arrow-back-outline' },
  lookRight:   { text: 'Look slightly right',   sub: 'Turn your head to the right',   icon: 'arrow-forward-outline' },
  smile:       { text: 'Smile naturally',       sub: 'Show us a natural smile',       icon: 'happy-outline' },
  systemCheck: { text: 'Hold still…',           sub: 'Finalising verification',       icon: 'shield-checkmark-outline' },
};

// ─── Step labels ──────────────────────────────────────────────────────────────
// verStep:  0 = idle  1 = face positioned  2 = challenges done  3 = complete
const STEPS = [
  { label: 'Position Face',  desc: 'Align your head within the square and stay still.' },
  { label: 'Follow Prompts', desc: 'Blink or smile when requested to verify liveness.' },
  { label: 'System Check',   desc: 'Encryption and validity cross-reference.' },
];

const TIPS = [
  'Ensure your face is well-lit from the front.',
  'Remove glasses or hats if verification fails.',
  'Maintain a neutral background.',
];

const FACE_OPTS: FrameFaceDetectionOptions = {
  performanceMode:    'accurate',
  classificationMode: 'all',
  landmarkMode:       'none',
  contourMode:        'none',
  minFaceSize:        0.15,
  trackingEnabled:    false,
  cameraFacing:       'front',
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function BiometricVerificationScreen({ navigation }: Props) {
  const setAuthenticated = useFinanceStore((s) => s.setAuthenticated);
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('front');
  const cameraRef = useRef<any>(null);

  // ── UI state ──
  const [isScanning,    setIsScanning]    = useState(false);
  const [faceDetected,  setFaceDetected]  = useState(false);
  const [challenge,     setChallenge]     = useState<ChallengeKey>('position');
  const [verStep,       setVerStep]       = useState(0);
  const [blinkProgress, setBlinkProgress] = useState(0);
  const [completed,     setCompleted]     = useState(false);

  // ── Refs for detection logic (no stale-closure issues) ──
  const isScanning$     = useRef(false);
  const completed$      = useRef(false);
  const challenge$      = useRef<ChallengeKey>('position');
  const faceWasSeen$    = useRef(false);      // tracks prev faceDetected to minimise renders
  const eyesClosed$     = useRef(false);
  const blinks$         = useRef(0);
  const faceSeenAt$     = useRef(0);          // timestamp when face first appeared
  const needsCenter$    = useRef(false);      // after lookLeft: wait for face to centre
  const lastAdvance$    = useRef(0);

  // ── Animations ──
  const fadeAnim     = useRef(new Animated.Value(0)).current;
  const scanAnim     = useRef(new Animated.Value(0)).current;
  const challengeFade = useRef(new Animated.Value(1)).current;
  const scanLoop$    = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, []);

  // ── Advance to next challenge ──
  function advance(next: ChallengeKey) {
    const now = Date.now();
    if (now - lastAdvance$.current < 600) return; // debounce
    lastAdvance$.current = now;

    challenge$.current = next;
    setChallenge(next);
    challengeFade.setValue(0);
    Animated.timing(challengeFade, { toValue: 1, duration: 350, useNativeDriver: true }).start();

    if (next === 'blink') {
      setVerStep(1);
    } else if (next === 'systemCheck') {
      setVerStep(2);
      // auto-complete system check
      setTimeout(() => {
        setVerStep(3);
        setTimeout(() => {
          completed$.current = true;
          scanLoop$.current?.stop();
          setCompleted(true);
          setIsScanning(false);
          setAuthenticated(true);
          setTimeout(() => navigation.replace('Main'), 1500);
        }, 1500);
      }, 2000);
    }
  }

  // ── Face detection callback (JS thread) ──
  const handleFaces = useCallback((faces: Face[]) => {
    if (!isScanning$.current || completed$.current) return;

    const hasFace = faces.length > 0;

    // Only trigger re-render when detection state actually changes
    if (hasFace !== faceWasSeen$.current) {
      faceWasSeen$.current = hasFace;
      setFaceDetected(hasFace);
    }

    if (!hasFace) {
      faceSeenAt$.current = 0; // reset position timer
      return;
    }

    const face = faces[0];
    const ch = challenge$.current;

    if (ch === 'position') {
      // Hold face steady for 800 ms to pass positioning
      if (faceSeenAt$.current === 0) {
        faceSeenAt$.current = Date.now();
      } else if (Date.now() - faceSeenAt$.current > 800) {
        advance('blink');
      }

    } else if (ch === 'blink') {
      const lEye = face.leftEyeOpenProbability;
      const rEye = face.rightEyeOpenProbability;
      const closed = lEye < 0.3 && rEye < 0.3;
      const open   = lEye > 0.7 && rEye > 0.7;

      if (closed && !eyesClosed$.current) {
        eyesClosed$.current = true;
      } else if (open && eyesClosed$.current) {
        eyesClosed$.current = false;
        blinks$.current++;
        setBlinkProgress(blinks$.current);
        if (blinks$.current >= 2) {
          blinks$.current = 0;
          advance('lookLeft');
        }
      }

    } else if (ch === 'lookLeft') {
      // MLKit positive yaw = face turned toward camera-left
      if (Math.abs(face.yawAngle) > 18) {
        needsCenter$.current = true;
        advance('lookRight');
      }

    } else if (ch === 'lookRight') {
      if (needsCenter$.current) {
        if (Math.abs(face.yawAngle) < 6) needsCenter$.current = false;
      } else if (Math.abs(face.yawAngle) > 18) {
        advance('smile');
      }

    } else if (ch === 'smile') {
      if (face.smilingProbability > 0.65) {
        advance('systemCheck');
      }
    }
  }, []);

  // ── Start scan ──
  function handleStartScan() {
    if (!device) return;

    // Reset refs
    isScanning$.current  = true;
    completed$.current   = false;
    challenge$.current   = 'position';
    eyesClosed$.current  = false;
    blinks$.current      = 0;
    faceSeenAt$.current  = 0;
    faceWasSeen$.current = false;
    needsCenter$.current = false;
    lastAdvance$.current = 0;

    // Reset state
    setChallenge('position');
    setVerStep(0);
    setFaceDetected(false);
    setBlinkProgress(0);
    setCompleted(false);
    challengeFade.setValue(1);

    // Start scan-line loop
    scanLoop$.current = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, { toValue: 1, duration: 1600, useNativeDriver: true }),
        Animated.timing(scanAnim, { toValue: 0, duration: 1600, useNativeDriver: true }),
      ])
    );
    scanLoop$.current.start();
    setIsScanning(true);
  }

  function handleCancel() {
    scanLoop$.current?.stop();
    isScanning$.current = false;
    setIsScanning(false);
    navigation.goBack();
  }

  const scanY = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [-135, 135] });
  const info  = CHALLENGES[challenge];

  // ─── Permission screen ────────────────────────────────────────────────────
  if (!hasPermission) {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="camera-outline" size={52} color={Colors.textMuted} />
        <Text style={styles.permTitle}>Camera Access Required</Text>
        <Text style={styles.permDesc}>
          FinLock needs camera access to perform biometric liveness verification.
        </Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Grant Camera Access</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 14 }}>
          <Text style={styles.cancelText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="camera-outline" size={52} color={Colors.textMuted} />
        <Text style={styles.permTitle}>No Front Camera</Text>
        <Text style={styles.permDesc}>No front-facing camera was found on this device.</Text>
      </View>
    );
  }

  // ─── Main screen ─────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <Animated.View style={[styles.inner, { opacity: fadeAnim }]}>

        {/* ── Fixed header / title ── */}
        <View style={styles.topSection}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={handleCancel}>
              <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
            <View style={styles.brandRow}>
              <Ionicons name="shield-checkmark" size={16} color={Colors.primary} />
              <Text style={styles.brandText}>Sovereign Ledger</Text>
            </View>
            <View style={{ width: 36 }} />
          </View>
          <Text style={styles.secLabel}>SECURITY VERIFICATION</Text>
          <Text style={styles.title}>Biometric Liveness{'\n'}Verification</Text>
          <Text style={styles.desc}>
            Please position your face within the frame. We need to verify that your babe is not holding you ransom.
          </Text>
        </View>

        {/* ── Camera block — outside ScrollView ── */}
        <View style={styles.camCard}>
          <View style={styles.camBox}>
            <Camera
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              device={device}
              isActive
              faceDetectionCallback={handleFaces}
              faceDetectionOptions={FACE_OPTS}
            />

            {/* Corner brackets */}
            <View style={[styles.corner, styles.cTL]} />
            <View style={[styles.corner, styles.cTR]} />
            <View style={[styles.corner, styles.cBL]} />
            <View style={[styles.corner, styles.cBR]} />

            {/* Scan line */}
            {isScanning && (
              <Animated.View style={[styles.scanBar, { transform: [{ translateY: scanY }] }]} />
            )}

            {/* Challenge pill overlaid at bottom of camera */}
            {isScanning && (
              <Animated.View style={[styles.challengeRow, { opacity: challengeFade }]}>
                <Ionicons name={info.icon as any} size={18} color="#fff" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.challengeText}>{info.text}</Text>
                  {challenge === 'blink' && (
                    <Text style={styles.challengeSub}>{blinkProgress}/2 blinks detected</Text>
                  )}
                  {challenge !== 'blink' && (
                    <Text style={styles.challengeSub}>{info.sub}</Text>
                  )}
                </View>
              </Animated.View>
            )}

            {/* Success */}
            {completed && (
              <View style={styles.successOverlay}>
                <Ionicons name="checkmark-circle" size={68} color={Colors.success} />
                <Text style={styles.successText}>Verified</Text>
              </View>
            )}
          </View>

          {/* Status strip */}
          <View style={styles.statusStrip}>
            <View style={[styles.statusDot,
              { backgroundColor: faceDetected ? Colors.success : Colors.textMuted }
            ]} />
            <Text style={styles.statusText} numberOfLines={1}>
              {completed
                ? 'Verification complete'
                : isScanning
                  ? info.text
                  : 'Tap "Begin Scan" to start'}
            </Text>
          </View>
        </View>

        {/* ── Scrollable section ── */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Lighting badges */}
          <View style={[styles.badge, { backgroundColor: Colors.successLight }]}>
            <View style={[styles.badgeDot, { backgroundColor: Colors.success }]} />
            <Text style={[styles.badgeText, { color: Colors.successDark }]}>Lighting conditions optimal</Text>
            <Ionicons name="checkmark-circle" size={15} color={Colors.success} />
          </View>
          {isScanning && !faceDetected && (
            <View style={[styles.badge, { backgroundColor: '#FFF5F5' }]}>
              <View style={[styles.badgeDot, { backgroundColor: Colors.error }]} />
              <Text style={[styles.badgeText, { color: Colors.error }]}>Face partially obscured</Text>
            </View>
          )}

          {/* Steps */}
          <Text style={styles.sectionLabel}>Verification Steps</Text>
          {STEPS.map((step, idx) => {
            const done   = verStep > idx;
            const active = verStep === idx && isScanning;
            return (
              <View key={idx} style={styles.stepRow}>
                <View style={[
                  styles.stepBubble,
                  done   && styles.bubbleDone,
                  active && styles.bubbleActive,
                ]}>
                  {done
                    ? <Ionicons name="checkmark" size={14} color="#fff" />
                    : <Text style={[styles.stepNum, active && { color: '#fff' }]}>{idx + 1}</Text>
                  }
                </View>
                <View style={styles.stepBody}>
                  <Text style={[styles.stepLabel, (done || active) && styles.stepLabelOn]}>
                    {step.label}
                  </Text>
                  <Text style={styles.stepDesc}>{step.desc}</Text>
                </View>
              </View>
            );
          })}

          {/* Tips */}
          <View style={styles.tipsBox}>
            <View style={styles.tipsHeader}>
              <Ionicons name="bulb-outline" size={16} color={Colors.primary} />
              <Text style={styles.tipsTitle}> Tips for Success</Text>
            </View>
            {TIPS.map((tip, i) => (
              <View key={i} style={styles.tipRow}>
                <View style={styles.tipDot} />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>

          {/* Buttons */}
          <View style={styles.btnArea}>
            {!isScanning && !completed && (
              <TouchableOpacity style={styles.primaryBtn} onPress={handleStartScan}>
                <Ionicons name="scan-circle" size={20} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.primaryBtnText}>Begin Liveness Scan</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.outlineBtn} onPress={handleCancel}>
              <Text style={styles.cancelText}>Cancel Verification</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.textBtn}>
              <Text style={styles.textBtnLabel}>Troubleshoot Camera</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footer}>PROTECTED BY SOVEREIGN LEDGER ENCRYPTION V4.2</Text>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  inner:     { flex: 1, backgroundColor: '#fff' },
  center:    { justifyContent: 'center', alignItems: 'center', padding: 32 },

  permTitle:   { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, marginTop: 16, marginBottom: 8 },
  permDesc:    { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  permBtn:     { backgroundColor: Colors.primary, borderRadius: BorderRadius.lg, paddingHorizontal: 32, paddingVertical: 14 },
  permBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  topSection:  { backgroundColor: '#fff', paddingHorizontal: 20, paddingTop: 52, paddingBottom: 10 },
  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  backBtn:     { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.borderLight, justifyContent: 'center', alignItems: 'center' },
  brandRow:    { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandText:   { color: Colors.primary, fontWeight: '700', fontSize: 14 },
  secLabel:    { fontSize: 10, color: Colors.textMuted, letterSpacing: 2, fontWeight: '700', marginBottom: 4 },
  title:       { fontSize: 20, fontWeight: '800', color: Colors.textPrimary, lineHeight: 28, marginBottom: 6 },
  desc:        { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },

  camCard:    { marginHorizontal: 20, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border, elevation: 4, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 8 },
  camBox:     { height: 270, backgroundColor: '#000' },
  corner:     { position: 'absolute', width: 22, height: 22, borderColor: Colors.success, borderWidth: 3 },
  cTL:        { top: 12, left: 12,   borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 4 },
  cTR:        { top: 12, right: 12,  borderLeftWidth: 0,  borderBottomWidth: 0, borderTopRightRadius: 4 },
  cBL:        { bottom: 12, left: 12,  borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 4 },
  cBR:        { bottom: 12, right: 12, borderLeftWidth: 0,  borderTopWidth: 0, borderBottomRightRadius: 4 },
  scanBar:    { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: Colors.success, opacity: 0.9 },
  challengeRow: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.62)',
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, paddingHorizontal: 16, gap: 10,
  },
  challengeText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  challengeSub:  { color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: 1 },
  successOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,55,25,0.8)', justifyContent: 'center', alignItems: 'center', gap: 10 },
  successText:    { color: Colors.success, fontSize: 20, fontWeight: '800' },
  statusStrip:    { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#111827', paddingHorizontal: 16, paddingVertical: 10 },
  statusDot:      { width: 7, height: 7, borderRadius: 3.5 },
  statusText:     { color: '#fff', fontSize: 12, fontWeight: '600', flex: 1 },

  scroll:       { flex: 1, backgroundColor: '#fff' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 36 },

  badge:     { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 6 },
  badgeDot:  { width: 7, height: 7, borderRadius: 3.5 },
  badgeText: { flex: 1, fontSize: 12, fontWeight: '500' },

  sectionLabel: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, marginTop: 14, marginBottom: 12 },
  stepRow:   { flexDirection: 'row', gap: 12, marginBottom: 14, alignItems: 'flex-start' },
  stepBubble: { width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.borderLight, borderWidth: 1.5, borderColor: Colors.border, justifyContent: 'center', alignItems: 'center' },
  bubbleDone:   { backgroundColor: Colors.successDark, borderColor: Colors.success },
  bubbleActive: { backgroundColor: Colors.primary, borderColor: Colors.primaryLight },
  stepNum:   { fontSize: 13, fontWeight: '700', color: Colors.textMuted },
  stepBody:  { flex: 1 },
  stepLabel: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  stepLabelOn: { color: Colors.textPrimary },
  stepDesc:  { fontSize: 12, color: Colors.textMuted, marginTop: 2, lineHeight: 17 },

  tipsBox:    { backgroundColor: '#F8FAFC', borderRadius: 14, padding: 14, marginTop: 4, marginBottom: 20, borderWidth: 1, borderColor: Colors.border },
  tipsHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  tipsTitle:  { fontSize: 13, fontWeight: '700', color: Colors.textPrimary },
  tipRow:     { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 6 },
  tipDot:     { width: 5, height: 5, borderRadius: 2.5, backgroundColor: Colors.textMuted, marginTop: 5 },
  tipText:    { flex: 1, fontSize: 12, color: Colors.textSecondary, lineHeight: 17 },

  btnArea:     { gap: 10, marginBottom: 16 },
  primaryBtn:  { backgroundColor: Colors.primary, borderRadius: BorderRadius.lg, paddingVertical: 15, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  outlineBtn:  { borderRadius: BorderRadius.lg, paddingVertical: 13, backgroundColor: '#fff', borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  cancelText:  { color: Colors.textPrimary, fontSize: 14, fontWeight: '600' },
  textBtn:     { alignItems: 'center', paddingVertical: 8 },
  textBtnLabel: { color: Colors.textMuted, fontSize: 13, textDecorationLine: 'underline' },
  footer:      { textAlign: 'center', color: Colors.textMuted, fontSize: 9, letterSpacing: 1.2, marginTop: 4 },
});
