import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, StatusBar,
} from 'react-native';
import {
  Camera as FaceCamera,
  type Face,
  type FrameFaceDetectionOptions,
} from 'react-native-vision-camera-face-detector';

const Camera = FaceCamera as React.ComponentType<any>;
import {
  useCameraDevice,
  useCameraPermission,
} from 'react-native-vision-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { Colors, BorderRadius } from '../constants/theme';
import { useFinanceStore } from '../store/useFinanceStore';

type Props = { navigation: StackNavigationProp<RootStackParamList, 'SecurityGateway'> };

// ─── Challenge sequence ───────────────────────────────────────────────────────
type ChallengeKey = 'position' | 'blink' | 'lookLeft' | 'lookRight' | 'smile' | 'systemCheck';

const CHALLENGES: Record<ChallengeKey, { text: string; icon: string }> = {
  position:    { text: 'Center your face',     icon: 'person-outline' },
  blink:       { text: 'Please blink twice',   icon: 'eye-outline' },
  lookLeft:    { text: 'Look slightly left',   icon: 'arrow-back-outline' },
  lookRight:   { text: 'Look slightly right',  icon: 'arrow-forward-outline' },
  smile:       { text: 'Smile naturally',      icon: 'happy-outline' },
  systemCheck: { text: 'Hold still…',          icon: 'shield-checkmark-outline' },
};

// ─── Verification steps ───────────────────────────────────────────────────────
// verStep: 0=idle  1=face positioned  2=challenges done  3=complete
const STEPS = [
  { label: 'Frame Detection',    sub: 'Subject centered within operational parameters.',   icon: 'scan' },
  { label: 'Liveness Challenge', sub: 'Detecting active biometric movement…',              icon: 'eye' },
  { label: 'Ledger Encryption',  sub: 'Finalising cryptographic verification link.',       icon: 'lock-closed' },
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
export default function SecurityGatewayScreen({ navigation }: Props) {
  const setAuthenticated = useFinanceStore((s) => s.setAuthenticated);
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('front');
  const cameraRef = useRef<any>(null);

  // ── UI state ──
  const [isScanning,   setIsScanning]   = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [challenge,    setChallenge]    = useState<ChallengeKey>('position');
  const [verStep,      setVerStep]      = useState(0);
  const [blinkCount,   setBlinkCount]   = useState(0);
  const [completed,    setCompleted]    = useState(false);

  // ── Refs for detection (no stale-closure issues) ──
  const isScanning$    = useRef(false);
  const completed$     = useRef(false);
  const challenge$     = useRef<ChallengeKey>('position');
  const faceWasSeen$   = useRef(false);
  const eyesClosed$    = useRef(false);
  const blinks$        = useRef(0);
  const faceSeenAt$    = useRef(0);
  const needsCenter$   = useRef(false);
  const lastAdvance$   = useRef(0);

  // ── Animations ──
  const fadeAnim      = useRef(new Animated.Value(0)).current;
  const scanAnim      = useRef(new Animated.Value(0)).current;
  const challengeFade = useRef(new Animated.Value(1)).current;
  const scanLoop$     = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }).start();
  }, []);

  // ── Advance to next challenge ──
  function advance(next: ChallengeKey) {
    const now = Date.now();
    if (now - lastAdvance$.current < 600) return;
    lastAdvance$.current = now;

    challenge$.current = next;
    setChallenge(next);
    challengeFade.setValue(0);
    Animated.timing(challengeFade, { toValue: 1, duration: 350, useNativeDriver: true }).start();

    if (next === 'blink') {
      setVerStep(1); // Frame Detection done, Liveness Challenge starting
    } else if (next === 'systemCheck') {
      setVerStep(2); // Liveness Challenge done, Ledger Encryption starting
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
    if (hasFace !== faceWasSeen$.current) {
      faceWasSeen$.current = hasFace;
      setFaceDetected(hasFace);
    }

    if (!hasFace) {
      faceSeenAt$.current = 0;
      return;
    }

    const face = faces[0];
    const ch = challenge$.current;

    if (ch === 'position') {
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
        setBlinkCount(blinks$.current);
        if (blinks$.current >= 2) {
          blinks$.current = 0;
          advance('lookLeft');
        }
      }

    } else if (ch === 'lookLeft') {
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
    setBlinkCount(0);
    setCompleted(false);
    challengeFade.setValue(1);

    scanLoop$.current = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
        Animated.timing(scanAnim, { toValue: 0, duration: 1800, useNativeDriver: true }),
      ])
    );
    scanLoop$.current.start();
    setIsScanning(true);
  }

  function handleCancel() {
    scanLoop$.current?.stop();
    isScanning$.current = false;
    setIsScanning(false);
  }

  const scanY = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [-140, 140] });
  const info  = CHALLENGES[challenge];

  // ─── Permission screen ────────────────────────────────────────────────────
  if (!hasPermission) {
    return (
      <View style={[styles.container, styles.center]}>
        <LinearGradient colors={['#000B1F', '#00143D', '#001F5C']} style={StyleSheet.absoluteFill} />
        <Ionicons name="camera-outline" size={52} color="rgba(255,255,255,0.5)" />
        <Text style={styles.permTitle}>Camera Access Required</Text>
        <Text style={styles.permDesc}>
          FinLock needs camera access to perform biometric liveness verification.
        </Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Grant Camera Access</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={[styles.container, styles.center]}>
        <LinearGradient colors={['#000B1F', '#00143D', '#001F5C']} style={StyleSheet.absoluteFill} />
        <Ionicons name="camera-outline" size={52} color="rgba(255,255,255,0.5)" />
        <Text style={styles.permTitle}>No Front Camera</Text>
      </View>
    );
  }

  // ─── Main screen ─────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <LinearGradient colors={['#000B1F', '#00143D', '#001F5C']} style={StyleSheet.absoluteFill} />

      <Animated.View style={[styles.inner, { opacity: fadeAnim }]}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeBtn} onPress={handleCancel}>
            <Ionicons name="close" size={18} color="#fff" />
          </TouchableOpacity>
          <View style={styles.brandRow}>
            <Ionicons name="shield-checkmark" size={14} color={Colors.success} />
            <Text style={styles.brandText}> The Sovereign Ledger</Text>
          </View>
          <View style={styles.secureBadge}>
            <View style={styles.secureDot} />
            <Text style={styles.secureText}>SECURE LINK</Text>
          </View>
        </View>

        {/* ── Title ── */}
        <Text style={styles.secLabel}>SECURITY VERIFICATION</Text>
        <Text style={styles.title}>Biometric Liveness{'\n'}Verification</Text>
        <Text style={styles.desc}>
          Please position your face within the frame. We need to verify that your babe is not holding you ransom.
        </Text>

        {/* ── Camera ── */}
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

            {/* Lighting badges overlaid inside camera */}
            <View style={styles.camBadgesRow}>
              <View style={styles.camBadge}>
                <View style={[styles.camBadgeDot, { backgroundColor: Colors.success }]} />
                <Text style={styles.camBadgeText}>Lighting conditions optimal</Text>
              </View>
              {isScanning && !faceDetected && (
                <View style={[styles.camBadge, { backgroundColor: 'rgba(186,26,26,0.85)' }]}>
                  <View style={[styles.camBadgeDot, { backgroundColor: '#fff' }]} />
                  <Text style={styles.camBadgeText}>Face partially obscured</Text>
                </View>
              )}
            </View>

            {/* Corner brackets */}
            <View style={[styles.corner, styles.cTL]} />
            <View style={[styles.corner, styles.cTR]} />
            <View style={[styles.corner, styles.cBL]} />
            <View style={[styles.corner, styles.cBR]} />

            {/* Scan line */}
            {isScanning && (
              <Animated.View style={[styles.scanBar, { transform: [{ translateY: scanY }] }]} />
            )}

            {/* Challenge prompt */}
            {isScanning && (
              <Animated.View style={[styles.challengeRow, { opacity: challengeFade }]}>
                <Ionicons name={info.icon as any} size={16} color="#fff" />
                <Text style={styles.challengeText}>
                  {challenge === 'blink' ? `${info.text} (${blinkCount}/2)` : info.text}
                </Text>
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
        </View>

        {/* ── Steps ── */}
        <View style={styles.stepsContainer}>
          {STEPS.map((step, idx) => {
            const done   = verStep > idx;
            const active = verStep === idx && isScanning;
            return (
              <View key={idx} style={styles.stepRow}>
                <View style={[
                  styles.stepIcon,
                  done   && styles.stepIconDone,
                  active && styles.stepIconActive,
                ]}>
                  <Ionicons
                    name={(done ? 'checkmark' : step.icon) as any}
                    size={14}
                    color={done || active ? '#fff' : 'rgba(255,255,255,0.35)'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepLabel, (done || active) && styles.stepLabelOn]}>
                    {step.label}
                  </Text>
                  <Text style={styles.stepSub}>{step.sub}</Text>
                </View>
                {active && <View style={styles.activePulse}><View style={styles.activeDot} /></View>}
              </View>
            );
          })}
        </View>

        {/* ── Buttons ── */}
        <View style={styles.btnArea}>
          {!isScanning && !completed && (
            <TouchableOpacity style={styles.primaryBtn} onPress={handleStartScan}>
              <Ionicons name="scan" size={18} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.primaryBtnText}>Begin Verification</Text>
            </TouchableOpacity>
          )}
          {isScanning && (
            <TouchableOpacity style={styles.troubleshootBtn}>
              <Ionicons name="construct-outline" size={15} color={Colors.textMuted} />
              <Text style={styles.troubleshootText}> Troubleshoot</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
            <Text style={styles.cancelText}>Cancel Verification</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>PROTECTED BY SOVEREIGN LEDGER ENCRYPTION V4.2</Text>
      </Animated.View>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  inner:     { flex: 1, paddingHorizontal: 22, paddingTop: 54, paddingBottom: 24 },
  center:    { justifyContent: 'center', alignItems: 'center', padding: 32 },

  permTitle: { fontSize: 18, fontWeight: '700', color: '#fff', marginTop: 16, marginBottom: 8 },
  permDesc:  { fontSize: 14, color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  permBtn:   { backgroundColor: Colors.primary, borderRadius: BorderRadius.lg, paddingHorizontal: 32, paddingVertical: 14 },
  permBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  header:    { flexDirection: 'row', alignItems: 'center', marginBottom: 22, gap: 8 },
  closeBtn:  { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center', alignItems: 'center' },
  brandRow:  { flex: 1, flexDirection: 'row', alignItems: 'center' },
  brandText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  secureBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(78,222,163,0.15)', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4 },
  secureDot:   { width: 5, height: 5, borderRadius: 2.5, backgroundColor: Colors.success },
  secureText:  { color: Colors.success, fontSize: 9, fontWeight: '700', letterSpacing: 1 },

  secLabel: { fontSize: 9, color: 'rgba(255,255,255,0.4)', letterSpacing: 2, fontWeight: '700', marginBottom: 4 },
  title:    { fontSize: 20, fontWeight: '800', color: '#fff', lineHeight: 28, marginBottom: 6 },
  desc:     { fontSize: 12, color: 'rgba(255,255,255,0.5)', lineHeight: 18, marginBottom: 16 },

  camCard: { borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(78,222,163,0.3)', marginBottom: 18, elevation: 6, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 12 },
  camBox:  { height: 240, backgroundColor: '#000' },
  camBadgesRow: { position: 'absolute', top: 10, left: 10, right: 10, flexDirection: 'row', gap: 6, zIndex: 10 },
  camBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4 },
  camBadgeDot: { width: 6, height: 6, borderRadius: 3 },
  camBadgeText: { color: '#fff', fontSize: 10, fontWeight: '600' },
  corner:  { position: 'absolute', width: 20, height: 20, borderColor: Colors.success, borderWidth: 2.5 },
  cTL:     { top: 40, left: 10,  borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 4 },
  cTR:     { top: 40, right: 10, borderLeftWidth: 0,  borderBottomWidth: 0, borderTopRightRadius: 4 },
  cBL:     { bottom: 10, left: 10,  borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 4 },
  cBR:     { bottom: 10, right: 10, borderLeftWidth: 0,  borderTopWidth: 0, borderBottomRightRadius: 4 },
  scanBar: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: Colors.success, opacity: 0.9 },
  challengeRow: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 9, gap: 7,
  },
  challengeText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  successOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,55,25,0.82)', justifyContent: 'center', alignItems: 'center', gap: 10 },
  successText:    { color: Colors.success, fontSize: 20, fontWeight: '800' },

  stepsContainer: { gap: 10, marginBottom: 18 },
  stepRow:   { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  stepIcon:  { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center' },
  stepIconDone:   { backgroundColor: Colors.successDark, borderColor: Colors.success },
  stepIconActive: { backgroundColor: Colors.primary, borderColor: Colors.primaryLight },
  stepLabel: { color: 'rgba(255,255,255,0.4)', fontSize: 13, fontWeight: '600' },
  stepLabelOn: { color: '#fff' },
  stepSub:   { color: 'rgba(255,255,255,0.3)', fontSize: 11, marginTop: 2, lineHeight: 16 },
  activePulse: { justifyContent: 'center', alignItems: 'center' },
  activeDot:   { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.success },

  btnArea:        { gap: 10 },
  primaryBtn:     { backgroundColor: Colors.primary, borderRadius: BorderRadius.lg, paddingVertical: 15, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  troubleshootBtn: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: BorderRadius.lg, paddingVertical: 12 },
  troubleshootText: { color: Colors.textMuted, fontSize: 14, fontWeight: '600' },
  cancelBtn:   { borderRadius: BorderRadius.lg, paddingVertical: 13, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center' },
  cancelText:  { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontWeight: '600' },
  footer:      { textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: 9, letterSpacing: 1.2, marginTop: 'auto', paddingTop: 12 },
});
