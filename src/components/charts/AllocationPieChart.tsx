import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Colors, FontSizes } from '../../constants/theme';

const { width } = Dimensions.get('window');

interface Segment {
  label: string;
  percentage: number;
  color: string;
}

interface Props {
  segments: Segment[];
  centerLabel?: string;
  centerValue?: string;
}

export default function AllocationPieChart({ segments, centerLabel = 'Goal', centerValue = '75%' }: Props) {
  const SIZE = 130;
  const STROKE = 18;
  const R = (SIZE - STROKE) / 2;
  const CX = SIZE / 2;
  const CY = SIZE / 2;
  const circumference = 2 * Math.PI * R;

  let cumulativePct = 0;
  const arcs = segments.map((seg) => {
    const dash = (seg.percentage / 100) * circumference;
    const gap = circumference - dash;
    const offset = -cumulativePct / 100 * circumference - circumference / 4;
    cumulativePct += seg.percentage;
    return { ...seg, dash, gap, offset };
  });

  return (
    <View style={styles.container}>
      {/* SVG-like pie using View rotations */}
      <View style={styles.pieWrapper}>
        <View style={[styles.pieBase, { width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: STROKE, borderColor: Colors.borderLight }]}>
          {arcs.map((arc, i) => {
            const angle = (arc.dash / circumference) * 360;
            const startAngle = arcs.slice(0, i).reduce((acc, a) => acc + (a.dash / circumference) * 360, -90);
            return (
              <View
                key={i}
                style={[
                  styles.pieSegment,
                  {
                    borderColor: arc.color,
                    transform: [{ rotate: `${startAngle}deg` }],
                    borderTopWidth: STROKE,
                    borderRightWidth: angle > 90 ? STROKE : 0,
                    borderBottomWidth: angle > 180 ? STROKE : 0,
                    borderLeftWidth: angle > 270 ? STROKE : 0,
                  },
                ]}
              />
            );
          })}
        </View>
        <View style={styles.pieCenter}>
          <Text style={styles.pieCenterValue}>{centerValue}</Text>
          <Text style={styles.pieCenterLabel}>{centerLabel}</Text>
        </View>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        {segments.map((seg) => (
          <View key={seg.label} style={styles.legendRow}>
            <View style={[styles.legendDot, { backgroundColor: seg.color }]} />
            <Text style={styles.legendLabel}>{seg.label}</Text>
            <Text style={styles.legendPct}>{seg.percentage}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  pieWrapper: { position: 'relative', justifyContent: 'center', alignItems: 'center' },
  pieBase: { justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  pieSegment: {
    position: 'absolute', width: 130, height: 130, borderRadius: 65,
    borderColor: 'transparent',
  },
  pieCenter: {
    position: 'absolute', alignItems: 'center',
    backgroundColor: Colors.surface,
    width: 80, height: 80, borderRadius: 40,
    justifyContent: 'center',
  },
  pieCenterValue: { fontSize: 18, fontWeight: '800', color: Colors.primary },
  pieCenterLabel: { fontSize: 10, color: Colors.textMuted, fontWeight: '600' },
  legend: { flex: 1, gap: 10 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { flex: 1, fontSize: 12, color: Colors.textSecondary },
  legendPct: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary },
});
