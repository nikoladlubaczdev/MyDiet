import { useMemo, useRef, useState } from "react";

import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRecipes } from "@/features/recipes/hooks/useRecipes";
import { usePlanStore } from "@/features/plan/stores/usePlanStore";
import { useOwnPlanSide } from "@/features/plan/hooks/useOwnPlanSide";
import { normalizeProductName } from "@/shared/utils/normalizeProductName";
import {
  getProductCategory,
  getProductCategoryOrder,
  PRODUCT_CATEGORIES,
  type ProductCategoryId,
} from "../data/productCategories";
import { createShoppingListItems } from "../services/createShoppingList";
import { useShoppingListStore } from "../stores/useShoppingListStore";
import { useShoppingNavStore } from "../stores/useShoppingNavStore";
import type {
  ShoppingItemUnit,
  ShoppingListItem,
} from "../types/shoppingList";

const WEEK_DAYS = ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"];
const MONTHS = [
  "styczeń",
  "luty",
  "marzec",
  "kwiecień",
  "maj",
  "czerwiec",
  "lipiec",
  "sierpień",
  "wrzesień",
  "październik",
  "listopad",
  "grudzień",
];

const toDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatShortDate = (dateKey: string) => {
  const [, month, day] = dateKey.split("-");
  return `${day}.${month}`;
};

const createListName = (dates: string[]) => {
  const sortedDates = [...dates].sort();
  const firstDate = formatShortDate(sortedDates[0]);
  const lastDate = formatShortDate(sortedDates[sortedDates.length - 1]);
  return firstDate === lastDate ? firstDate : `${firstDate}–${lastDate}`;
};

const getCalendarDays = (visibleMonth: Date) => {
  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const leadingEmptyDays = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  return [
    ...Array.from({ length: leadingEmptyDays }, () => null),
    ...Array.from(
      { length: daysInMonth },
      (_, index) => new Date(year, month, index + 1),
    ),
  ];
};

export function ShoppingListScreen() {
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const selectedListId = useShoppingNavStore((state) => state.selectedListId);
  const setSelectedListId = useShoppingNavStore(
    (state) => state.setSelectedListId,
  );
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [listToDeleteId, setListToDeleteId] = useState<string | null>(null);
  const [itemFormMode, setItemFormMode] = useState<"add" | "edit" | null>(
    null,
  );
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editProduct, setEditProduct] = useState("");
  const [editWeight, setEditWeight] = useState("");
  const [editUnit, setEditUnit] = useState<ShoppingItemUnit>("g");
  const [editCategoryId, setEditCategoryId] =
    useState<ProductCategoryId>("other");
  const didLongPressList = useRef(false);
  const [visibleMonth, setVisibleMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const plan = usePlanStore((state) => state.plan);
  const lists = useShoppingListStore((state) => state.lists);
  const addList = useShoppingListStore((state) => state.addList);
  const updateList = useShoppingListStore((state) => state.updateList);
  const removeList = useShoppingListStore((state) => state.removeList);
  const toggleItem = useShoppingListStore((state) => state.toggleItem);
  const addItem = useShoppingListStore((state) => state.addItem);
  const updateItem = useShoppingListStore((state) => state.updateItem);
  const { recipes } = useRecipes();
  const { personFor, sides } = useOwnPlanSide();
  const personBySide = Object.fromEntries(
    sides.map((side) => [side, personFor(side)]),
  );
  const calendarDays = useMemo(
    () => getCalendarDays(visibleMonth),
    [visibleMonth],
  );
  const selectedList = lists.find((list) => list.id === selectedListId);
  const listToDelete = lists.find((list) => list.id === listToDeleteId);

  const handleToggleDate = (date: Date) => {
    const dateKey = toDateKey(date);
    setSelectedDates((currentDates) =>
      currentDates.includes(dateKey)
        ? currentDates.filter((currentDate) => currentDate !== dateKey)
        : [...currentDates, dateKey],
    );
  };

  const handleCreateList = () => {
    if (selectedDates.length === 0) {
      return;
    }

    const sortedDates = [...selectedDates].sort();
    const items = createShoppingListItems(
      plan,
      sortedDates,
      recipes,
      personBySide,
    );

    if (editingListId) {
      updateList(
        editingListId,
        createListName(sortedDates),
        sortedDates,
        items,
      );
      setSelectedDates([]);
      setIsCalendarVisible(false);
      setSelectedListId(editingListId);
      setEditingListId(null);
      return;
    }

    const listId = addList(createListName(sortedDates), sortedDates, items);
    setSelectedDates([]);
    setIsCalendarVisible(false);
    setSelectedListId(listId);
  };

  const handleCloseCalendar = () => {
    setSelectedDates([]);
    setIsCalendarVisible(false);
    if (editingListId) {
      setSelectedListId(editingListId);
      setEditingListId(null);
    }
  };

  const handleEditDates = () => {
    if (!selectedList) {
      return;
    }

    setSelectedDates(selectedList.dates);
    setEditingListId(selectedList.id);
    setSelectedListId(null);
    setIsCalendarVisible(true);
  };

  const changeMonth = (offset: number) => {
    setVisibleMonth(
      (currentMonth) =>
        new Date(
          currentMonth.getFullYear(),
          currentMonth.getMonth() + offset,
          1,
        ),
    );
  };

  const handleOpenList = (listId: string) => {
    if (didLongPressList.current) {
      didLongPressList.current = false;
      return;
    }

    setSelectedListId(listId);
  };

  const handleOpenDeleteList = (listId: string) => {
    didLongPressList.current = true;
    setListToDeleteId(listId);
  };

  const handleDeleteList = () => {
    if (!listToDeleteId) {
      return;
    }

    removeList(listToDeleteId);
    setListToDeleteId(null);
  };

  const handleOpenItemAdd = () => {
    setEditingItemId(null);
    setEditProduct("");
    setEditWeight("");
    setEditUnit("g");
    setEditCategoryId("other");
    setItemFormMode("add");
  };

  const handleOpenItemEdit = (item: ShoppingListItem) => {
    setEditProduct(item.product);
    setEditWeight(String(item.weight));
    setEditUnit(item.unit);
    setEditCategoryId(getProductCategory(item).id);
    setEditingItemId(item.id);
    setItemFormMode("edit");
  };

  const handleShowItemSources = (item: ShoppingListItem) => {
    const sourceMeals = item.isManual
      ? "Dodano ręcznie."
      : item.sourceMeals?.length
        ? [...new Set(item.sourceMeals)].join("\n")
        : "Brak informacji o posiłkach. Zaktualizuj listę, aby je zobaczyć.";

    Alert.alert(item.product, sourceMeals);
  };

  const handleSaveItem = () => {
    const weight = Number(editWeight.replace(",", "."));
    const product = editProduct.trim();

    if (
      !selectedList ||
      !product ||
      !Number.isFinite(weight) ||
      weight <= 0
    ) {
      return;
    }

    if (itemFormMode === "add") {
      addItem(selectedList.id, {
        id: `${normalizeProductName(product)}-${editUnit}-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        product,
        weight,
        unit: editUnit,
        isChecked: false,
        categoryId: editCategoryId,
        isManual: true,
      });
    } else if (editingItemId) {
      updateItem(selectedList.id, editingItemId, {
        product,
        weight,
        categoryId: editCategoryId,
      });
    } else {
      return;
    }

    setItemFormMode(null);
    setEditingItemId(null);
  };

  if (selectedList) {
    const checkedItems = selectedList.items.filter(
      (item) => item.isChecked,
    ).length;
    const sortedItems = [...selectedList.items].sort(
      (firstItem, secondItem) =>
        Number(firstItem.isChecked) - Number(secondItem.isChecked) ||
        getProductCategoryOrder(firstItem) -
          getProductCategoryOrder(secondItem),
    );
    return (
      <View className="flex-1 bg-emerald-50">
        <View className="px-4 pb-2 pt-6">
          <View className="flex-row items-center justify-between">
            <Text
              className="flex-1 text-xl font-bold text-emerald-900"
              numberOfLines={1}
            >
              Lista {selectedList.name}
            </Text>
            <Pressable
              onPress={handleEditDates}
              className="ml-3 rounded-lg bg-emerald-100 px-3 py-2"
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Edytuj wybrane dni listy zakupów"
            >
              <Text className="text-sm font-semibold text-emerald-800">
                📅 Edytuj dni
              </Text>
            </Pressable>
          </View>
          <View className="mt-2 h-2 overflow-hidden rounded-full bg-emerald-200">
            <View
              className="h-full rounded-full bg-emerald-600"
              style={{
                width: `${selectedList.items.length === 0 ? 0 : (checkedItems / selectedList.items.length) * 100}%`,
              }}
            />
          </View>
          <Text className="mt-1 text-sm text-slate-500">
            {checkedItems} z {selectedList.items.length} produktów kupionych
          </Text>
        </View>

        <ScrollView className="flex-1 px-4 py-4">
          <Pressable
            onPress={handleOpenItemAdd}
            className="mb-4 items-center rounded-2xl bg-emerald-600 px-4 py-4"
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Dodaj produkt do listy"
          >
            <Text className="text-base font-bold text-white">
              + Dodaj produkt
            </Text>
          </Pressable>
          {selectedList.items.length === 0 ? (
            <View className="rounded-2xl bg-white p-6">
              <Text className="text-center text-slate-500">
                W wybranych dniach nie zaplanowano żadnych posiłków.
              </Text>
            </View>
          ) : (
            <View className="overflow-hidden rounded-2xl bg-white">
              {sortedItems.map((item) => {
                const category = getProductCategory(item);
                return (
                  <View
                    key={item.id}
                    className="flex-row items-center border-b border-emerald-100"
                  >
                    <Pressable
                      onPress={() => toggleItem(selectedList.id, item.id)}
                      onLongPress={() => handleShowItemSources(item)}
                      delayLongPress={400}
                      className="flex-1 flex-row items-center gap-3 px-4 py-4"
                      accessible={true}
                      accessibilityRole="checkbox"
                      accessibilityLabel={`${item.product}, ${item.weight} ${item.unit}`}
                      accessibilityState={{ checked: item.isChecked }}
                    >
                      <View
                        className={`h-6 w-6 items-center justify-center rounded-md border-2 ${
                          item.isChecked
                            ? "border-emerald-600 bg-emerald-600"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {item.isChecked && (
                          <Text className="font-bold text-white">✓</Text>
                        )}
                      </View>
                      <Text accessibilityLabel={category.label}>
                        {category.icon}
                      </Text>
                      <Text
                        className={`flex-1 text-base ${
                          item.isChecked
                            ? "text-slate-400 line-through"
                            : "text-slate-800"
                        }`}
                      >
                        {item.product}
                      </Text>
                      <Text className="font-semibold text-emerald-900">
                        {item.weight} {item.unit}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleOpenItemEdit(item)}
                      className="px-3 py-4"
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Edytuj ${item.product}`}
                    >
                      <Ionicons
                        name="create-outline"
                        size={16}
                        color="#94a3b8"
                      />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>

        <Modal
          visible={itemFormMode !== null}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setItemFormMode(null)}
        >
          <KeyboardAvoidingView
            behavior="padding"
            className="flex-1 bg-black/40"
          >
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
              className="px-6"
            >
              <View className="w-full rounded-2xl bg-white p-5">
                <Text className="text-lg font-bold text-emerald-900">
                  {itemFormMode === "add" ? "Dodaj produkt" : "Edytuj produkt"}
                </Text>
                <Text className="mt-4 text-sm font-semibold text-slate-600">
                  Nazwa
                </Text>
                <TextInput
                  value={editProduct}
                  onChangeText={setEditProduct}
                  className="mt-1 rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-800"
                  accessibilityLabel="Nazwa produktu"
                />
                <Text className="mt-4 text-sm font-semibold text-slate-600">
                  Ilość ({editUnit})
                </Text>
                <TextInput
                  value={editWeight}
                  onChangeText={setEditWeight}
                  keyboardType="decimal-pad"
                  className="mt-1 rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-800"
                  accessibilityLabel="Ilość produktu"
                />
                {itemFormMode === "add" && (
                  <>
                    <Text className="mt-4 text-sm font-semibold text-slate-600">
                      Jednostka
                    </Text>
                    <View className="mt-2 flex-row gap-2">
                      {(["g", "ml", "szt"] as const).map((unit) => {
                        const isSelected = unit === editUnit;
                        return (
                          <Pressable
                            key={unit}
                            onPress={() => setEditUnit(unit)}
                            className={`rounded-full border px-4 py-2 ${
                              isSelected
                                ? "border-emerald-600 bg-emerald-50"
                                : "border-slate-300 bg-white"
                            }`}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel={`Jednostka ${unit}`}
                            accessibilityState={{ selected: isSelected }}
                          >
                            <Text
                              className={`text-sm ${isSelected ? "font-semibold text-emerald-900" : "text-slate-700"}`}
                            >
                              {unit}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </>
                )}
                <Text className="mt-4 text-sm font-semibold text-slate-600">
                  Kategoria
                </Text>
                <View className="mt-2 flex-row flex-wrap gap-2">
                  {PRODUCT_CATEGORIES.map((category) => {
                    const isSelected = category.id === editCategoryId;
                    return (
                      <Pressable
                        key={category.id}
                        onPress={() => setEditCategoryId(category.id)}
                        className={`flex-row items-center gap-1 rounded-full border px-3 py-2 ${
                          isSelected
                            ? "border-emerald-600 bg-emerald-50"
                            : "border-slate-300 bg-white"
                        }`}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`Kategoria ${category.label}`}
                        accessibilityState={{ selected: isSelected }}
                      >
                        <Text>{category.icon}</Text>
                        <Text
                          className={`text-sm ${isSelected ? "font-semibold text-emerald-900" : "text-slate-700"}`}
                        >
                          {category.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View className="mt-5 flex-row justify-end gap-3">
                  <Pressable
                    onPress={() => setItemFormMode(null)}
                    className="rounded-xl px-4 py-3"
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Anuluj edycję produktu"
                  >
                    <Text className="font-semibold text-slate-500">Anuluj</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleSaveItem}
                    className="rounded-xl bg-emerald-600 px-4 py-3"
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Zapisz produkt"
                  >
                    <Text className="font-bold text-white">Zapisz</Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-emerald-50">
      <ScrollView className="flex-1 px-4 py-4">
        <Pressable
          onPress={() => {
            const today = new Date();
            setSelectedDates([]);
            setVisibleMonth(new Date(today.getFullYear(), today.getMonth(), 1));
            setIsCalendarVisible(true);
          }}
          className="mb-4 items-center rounded-2xl bg-emerald-600 px-4 py-4"
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Stwórz nową listę zakupów"
        >
          <Text className="text-base font-bold text-white">
            + Stwórz nową listę
          </Text>
        </Pressable>

        {lists.length === 0 ? (
          <View className="rounded-2xl bg-white p-8">
            <Text className="text-center text-4xl">🛒</Text>
            <Text className="mt-3 text-center text-base text-slate-500">
              Nie masz jeszcze żadnej listy zakupów.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {lists.map((list) => {
              const checkedItems = list.items.filter(
                (item) => item.isChecked,
              ).length;

              return (
                <Pressable
                  key={list.id}
                  onPressIn={() => {
                    didLongPressList.current = false;
                  }}
                  onPress={() => handleOpenList(list.id)}
                  onLongPress={() => handleOpenDeleteList(list.id)}
                  delayLongPress={500}
                  className="rounded-2xl border border-emerald-100 bg-white p-4"
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Otwórz listę zakupów ${list.name}`}
                  accessibilityHint="Przytrzymaj, aby usunąć listę"
                >
                  <View className="flex-row items-center justify-between">
                    <View>
                      <Text className="text-lg font-bold text-emerald-900">
                        Lista {list.name}
                      </Text>
                      <Text className="mt-1 text-sm text-slate-500">
                        {list.items.length} produktów
                      </Text>
                    </View>
                    <Text className="font-semibold text-emerald-700">
                      {checkedItems}/{list.items.length} ›
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={isCalendarVisible}
        transparent={true}
        animationType="slide"
        presentationStyle="overFullScreen"
        onRequestClose={handleCloseCalendar}
      >
        <View className="flex-1 justify-end bg-black/40">
          <Pressable
            className="flex-1"
            onPress={handleCloseCalendar}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Zamknij kalendarz"
          />
          <View className="rounded-t-3xl bg-white px-4 pb-8 pt-5">
            <Text className="text-xl font-bold text-emerald-900">
              Wybierz dni
            </Text>
            <Text className="mt-1 text-sm text-slate-500">
              Zaznacz dni, z których mamy przeliczyć składniki.
            </Text>

            <View className="mt-5 flex-row items-center justify-between">
              <Pressable
                onPress={() => changeMonth(-1)}
                className="h-10 w-10 items-center justify-center rounded-full bg-emerald-50"
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Poprzedni miesiąc"
              >
                <Text className="text-xl text-emerald-800">‹</Text>
              </Pressable>
              <Text className="text-base font-bold text-emerald-900">
                {MONTHS[visibleMonth.getMonth()]} {visibleMonth.getFullYear()}
              </Text>
              <Pressable
                onPress={() => changeMonth(1)}
                className="h-10 w-10 items-center justify-center rounded-full bg-emerald-50"
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Następny miesiąc"
              >
                <Text className="text-xl text-emerald-800">›</Text>
              </Pressable>
            </View>

            <View className="mt-3 flex-row">
              {WEEK_DAYS.map((day) => (
                <Text
                  key={day}
                  className="w-[14.285%] text-center text-xs font-semibold text-slate-500"
                >
                  {day}
                </Text>
              ))}
            </View>

            <View className="mt-2 flex-row flex-wrap">
              {calendarDays.map((date, index) => {
                if (!date) {
                  return (
                    <View key={`empty-${index}`} className="w-[14.285%] py-1" />
                  );
                }

                const dateKey = toDateKey(date);
                const isSelected = selectedDates.includes(dateKey);
                const isToday = dateKey === toDateKey(new Date());

                return (
                  <View key={dateKey} className="w-[14.285%] items-center py-1">
                    <Pressable
                      onPress={() => handleToggleDate(date)}
                      className={`h-10 w-10 items-center justify-center rounded-full ${
                        isSelected
                          ? "bg-emerald-600"
                          : isToday
                            ? "bg-emerald-100"
                            : "bg-transparent"
                      }`}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Wybierz dzień ${date.getDate()} ${
                        MONTHS[date.getMonth()]
                      }`}
                      accessibilityState={{ selected: isSelected }}
                    >
                      <Text
                        className={`text-sm ${
                          isSelected
                            ? "font-bold text-white"
                            : isToday
                              ? "font-bold text-emerald-700"
                              : "text-slate-700"
                        }`}
                      >
                        {date.getDate()}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>

            <Pressable
              onPress={handleCreateList}
              disabled={selectedDates.length === 0}
              className={`mt-5 items-center rounded-xl py-4 ${
                selectedDates.length > 0 ? "bg-emerald-600" : "bg-slate-200"
              }`}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Utwórz listę z wybranych dni"
              accessibilityState={{ disabled: selectedDates.length === 0 }}
            >
              <Text
                className={`font-bold ${
                  selectedDates.length > 0 ? "text-white" : "text-slate-400"
                }`}
              >
                {editingListId
                  ? "Zapisz zmiany"
                  : `Utwórz listę (${selectedDates.length})`}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(listToDelete)}
        transparent={true}
        animationType="fade"
        presentationStyle="overFullScreen"
        onRequestClose={() => setListToDeleteId(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/40 px-6">
          <View className="w-full rounded-3xl bg-white p-6">
            <Text className="text-xl font-bold text-slate-900">
              Usunąć listę?
            </Text>
            <Text className="mt-2 text-base text-slate-600">
              Lista {listToDelete?.name} zostanie trwale usunięta.
            </Text>
            <View className="mt-6 flex-row gap-3">
              <Pressable
                onPress={() => setListToDeleteId(null)}
                className="flex-1 items-center rounded-xl bg-slate-100 py-3"
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Anuluj usuwanie listy"
              >
                <Text className="font-semibold text-slate-700">Anuluj</Text>
              </Pressable>
              <Pressable
                onPress={handleDeleteList}
                className="flex-1 items-center rounded-xl bg-red-600 py-3"
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Usuń listę zakupów"
              >
                <Text className="font-semibold text-white">Usuń listę</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
