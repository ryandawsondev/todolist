import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  useColorScheme,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';

const DAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface Props {
  visible: boolean;
  value?: Date;
  onConfirm: (date: Date) => void;
  onCancel: () => void;
}

export function CalendarPicker({ visible, value, onConfirm, onCancel }: Props) {
  const colorScheme = useColorScheme() ?? 'light';
  const isDark = colorScheme === 'dark';

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [cursor, setCursor] = useState<Date>(() => {
    const d = value ?? today;
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState<Date | undefined>(value);

  const cardBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const overlayBg = isDark ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.4)';
  const subtleText = '#8E8E93';
  const accent = '#0a7ea4';
  const textColor = isDark ? '#FFFFFF' : '#000000';
  const mutedBg = isDark ? '#2C2C2E' : '#F2F2F7';
  const borderColor = isDark ? '#3A3A3C' : '#E0E0E0';

  function prevMonth() {
    setCursor(c => new Date(c.getFullYear(), c.getMonth() - 1, 1));
  }

  function nextMonth() {
    setCursor(c => new Date(c.getFullYear(), c.getMonth() + 1, 1));
  }

  function buildDays(): (Date | null)[] {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    return cells;
  }

  const days = buildDays();

  function isSameDay(a: Date, b: Date) {
    return a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
  }

  function handleConfirm() {
    if (selected) onConfirm(selected);
  }

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <Pressable style={[styles.overlay, { backgroundColor: overlayBg }]} onPress={onCancel}>
        <Pressable style={[styles.card, { backgroundColor: cardBg }]}>

          {/* Month navigation */}
          <View style={styles.navRow}>
            <Pressable onPress={prevMonth} hitSlop={10} style={styles.navBtn}>
              <ThemedText style={[styles.navArrow, { color: accent }]}>‹</ThemedText>
            </Pressable>
            <ThemedText style={[styles.monthLabel, { color: textColor }]}>
              {MONTH_NAMES[cursor.getMonth()]} {cursor.getFullYear()}
            </ThemedText>
            <Pressable onPress={nextMonth} hitSlop={10} style={styles.navBtn}>
              <ThemedText style={[styles.navArrow, { color: accent }]}>›</ThemedText>
            </Pressable>
          </View>

          {/* Day name headers */}
          <View style={styles.dayNamesRow}>
            {DAY_NAMES.map(d => (
              <ThemedText key={d} style={[styles.dayName, { color: subtleText }]}>{d}</ThemedText>
            ))}
          </View>

          {/* Day grid */}
          <View style={styles.grid}>
            {days.map((date, i) => {
              if (!date) return <View key={`empty-${i}`} style={styles.dayCell} />;

              const isPast = date < today;
              const isToday = isSameDay(date, today);
              const isSelected = selected ? isSameDay(date, selected) : false;

              return (
                <Pressable
                  key={date.toISOString()}
                  onPress={() => !isPast && setSelected(date)}
                  style={styles.dayCell}
                >
                  <View
                    style={[
                      styles.dayHighlight,
                      isSelected && { backgroundColor: accent },
                      isToday && !isSelected && { backgroundColor: mutedBg },
                    ]}
                  >
                    <ThemedText
                      style={[
                        styles.dayText,
                        isPast && { color: borderColor },
                        isToday && !isSelected && { color: accent, fontWeight: '600' },
                        isSelected && { color: '#FFFFFF', fontWeight: '700' },
                      ]}
                    >
                      {date.getDate()}
                    </ThemedText>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Actions */}
          <View style={[styles.actionsRow, { borderTopColor: borderColor }]}>
            <Pressable onPress={onCancel} style={styles.actionBtn}>
              <ThemedText style={{ color: subtleText }}>Cancel</ThemedText>
            </Pressable>
            <Pressable
              onPress={handleConfirm}
              style={[styles.actionBtn, styles.confirmBtn, { backgroundColor: accent, opacity: selected ? 1 : 0.4 }]}
              disabled={!selected}
            >
              <ThemedText style={{ color: '#FFFFFF', fontWeight: '600' }}>Confirm</ThemedText>
            </Pressable>
          </View>

        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    width: '88%',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    padding: 4,
  },
  navArrow: {
    fontSize: 28,
    lineHeight: 30,
    fontWeight: '300',
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  dayNamesRow: {
    flexDirection: 'row',
  },
  dayName: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '500',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayHighlight: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 15,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
  },
  actionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  confirmBtn: {
    borderRadius: 8,
  },
});
