import { ThemedText } from '@/components/themed-text';
import {
  formatDate,
  REPEAT_LABELS,
  type Todo,
  useTodos,
} from '@/context/todos-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useColorScheme,
  View,
} from 'react-native';

import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

const DAY_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function dateKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

// Returns all dates a repeating todo falls on within a given month.
// Only projects active (non-completed) tasks.
function repeatOccurrencesInMonth(todo: Todo, year: number, month: number): Date[] {
  if (!todo.dueDate || !todo.repeat || todo.completed) return [];

  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);

  let cur = new Date(todo.dueDate);
  cur.setHours(0, 0, 0, 0);

  // Advance past any occurrences before the month
  while (cur < monthStart) {
    if (todo.repeat === 'weekly') cur.setDate(cur.getDate() + 7);
    else if (todo.repeat === 'monthly') cur.setMonth(cur.getMonth() + 1);
    else cur.setFullYear(cur.getFullYear() + 1);
  }

  const results: Date[] = [];
  while (cur <= monthEnd) {
    results.push(new Date(cur));
    if (todo.repeat === 'weekly') cur.setDate(cur.getDate() + 7);
    else if (todo.repeat === 'monthly') cur.setMonth(cur.getMonth() + 1);
    else cur.setFullYear(cur.getFullYear() + 1);
  }
  return results;
}

// ─── Task Detail Modal ────────────────────────────────────────────────────────

interface DetailModalProps {
  todo: Todo | null;
  occurrenceDate: Date;
  onClose: () => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  cardBg: string;
  inputBorder: string;
  subtleText: string;
  accent: string;
  textColor: string;
}

function DetailModal({ todo, occurrenceDate, onClose, onToggle, onDelete, cardBg, inputBorder, subtleText, accent, textColor }: DetailModalProps) {
  const translateY = useSharedValue(600);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - translateY.value / 600) * 0.5,
  }));

  // Slide in when a new todo is shown
  useEffect(() => {
    if (todo) {
      translateY.value = 600;
      translateY.value = withTiming(0, { duration: 300 });
    }
  }, [todo?.id]);

  function animateClose() {
    translateY.value = withTiming(600, { duration: 250 });
    setTimeout(onClose, 250);
  }

  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetY([0, 10])
    .onUpdate(e => {
      translateY.value = Math.max(0, e.translationY);
    })
    .onEnd(e => {
      if (e.translationY > 120) {
        animateClose();
      } else {
        translateY.value = withTiming(0, { duration: 200 });
      }
    });

  if (!todo) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isOverdue = !todo.completed && occurrenceDate < today;

  return (
    <Modal transparent animationType="none" visible={!!todo} onRequestClose={animateClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        {/* Overlay fades with the sheet */}
        <Animated.View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#000' }, overlayStyle]} />
        <Pressable style={StyleSheet.absoluteFillObject} onPress={animateClose} />

        <GestureDetector gesture={panGesture}>
          <Animated.View style={[styles.sheet, { backgroundColor: cardBg }, sheetStyle]}>
            <View style={[styles.handle, { backgroundColor: inputBorder }]} />

            <ThemedText style={[styles.detailTitle, { color: textColor }]} numberOfLines={3}>
              {todo.text}
            </ThemedText>

            <View style={[styles.detailRows, { borderColor: inputBorder }]}>
              <View style={[styles.detailRow, { borderBottomColor: inputBorder }]}>
                <ThemedText style={[styles.detailLabel, { color: subtleText }]}>Due date</ThemedText>
                <ThemedText style={[styles.detailValue, { color: isOverdue ? '#FF3B30' : textColor }]}>
                  {formatDate(occurrenceDate)}
                </ThemedText>
              </View>
              <View style={[styles.detailRow, { borderBottomColor: inputBorder }]}>
                <ThemedText style={[styles.detailLabel, { color: subtleText }]}>Repeat</ThemedText>
                <ThemedText style={[styles.detailValue, { color: textColor }]}>
                  {todo.repeat ? REPEAT_LABELS[todo.repeat] : 'None'}
                </ThemedText>
              </View>
              <View style={styles.detailRow}>
                <ThemedText style={[styles.detailLabel, { color: subtleText }]}>Status</ThemedText>
                <View style={[styles.statusBadge, { backgroundColor: todo.completed ? '#34C75922' : '#0a7ea422' }]}>
                  <ThemedText style={[styles.statusText, { color: todo.completed ? '#34C759' : accent }]}>
                    {todo.completed ? 'Completed' : 'Active'}
                  </ThemedText>
                </View>
              </View>
            </View>

            <Pressable
              onPress={() => { onToggle(todo.id); animateClose(); }}
              style={({ pressed }) => [styles.actionBtn, { backgroundColor: accent, opacity: pressed ? 0.7 : 1 }]}
            >
              <ThemedText style={styles.actionBtnText}>
                {todo.completed ? 'Mark as Active' : 'Mark as Complete'}
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={() => { onDelete(todo.id); animateClose(); }}
              style={({ pressed }) => [styles.actionBtn, styles.deleteActionBtn, { opacity: pressed ? 0.7 : 1 }]}
            >
              <ThemedText style={[styles.actionBtnText, { color: '#FF3B30' }]}>Delete Task</ThemedText>
            </Pressable>
          </Animated.View>
        </GestureDetector>
      </View>
    </Modal>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function CalendarScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const { todos, toggleTodo, deleteTodo } = useTodos();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [detailTodo, setDetailTodo] = useState<Todo | null>(null);
  const [detailOccurrenceDate, setDetailOccurrenceDate] = useState<Date>(today);

  const bg = colorScheme === 'dark' ? '#121212' : '#F2F2F7';
  const cardBg = colorScheme === 'dark' ? '#1C1C1E' : '#FFFFFF';
  const inputBorder = colorScheme === 'dark' ? '#3A3A3C' : '#E0E0E0';
  const textColor = colorScheme === 'dark' ? '#FFFFFF' : '#000000';
  const subtleText = '#8E8E93';
  const accent = '#0a7ea4';
  const mutedBg = colorScheme === 'dark' ? '#2C2C2E' : '#F2F2F7';

  // Build date key → todos map for visible month, including repeat projections
  const todosByDay = todos.reduce<Record<string, Todo[]>>((acc, todo) => {
    if (!todo.dueDate) return acc;
    const dates = todo.repeat && !todo.completed
      ? repeatOccurrencesInMonth(todo, cursor.getFullYear(), cursor.getMonth())
      : [new Date(todo.dueDate)];
    dates.forEach(date => {
      const key = dateKey(date);
      if (!acc[key]) acc[key] = [];
      if (!acc[key].includes(todo)) acc[key].push(todo);
    });
    return acc;
  }, {});

  // Build calendar grid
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
  const selectedTodos = todos.filter(t => {
    if (!t.dueDate) return false;
    if (isSameDay(new Date(t.dueDate), selectedDate)) return true;
    if (t.repeat && !t.completed) {
      const occurrences = repeatOccurrencesInMonth(t, selectedDate.getFullYear(), selectedDate.getMonth());
      return occurrences.some(d => isSameDay(d, selectedDate));
    }
    return false;
  });

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]}>
      {/* Header */}
      <View style={styles.header}>
        <ThemedText type="title" style={styles.title}>Calendar</ThemedText>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Calendar card */}
        <View style={[styles.calCard, { backgroundColor: cardBg }]}>
          {/* Month nav */}
          <View style={styles.navRow}>
            <Pressable
              onPress={() => setCursor(c => new Date(c.getFullYear(), c.getMonth() - 1, 1))}
              hitSlop={12}
            >
              <ThemedText style={[styles.navArrow, { color: accent }]}>‹</ThemedText>
            </Pressable>
            <ThemedText style={[styles.monthLabel, { color: textColor }]}>
              {MONTH_NAMES[cursor.getMonth()]} {cursor.getFullYear()}
            </ThemedText>
            <Pressable
              onPress={() => setCursor(c => new Date(c.getFullYear(), c.getMonth() + 1, 1))}
              hitSlop={12}
            >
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
              if (!date) return <View key={`e-${i}`} style={styles.dayCell} />;

              const key = dateKey(date);
              const dayTodos = todosByDay[key] ?? [];
              const activeDots = dayTodos.filter(t => !t.completed).length;
              const completedDots = dayTodos.filter(t => t.completed).length;
              const isToday = isSameDay(date, today);
              const isSelected = isSameDay(date, selectedDate);

              return (
                <Pressable
                  key={date.toISOString()}
                  onPress={() => setSelectedDate(date)}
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
                        isToday && !isSelected && { color: accent, fontWeight: '600' },
                        isSelected && { color: '#FFFFFF', fontWeight: '700' },
                      ]}
                    >
                      {date.getDate()}
                    </ThemedText>
                  </View>
                  {/* Task dots */}
                  {(activeDots > 0 || completedDots > 0) && (
                    <View style={styles.dotsRow}>
                      {activeDots > 0 && (
                        <View style={[styles.dot, { backgroundColor: accent }]} />
                      )}
                      {completedDots > 0 && (
                        <View style={[styles.dot, { backgroundColor: '#34C759' }]} />
                      )}
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Selected day tasks */}
        <View style={styles.taskSection}>
          <ThemedText style={[styles.sectionTitle, { color: subtleText }]}>
            {formatDate(selectedDate).toUpperCase()}
          </ThemedText>

          {selectedTodos.length === 0 ? (
            <ThemedText style={[styles.emptyDay, { color: subtleText }]}>
              No tasks for this day.
            </ThemedText>
          ) : (
            selectedTodos.map(todo => (
              <Pressable
                key={todo.id}
                onPress={() => { setDetailTodo(todo); setDetailOccurrenceDate(selectedDate); }}
                style={({ pressed }) => [
                  styles.taskRow,
                  { backgroundColor: cardBg, opacity: pressed ? 0.7 : 1 },
                ]}
              >
                {/* Status dot */}
                <View style={[
                  styles.statusDot,
                  { backgroundColor: todo.completed ? '#34C759' : accent },
                ]} />

                <View style={styles.taskRowContent}>
                  <ThemedText
                    style={[
                      styles.taskRowText,
                      todo.completed && { textDecorationLine: 'line-through', color: subtleText },
                    ]}
                    numberOfLines={1}
                  >
                    {todo.text}
                  </ThemedText>
                  {todo.repeat && (
                    <ThemedText style={[styles.taskRowMeta, { color: subtleText }]}>
                      ↻ {REPEAT_LABELS[todo.repeat]}
                    </ThemedText>
                  )}
                </View>

                <ThemedText style={[styles.chevron, { color: subtleText }]}>›</ThemedText>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>

      <DetailModal
        todo={detailTodo}
        occurrenceDate={detailOccurrenceDate}
        onClose={() => setDetailTodo(null)}
        onToggle={toggleTodo}
        onDelete={deleteTodo}
        cardBg={cardBg}
        inputBorder={inputBorder}
        subtleText={subtleText}
        accent={accent}
        textColor={textColor}
      />
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
  },
  title: { fontSize: 28, fontWeight: '700' },
  scroll: {
    padding: 16,
    gap: 16,
  },

  // Calendar card
  calCard: {
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navArrow: {
    fontSize: 30,
    lineHeight: 32,
    fontWeight: '300',
  },
  monthLabel: {
    fontSize: 17,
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
    aspectRatio: 0.85,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 2,
    gap: 2,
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
  dotsRow: {
    flexDirection: 'row',
    gap: 3,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },

  // Task section
  taskSection: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  emptyDay: {
    fontSize: 15,
    textAlign: 'center',
    paddingVertical: 24,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  taskRowContent: {
    flex: 1,
    gap: 2,
  },
  taskRowText: {
    fontSize: 16,
  },
  taskRowMeta: {
    fontSize: 12,
  },
  chevron: {
    fontSize: 20,
    fontWeight: '300',
  },

  // Detail modal
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
    gap: 16,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 4,
  },
  detailTitle: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
  },
  detailRows: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    overflow: 'hidden',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  detailLabel: {
    fontSize: 15,
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  },
  deleteActionBtn: {
    backgroundColor: '#FF3B3011',
  },
});
