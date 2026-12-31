import { useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Share, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { File, Paths } from "expo-file-system";

import { Btn, CATS, DB, dayKey, EMPTY, FadeIn, Field, Food, Item, KEY, Line, Meal, NEW_ITEM, num, round, s, sum, uid } from "../components/inaa-ui";

export default function Home() {
  const [db, setDb] = useState<DB>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("أدواتي");

  const [form, setForm] = useState(NEW_ITEM);
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("الكل");

  const [used, setUsed] = useState<Record<string, number>>({});
  const [reading, setReading] = useState("");
  const [foodId, setFoodId] = useState("");
  const [lines, setLines] = useState<Line[]>([]);

  const [food, setFood] = useState({ name: "", kcal: "", protein: "" });
  const [raw, setRaw] = useState("");
  const [cooked, setCooked] = useState("");
  const [parts, setParts] = useState("");
  const [backup, setBackup] = useState("");

  // تحميل البيانات مرة واحدة. لو القراءة فشلت مش بنحفظ فوق القديم
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v) setDb({ ...EMPTY, ...JSON.parse(v) });
        setLoaded(true);
      })
      .catch(() => Alert.alert("تعذر تحميل البيانات"));
  }, []);

  useEffect(() => {
    if (loaded) AsyncStorage.setItem(KEY, JSON.stringify(db)).catch(() => Alert.alert("تعذر الحفظ"));
  }, [db, loaded]);

  const update = (part: Partial<DB>) => setDb((old) => ({ ...old, ...part }));
  const confirm = (title: string, yes: () => void) =>
    Alert.alert(title, "", [{ text: "لا" }, { text: "أيوه", onPress: yes }]);

  // الصور
  const pick = async (camera: boolean) => {
    try {
      if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted)
        return Alert.alert("محتاج إذن الكاميرا");
      const open = camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
      const r = await open({ mediaTypes: ["images"], allowsEditing: true, quality: 0.5 });
      if (r.canceled) return;
      // ننسخ الصورة لمكان دائم
      const dest = new File(Paths.document, `${uid()}.jpg`);
      await new File(r.assets[0].uri).copy(dest);
      setForm((f) => ({ ...f, image: dest.uri }));
    } catch {
      Alert.alert("تعذر إضافة الصورة");
    }
  };
  const addPhoto = () =>
    Alert.alert("إضافة صورة", "", [
      { text: "إلغاء", style: "cancel" },
      { text: "المعرض", onPress: () => pick(false) },
      { text: "الكاميرا", onPress: () => pick(true) },
    ]);

  // الأدوات
  const saveItem = () => {
    const weight = num(form.weight);
    if (!form.name.trim() || weight <= 0) return Alert.alert("اكتب الاسم والوزن");
    const item: Item = { ...form, id: form.id || uid(), weight };
    update({ items: form.id ? db.items.map((i) => (i.id === item.id ? item : i)) : [...db.items, item] });
    closeForm();
  };
  const closeForm = () => {
    setForm(NEW_ITEM);
    setAdding(false);
  };
  const shown = db.items
    .filter((i) => (filter === "الكل" || i.cat === filter) && i.name.includes(search.trim()))
    .sort((a, b) => Number(b.fav) - Number(a.fav));

  // الوجبة
  const tare = db.items.reduce((t, i) => t + i.weight * (used[i.id] ?? 0), 0);
  const net = round(num(reading) - tare - sum(lines, "grams"));
  const addLine = () => {
    if (num(reading) <= 0 || net <= 0) return Alert.alert("راجع قراءة الميزان والأدوات المختارة");
    const f = db.foods.find((x) => x.id === foodId);
    setLines([...lines, {
      name: f?.name ?? "صنف", grams: net,
      kcal: round((net * (f?.kcal ?? 0)) / 100), protein: round((net * (f?.protein ?? 0)) / 100),
    }]);
    setReading("");
    setFoodId("");
  };
  const saveMeal = () => {
    update({ log: [{ id: uid(), day: dayKey(), lines }, ...db.log] });
    setLines([]);
    setUsed({});
    setTab("اليوم");
  };

  // اليوم والأسبوع
  const today = db.log.filter((m) => m.day === dayKey());
  const todayLines = today.flatMap((m) => m.lines);
  const week = Array.from({ length: 7 }, (_, n) => db.log.filter((m) => m.day === dayKey(n)).flatMap((m) => m.lines))
    .filter((d) => d.length > 0);
  const avg = (k: "kcal" | "protein") => round(week.reduce((t, d) => t + sum(d, k), 0) / (week.length || 1));

  const progress = (label: string, value: number, goal: number) => (
    <View style={s.card}>
      <Text style={s.text}>{label}: {value}{goal ? ` من ${goal}` : ""}</Text>
      {goal ? (
        <View style={s.track}>
          <View style={[s.fill, { width: `${Math.min(100, (value / goal) * 100)}%` }]} />
        </View>
      ) : null}
    </View>
  );

  const formView = (
    <View>
      <Text style={s.head}>{form.id ? "تعديل أداة" : "أداة جديدة"}</Text>
      <Field label="الاسم" value={form.name} set={(name) => setForm({ ...form, name })} />
      <Field label="الوزن وهي فاضية بالجرام" value={form.weight} set={(weight) => setForm({ ...form, weight })} numeric />
      <Field label="وصف (اختياري)" value={form.desc} set={(desc) => setForm({ ...form, desc })} />
      <View style={s.row}>
        {CATS.map((c) => <Btn key={c} label={c} on={form.cat === c} onPress={() => setForm({ ...form, cat: c })} />)}
      </View>
      <Btn label="إضافة صورة (اختياري)" onPress={addPhoto} />
      {form.image ? <Image source={{ uri: form.image }} style={s.photo} /> : null}
      <Btn on label={form.id ? "حفظ التعديل" : "حفظ الأداة"} onPress={saveItem} />
      <Btn label="رجوع" onPress={closeForm} />
    </View>
  );

  const listView = (
    <View>
      <Btn on label="＋ أداة جديدة" onPress={() => setAdding(true)} />
      <Field label="بحث بالاسم" value={search} set={setSearch} />
      <View style={s.row}>
        {["الكل", ...CATS].map((c) => <Btn key={c} label={c} on={filter === c} onPress={() => setFilter(c)} />)}
      </View>
      <View style={s.grid}>
      {shown.map((i) => (
        <View key={i.id} style={[s.card, s.tile]}>
          {i.image ? <Image source={{ uri: i.image }} style={s.photo} /> : null}
          <Text style={s.text}>{i.name} ({i.cat})</Text>
          <Text style={s.big}>{i.weight} جم</Text>
          {i.desc ? <Text style={s.label}>{i.desc}</Text> : null}
          <View style={s.row}>
            <Btn label={i.fav ? "★" : "☆"} onPress={() => update({ items: db.items.map((x) => (x.id === i.id ? { ...x, fav: !x.fav } : x)) })} />
            <Btn label="تعديل" onPress={() => { setForm({ ...i, weight: String(i.weight) }); setAdding(true); }} />
            <Btn label="حذف" onPress={() => confirm("تحذف الأداة؟", () => {
              update({ items: db.items.filter((x) => x.id !== i.id) });
              
            })} />
          </View>
        </View>
      ))}
      </View>
    </View>
  );

  const mealView = (
    <View>
      <Text style={s.label}>دوس على كل أداة على الميزان (كل ضغطة تزود واحدة)</Text>
      <View style={s.row}>
        {[...db.items].sort((a, b) => Number(b.fav) - Number(a.fav)).map((i) => (
          <Btn key={i.id} on={!!used[i.id]} label={used[i.id] ? `${i.name} × ${used[i.id]}` : i.name}
            onPress={() => setUsed({ ...used, [i.id]: (used[i.id] ?? 0) + 1 })} />
        ))}
      </View>
      <Btn label="مسح اختيار الأدوات" onPress={() => setUsed({})} />
      <Text style={s.label}>وزن الأدوات: {round(tare)} جم</Text>

      <Text style={s.label}>الصنف (من أكلاتي)</Text>
      <View style={s.row}>
        {db.foods.map((f) => <Btn key={f.id} label={f.name} on={foodId === f.id} onPress={() => setFoodId(f.id)} />)}
      </View>
      <Field label="قراءة الميزان الحالية (الكلي)" value={reading} set={setReading} numeric />
      <View style={s.card}>
        <Text style={s.label}>صافي الصنف بالجرام</Text>
        <Text style={s.huge}>{num(reading) > 0 ? net : 0}</Text>
      </View>
      <Btn on label="أضف الصنف" onPress={addLine} />

      {lines.map((l, n) => (
        <Text key={n} style={s.text}>{l.name}: {l.grams} جم، {l.kcal} سعرة، {l.protein} جم بروتين</Text>
      ))}
      {lines.length > 0 ? (
        <View style={s.row}>
          <Btn on label="احفظ الوجبة" onPress={saveMeal} />
          <Btn label="امسح آخر صنف" onPress={() => setLines(lines.slice(0, -1))} />
        </View>
      ) : null}
    </View>
  );

  const dayView = (
    <View>
      {progress("سعرات النهارده", sum(todayLines, "kcal"), num(db.goalKcal))}
      {progress("بروتين النهارده (جم)", sum(todayLines, "protein"), num(db.goalProtein))}
      <Text style={s.label}>هدفك اليومي: السعرات ثم البروتين</Text>
      <Field label="هدف السعرات" value={db.goalKcal} set={(goalKcal) => update({ goalKcal })} numeric />
      <Field label="هدف البروتين" value={db.goalProtein} set={(goalProtein) => update({ goalProtein })} numeric />

      <Text style={s.head}>متوسط آخر 7 أيام (الأيام المسجلة: {week.length})</Text>
      <Text style={s.label}>{avg("kcal")} سعرة، {avg("protein")} جم بروتين</Text>

      <Text style={s.head}>آخر الوجبات</Text>
      {db.log.slice(0, 20).map((m) => (
        <View key={m.id} style={s.card}>
          <Text style={s.label}>{m.day}</Text>
          {m.lines.map((l, n) => <Text key={n} style={s.text}>{l.name}: {l.grams} جم</Text>)}
          <Text style={s.label}>{sum(m.lines, "kcal")} سعرة، {sum(m.lines, "protein")} جم بروتين</Text>
          <View style={s.row}>
            <Btn label="كرر النهارده" onPress={() => update({ log: [{ ...m, id: uid(), day: dayKey() }, ...db.log] })} />
            <Btn label="حذف" onPress={() => confirm("تحذف الوجبة؟", () => update({ log: db.log.filter((x) => x.id !== m.id) }))} />
          </View>
        </View>
      ))}
    </View>
  );

  const addFood = () => {
    if (!food.name.trim() || num(food.kcal) <= 0) return Alert.alert("اكتب اسم الأكلة وسعراتها");
    update({ foods: [...db.foods, { id: uid(), name: food.name.trim(), kcal: num(food.kcal), protein: num(food.protein) }] });
    setFood({ name: "", kcal: "", protein: "" });
  };
  const restore = () => {
    try {
      const data = JSON.parse(backup);
      if (!Array.isArray(data.items) || !Array.isArray(data.foods) || !Array.isArray(data.log)) throw new Error();
      confirm("النسخة هتحل محل بياناتك الحالية، تكمل؟", () => {
        setDb({ ...EMPTY, ...data });
        setBackup("");
      });
    } catch {
      Alert.alert("النص ده مش نسخة صحيحة");
    }
  };

  const moreView = (
    <View>
      <Text style={s.head}>أكلاتي (القيم لكل 100 جم)</Text>
      <Field label="اسم الأكلة، مثلًا: رز مطبوخ" value={food.name} set={(name) => setFood({ ...food, name })} />
      <Field label="السعرات" value={food.kcal} set={(kcal) => setFood({ ...food, kcal })} numeric />
      <Field label="البروتين بالجرام" value={food.protein} set={(protein) => setFood({ ...food, protein })} numeric />
      <Btn on label="حفظ الأكلة" onPress={addFood} />
      {db.foods.map((f) => (
        <Btn key={f.id} label={`${f.name}: ${f.kcal} / ${f.protein}  (حذف)`}
          onPress={() => confirm("تحذف الأكلة؟", () => update({ foods: db.foods.filter((x) => x.id !== f.id) }))} />
      ))}

      <Text style={s.head}>الطبخ والتقسيم</Text>
      <Field label="وزن الأكل نيّئ" value={raw} set={setRaw} numeric />
      <Field label="وزنه بعد الطبخ (من غير الحلة)" value={cooked} set={setCooked} numeric />
      <Field label="عدد العلب" value={parts} set={setParts} numeric />
      {num(raw) > 0 && num(cooked) > 0 ? (
        <Text style={s.text}>كل 100 جم مطبوخ = {round((num(raw) / num(cooked)) * 100)} جم نيّئ</Text>
      ) : null}
      {num(cooked) > 0 && num(parts) > 0 ? (
        <Text style={s.text}>كل علبة = {round(num(cooked) / num(parts))} جم</Text>
      ) : null}

      <Text style={s.head}>النسخة الاحتياطية (من غير الصور)</Text>
      <Btn label="تصدير البيانات" onPress={() => Share.share({ message: JSON.stringify(db) })} />
      <Field label="الصق النسخة هنا" value={backup} set={setBackup} />
      <Btn label="استرجاع" onPress={restore} />
    </View>
  );

  const page = tab === "أدواتي" ? (adding ? formView : listView)
    : tab === "وجبة" ? mealView
    : tab === "اليوم" ? dayView
    : moreView;

  return (
    <SafeAreaView style={s.screen}>
      <Text style={s.title}>إناء</Text>
      <ScrollView key={`${tab}-${adding}`} keyboardShouldPersistTaps="handled">
        {loaded ? <FadeIn>{page}</FadeIn> : <Text style={s.label}>جاري التحميل...</Text>}
      </ScrollView>
      <View style={s.nav}>
        {["أدواتي", "وجبة", "اليوم", "المزيد"].map((t) => <Btn key={t} label={t} on={tab === t} onPress={() => setTab(t)} />)}
      </View>
    </SafeAreaView>
  );
}