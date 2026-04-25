import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { BarChart } from 'react-native-chart-kit';
import { Colors } from '../../constants/theme';

const { width } = Dimensions.get('window');

interface Props {
  data: { label: string; amount: number }[];
  currency?: string;
}

export default function SpendingBarChart({ data, currency = 'USD' }: Props) {
  const chartWidth = width - 80;

  const fallback = [
    { label: 'Mon', amount: 120 },
    { label: 'Tue', amount: 450 },
    { label: 'Wed', amount: 280 },
    { label: 'Thu', amount: 650 },
    { label: 'Fri', amount: 390 },
    { label: 'Sat', amount: 820 },
    { label: 'Sun', amount: 210 },
  ];

  const displayData = data.length > 0 ? data : fallback;

  return (
    <BarChart
      data={{
        labels: displayData.map((d) => d.label),
        datasets: [{ data: displayData.map((d) => d.amount) }],
      }}
      width={chartWidth}
      height={150}
      yAxisLabel=""
      yAxisSuffix=""
      chartConfig={{
        backgroundColor: Colors.surface,
        backgroundGradientFrom: Colors.surface,
        backgroundGradientTo: Colors.surface,
        decimalPlaces: 0,
        color: (opacity = 1) => `rgba(0, 71, 171, ${opacity})`,
        labelColor: () => Colors.textMuted,
        barPercentage: 0.6,
        propsForBackgroundLines: {
          strokeDasharray: '4',
          stroke: Colors.borderLight,
        },
      }}
      style={{ borderRadius: 12, marginLeft: -16 }}
      withInnerLines={true}
      showValuesOnTopOfBars={false}
      fromZero
    />
  );
}
