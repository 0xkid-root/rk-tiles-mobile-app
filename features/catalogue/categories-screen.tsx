import { useCallback, useMemo, useState } from "react"
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native"
import { useRouter } from "expo-router"
import { RefreshCw } from "lucide-react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { CatalogueSearch } from "@/components/catalogue/catalogue-search"
import { CategoryCard } from "@/components/catalogue/category-card"
import { CategorySkeleton } from "@/components/catalogue/skeletons"
import { EmptyState, ErrorState } from "@/components/ui/feedback"
import { colors, radii } from "@/constants/theme"
import { useCategories, useProducts } from "@/features/catalogue/use-catalogue-data"

export function CategoriesScreen() {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const categoriesState = useCategories()
  const productsState = useProducts()
  const insets = useSafeAreaInsets()
  const tabBarHeight = 62 + Math.max(insets.bottom, 8)
  const filtered = useMemo(() => categoriesState.data.filter((category) => category.name.toLowerCase().includes(search.toLowerCase())), [categoriesState.data, search])
  const showSkeleton = categoriesState.isLoading && categoriesState.data.length === 0
  const refreshing = categoriesState.isRefreshing || (productsState.isRefreshing && categoriesState.data.length > 0)

  const onRefresh = useCallback(() => {
    if (categoriesState.isRefreshing || productsState.isRefreshing) return
    void Promise.all([categoriesState.refresh({ force: true }), productsState.refresh({ force: true })])
  }, [categoriesState, productsState])

  return <SafeAreaView edges={["top"]} style={styles.screen}>
    <View style={styles.header}>
      <View style={styles.headerCopy}>
        <Text style={styles.eyebrow}>COLLECTIONS</Text>
        <Text style={styles.title}>Categories</Text>
        <Text style={styles.subtitle}>Explore our curated tile collections.</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Refresh categories" disabled={refreshing} onPress={onRefresh} style={({ pressed }) => [styles.refreshButton, refreshing && styles.refreshButtonDisabled, pressed && !refreshing && styles.pressed]}>
        <RefreshCw size={16} color={colors.primary} />
      </Pressable>
    </View>
    <View style={styles.searchWrap}><CatalogueSearch value={search} onChangeText={setSearch} placeholder="Search categories" /></View>
    {showSkeleton ? <View style={styles.list}><CategorySkeleton /><CategorySkeleton /><CategorySkeleton /></View>
      : categoriesState.error && categoriesState.data.length === 0 ? <ErrorState title="Categories unavailable" message={categoriesState.error} />
      : <FlatList data={filtered} keyExtractor={(item) => item.id} showsVerticalScrollIndicator={false} contentContainerStyle={[styles.list, { paddingBottom: tabBarHeight + 12 }]} renderItem={({ item }) => <CategoryCard name={item.name} image={item.image} count={item.productCount ?? productsState.data.filter((product) => product.categoryIds.includes(item.backendId ?? item.id)).length} onPress={() => router.push({ pathname: "/products", params: { category: item.backendId ?? item.id } })} />} ListEmptyComponent={<EmptyState title="No categories found" message="Try a different search." />} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />} />}
    {categoriesState.error && categoriesState.data.length > 0 ? <Pressable accessibilityRole="button" onPress={() => { if (!refreshing) { void categoriesState.refresh({ force: true }) } }} style={styles.retryBar}><Text style={styles.retryText}>Could not refresh. Tap to try again.</Text></Pressable> : null}
  </SafeAreaView>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14 },
  headerCopy: { flex: 1 },
  eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: "800", letterSpacing: 1.6 },
  title: { color: colors.primary, fontSize: 28, fontWeight: "800", marginTop: 6 },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 4 },
  refreshButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  refreshButtonDisabled: { opacity: 0.55 },
  pressed: { opacity: 0.85 },
  searchWrap: { paddingHorizontal: 20, paddingBottom: 14 },
  list: { paddingHorizontal: 20, paddingBottom: 24, gap: 14 },
  retryBar: { marginHorizontal: 20, marginBottom: 12, padding: 12, borderRadius: radii.md, backgroundColor: "#FFF8F0", borderWidth: 1, borderColor: "#F2E2B8" },
  retryText: { color: "#8A6200", fontSize: 12, fontWeight: "700", textAlign: "center" },
})
