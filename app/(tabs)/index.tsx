import { CalendarPicker } from "@/components/calendar-picker";
import { ThemedText } from "@/components/themed-text";
import {
  formatDate,
  REPEAT_LABELS,
  REPEAT_OPTIONS,
  useTodos,
  type Repeat,
  type Todo,
} from "@/context/todos-context";
import React, { useState } from "react";
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInput,
  useColorScheme,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

type Filter = "active" | "completed";

// ─── TodoItem ────────────────────────────────────────────────────────────────

interface TodoItemProps {
  item: Todo;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  cardBg: string;
  inputBorder: string;
  subtleText: string;
  accent: string;
  slideDirection: "left" | "right";
}

function TodoItem({
  item,
  onToggle,
  onDelete,
  cardBg,
  inputBorder,
  subtleText,
  accent,
  slideDirection,
}: TodoItemProps) {
  const translateX = useSharedValue(0);
  const swipeX = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value + swipeX.value }],
  }));

  const deleteOpacity = useAnimatedStyle(() => {
    const abs = Math.abs(swipeX.value);
    if (abs <= 80) return { opacity: abs / 80 };
    return { opacity: Math.max(0, 1 - (abs - 80) / 120) };
  });

  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-10, 10])
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      swipeX.value = Math.min(0, e.translationX);
    })
    .onEnd((e) => {
      if (e.translationX < -80) {
        swipeX.value = withTiming(-500, { duration: 250 });
        setTimeout(() => onDelete(item.id), 250);
      } else {
        swipeX.value = withSpring(0, { damping: 20, stiffness: 200 });
      }
    });

  function handleToggle() {
    translateX.value = withTiming(slideDirection === "right" ? 500 : -500, {
      duration: 300,
    });
    setTimeout(() => onToggle(item.id), 300);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isOverdue =
    item.dueDate && !item.completed && new Date(item.dueDate) < today;

  return (
    <View>
      {/* Delete background */}
      <Animated.View style={[styles.deleteBg, deleteOpacity]}>
        <ThemedText style={styles.deleteBgText}>Delete</ThemedText>
      </Animated.View>

      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[styles.todoItem, { backgroundColor: cardBg }, animatedStyle]}
        >
          <Pressable onPress={handleToggle} style={styles.checkArea}>
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: item.completed ? accent : inputBorder,
                  backgroundColor: item.completed ? accent : "transparent",
                },
              ]}
            >
              {item.completed && (
                <ThemedText style={styles.checkmark}>✓</ThemedText>
              )}
            </View>
            <View style={styles.todoContent}>
              <ThemedText
                style={[
                  styles.todoText,
                  item.completed && {
                    textDecorationLine: "line-through",
                    color: subtleText,
                  },
                ]}
                numberOfLines={2}
              >
                {item.text}
              </ThemedText>
              {(item.dueDate || item.repeat) && (
                <View style={styles.metaRow}>
                  {item.dueDate && (
                    <ThemedText
                      style={[
                        styles.metaText,
                        { color: isOverdue ? "#FF3B30" : subtleText },
                      ]}
                    >
                      {isOverdue ? "⚠ " : "📅 "}
                      {formatDate(new Date(item.dueDate))}
                    </ThemedText>
                  )}
                  {item.repeat && (
                    <ThemedText
                      style={[
                        styles.metaBadge,
                        { color: accent, borderColor: accent },
                      ]}
                    >
                      ↻ {REPEAT_LABELS[item.repeat]}
                    </ThemedText>
                  )}
                </View>
              )}
            </View>
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

export default function TodoScreen() {
  const colorScheme = useColorScheme() ?? "light";
  const { todos, addTodo, toggleTodo, deleteTodo, sortByDueDate } = useTodos();

  const [input, setInput] = useState("");
  const [filter, setFilter] = useState<Filter>("active");
  const [dueDate, setDueDate] = useState<Date>(new Date());
  const [repeat, setRepeat] = useState<Repeat | undefined>(undefined);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const bg = colorScheme === "dark" ? "#121212" : "#F2F2F7";
  const cardBg = colorScheme === "dark" ? "#1C1C1E" : "#FFFFFF";
  const inputBorder = colorScheme === "dark" ? "#3A3A3C" : "#E0E0E0";
  const placeholderColor = colorScheme === "dark" ? "#636366" : "#AEAEB2";
  const textColor = colorScheme === "dark" ? "#FFFFFF" : "#000000";
  const subtleText = "#8E8E93";
  const accent = "#0a7ea4";

  function handleAdd() {
    const text = input.trim();
    if (!text) return;
    addTodo(text, dueDate, repeat);
    setInput("");
    setDueDate(new Date());
    setRepeat(undefined);
    Keyboard.dismiss();
  }

  function onRefresh() {
    setRefreshing(true);
    sortByDueDate();
    setTimeout(() => setRefreshing(false), 500);
  }

  const visible = todos.filter((t) =>
    filter === "active" ? !t.completed : t.completed,
  );

  const remaining = todos.filter((t) => !t.completed).length;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Header */}
        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            My Tasks
          </ThemedText>
          <ThemedText style={[styles.count, { color: subtleText }]}>
            {remaining} remaining
          </ThemedText>
        </View>

        {/* Add task form */}
        <View
          style={[
            styles.formCard,
            { backgroundColor: cardBg, borderColor: inputBorder },
          ]}
        >
          <TextInput
            style={[
              styles.input,
              { color: textColor, borderBottomColor: inputBorder },
            ]}
            placeholder="Task name…"
            placeholderTextColor={placeholderColor}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={handleAdd}
            returnKeyType="done"
          />

          <View style={styles.formRow}>
            <ThemedText style={[styles.formLabel, { color: subtleText }]}>
              Due date
            </ThemedText>
            <Pressable
              onPress={() => setShowDatePicker(true)}
              style={[styles.formValue, { borderColor: inputBorder }]}
            >
              <ThemedText style={{ color: textColor, fontSize: 14 }}>
                {formatDate(dueDate)}
              </ThemedText>
            </Pressable>
          </View>

          <View style={styles.formRow}>
            <ThemedText style={[styles.formLabel, { color: subtleText }]}>
              Repeat
            </ThemedText>
            <View style={styles.repeatPills}>
              {REPEAT_OPTIONS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setRepeat(repeat === r ? undefined : r)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: repeat === r ? accent : "transparent",
                      borderColor: repeat === r ? accent : inputBorder,
                    },
                  ]}
                >
                  <ThemedText
                    style={[
                      styles.pillText,
                      { color: repeat === r ? "#fff" : subtleText },
                    ]}
                  >
                    {REPEAT_LABELS[r]}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </View>

          <Pressable
            onPress={handleAdd}
            style={({ pressed }) => [
              styles.addButton,
              {
                backgroundColor: accent,
                opacity: pressed ? 0.7 : input.trim() ? 1 : 0.4,
              },
            ]}
          >
            <ThemedText style={styles.addButtonText}>Add Task</ThemedText>
          </Pressable>
        </View>

        {/* Filter tabs */}
        <View style={[styles.filterRow, { backgroundColor: cardBg }]}>
          {(["active", "completed"] as Filter[]).map((f) => (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              style={[
                styles.filterTab,
                filter === f && {
                  borderBottomColor: accent,
                  borderBottomWidth: 2,
                },
              ]}
            >
              <ThemedText
                style={[
                  styles.filterLabel,
                  { color: filter === f ? accent : subtleText },
                ]}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </ThemedText>
            </Pressable>
          ))}
        </View>

        {/* List */}
        <FlatList
          data={visible}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={accent}
            />
          }
          ListEmptyComponent={
            <ThemedText style={[styles.empty, { color: subtleText }]}>
              {filter === "completed"
                ? "No completed tasks."
                : "No tasks yet. Add one above!"}
            </ThemedText>
          }
          renderItem={({ item }) => (
            <TodoItem
              item={item}
              onToggle={toggleTodo}
              onDelete={deleteTodo}
              cardBg={cardBg}
              inputBorder={inputBorder}
              subtleText={subtleText}
              accent={accent}
              slideDirection={filter === "active" ? "right" : "left"}
            />
          )}
        />
      </KeyboardAvoidingView>

      <CalendarPicker
        visible={showDatePicker}
        value={dueDate}
        onConfirm={(date) => {
          setDueDate(date);
          setShowDatePicker(false);
        }}
        onCancel={() => setShowDatePicker(false)}
      />
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  title: { fontSize: 28, fontWeight: "700" },
  count: { fontSize: 14 },
  formCard: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  input: {
    fontSize: 16,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  formRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  formLabel: {
    fontSize: 13,
    width: 64,
  },
  formValue: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  addButton: {
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: "center",
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 15,
  },
  repeatPills: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  pill: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  pillText: {
    fontSize: 13,
    fontWeight: "500",
  },
  filterRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    overflow: "hidden",
  },
  filterTab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  list: {
    padding: 16,
    gap: 10,
  },
  empty: {
    textAlign: "center",
    marginTop: 40,
    fontSize: 15,
  },
  todoItem: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  checkArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  checkmark: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 16,
  },
  todoContent: {
    flex: 1,
    gap: 4,
  },
  todoText: {
    fontSize: 16,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  metaText: {
    fontSize: 12,
  },
  metaBadge: {
    fontSize: 12,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  deleteBtn: {
    fontSize: 16,
    paddingLeft: 4,
  },
  deleteBg: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: "#FF3B30",
    borderRadius: 12,
    alignItems: "flex-end",
    justifyContent: "center",
    paddingRight: 20,
  },
  deleteBgText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 14,
  },
});
