import { ReactNode, useEffect, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, TextInput } from "react-native";

export type Item = {
  id: string;
  cat: string;
  name: string;
  weight: number;
  desc: string;
  image: string;
  fav: boolean;
};
export type Food = { id: string; name: string; kcal: number; protein: number }; // لكل 100 جم
export type Line = {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
};
export type Meal = { id: string; day: string; lines: Line[] };
export type DB = {
  items: Item[];
  foods: Food[];
  log: Meal[];
  goalKcal: string;
  goalProtein: string;
};

export const KEY = "inaa-db";
export const EMPTY: DB = {
  items: [],
  foods: [],
  log: [],
  goalKcal: "",
  goalProtein: "",
};
export const CATS = [
  "طبق",
  "حلة",
  "طاسة",
  "علبة",
  "غطا",
  "معلقة",
  "شوكة",
  "أخرى",
];
export const NEW_ITEM = {
  id: "",
  cat: "طبق",
  name: "",
  weight: "",
  desc: "",
  image: "",
  fav: false,
};

// أرقام عربية أو إنجليزية، والناتج 0 لو النص مش رقم
export const num = (t: string) =>
  Number(
    t
      .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
      .replace(/[٫,]/g, "."),
  ) || 0;
export const round = (n: number) => Math.round(n * 10) / 10;
export const uid = () => Date.now().toString();
export const dayKey = (back = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - back);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
export const sum = (lines: Line[], k: "grams" | "kcal" | "protein") =>
  round(lines.reduce((s, l) => s + l[k], 0));

export function Btn({
  label,
  onPress,
  on,
}: {
  label: string;
  onPress: () => void;
  on?: boolean;
}) {
  return (
    <Pressable
      style={({ pressed }) => [s.btn, on && s.on, pressed && s.pressed]}
      onPress={onPress}
    >
      <Text style={s.text}>{label}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  value,
  set,
  numeric,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  numeric?: boolean;
}) {
  return (
    <TextInput
      style={s.input}
      placeholder={label}
      placeholderTextColor="#8A9BB5"
      value={value}
      onChangeText={set}
      keyboardType={numeric ? "decimal-pad" : "default"}
    />
  );
}

// ظهور ناعم مع حركة لفوق
export function FadeIn({ children }: { children: ReactNode }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 260,
      useNativeDriver: true,
    }).start();
  }, [v]);
  const translateY = v.interpolate({
    inputRange: [0, 1],
    outputRange: [20, 0],
  });
  return (
    <Animated.View style={{ opacity: v, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0B0F14", padding: 16 },
  title: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 8,
  },
  head: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginVertical: 12,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginBottom: 8,
  },
  btn: {
    backgroundColor: "#13233A",
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: "center",
    marginBottom: 4,
  },
  on: { backgroundColor: "#1D6FE0" },
  pressed: { transform: [{ scale: 0.95 }], opacity: 0.8 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  tile: { width: "48%" },
  huge: { color: "#5AA2FF", fontSize: 72, fontWeight: "900" },
  nav: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#13233A",
    borderRadius: 22,
    paddingTop: 6,
    paddingBottom: 2,
    marginTop: 8,
  },
  input: {
    backgroundColor: "#13233A",
    color: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    textAlign: "right",
  },
  card: {
    backgroundColor: "#13233A",
    borderRadius: 22,
    padding: 18,
    marginBottom: 12,
    alignItems: "center",
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 12,
    marginVertical: 8,
    alignSelf: "center",
  },
  text: { color: "#FFFFFF", fontSize: 16, textAlign: "center" },
  label: { color: "#8A9BB5", textAlign: "center", marginBottom: 6 },
  big: {
    color: "#2F80ED",
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
  },
  track: {
    width: "100%",
    height: 10,
    borderRadius: 5,
    backgroundColor: "#0B0F14",
    marginTop: 8,
  },
  fill: { height: 10, borderRadius: 5, backgroundColor: "#2F80ED" },
});
