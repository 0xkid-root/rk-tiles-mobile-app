import { useEffect, useMemo, useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useLocalSearchParams, useRouter } from "expo-router"
import { ArrowLeft, ArrowUpDown, SlidersHorizontal } from "lucide-react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { CatalogueSearch } from "@/components/catalogue/catalogue-search"
import { FilterSheet, defaultFilters, type ProductFilters } from "@/components/catalogue/filter-sheet"
import { ProductCard } from "@/components/catalogue/product-card"
import { ProductSkeleton } from "@/components/catalogue/skeletons"
import { EmptyState, ErrorState } from "@/components/ui/feedback"
import { colors, radii } from "@/constants/theme"
import { useCategories, useProducts } from "@/features/catalogue/use-catalogue-data"

export function ProductsScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ category?: string; search?: string }>()
  const initialCategory = typeof params.category === "string" ? params.category : ""
  const [search, setSearch] = useState(params.search ?? "")
  const [filters, setFilters] = useState<ProductFilters>({ ...defaultFilters, category: initialCategory })
  const [draft, setDraft] = useState(filters)
  const [showFilters, setShowFilters] = useState(false)
  const categoriesState = useCategories()
  const productsState = useProducts(filters.category || undefined)
  const categories = categoriesState.data
  const products = productsState.data
  const insets = useSafeAreaInsets()
  const tabBarHeight = 62 + Math.max(insets.bottom, 8)
  useEffect(() => { setFilters((current) => (current.category === initialCategory ? current : { ...current, category: initialCategory })) }, [initialCategory])
  useEffect(() => { setSearch(typeof params.search === "string" ? params.search : "") }, [params.search])

  const results = useMemo(() => {
    const normalized = search.trim().toLowerCase()
    let list = products.filter((product) => !normalized || [product.name, product.sku, product.size, product.finish, product.tag].filter(Boolean).some((value) => String(value).toLowerCase().includes(normalized)))
    if (filters.finish) list = list.filter((product) => product.finish === filters.finish)
    if (filters.size) list = list.filter((product) => product.size === filters.size)
    if (filters.sort === "Price: low to high") list = [...list].sort((a, b) => a.price - b.price)
    if (filters.sort === "Price: high to low") list = [...list].sort((a, b) => b.price - a.price)
    if (filters.sort === "Newest") list = [...list].sort((a, b) => new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime())
    return list
  }, [filters, products, search])

  const active = [filters.category && "Category", filters.finish && filters.finish, filters.size && filters.size, filters.sort && filters.sort !== "Featured" && "Sorted"].filter(Boolean) as string[]
  const title = filters.category ? categories.find((category) => category.id === filters.category || category.backendId === filters.category)?.name ?? "Collection" : search ? "Search results" : "All Products"
  const showSkeleton = productsState.isLoading && products.length === 0

  return <SafeAreaView edges={["top"]} style={styles.screen}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scroll, { paddingBottom: tabBarHeight + 16 }]}>
    <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><ArrowLeft size={19} color={colors.primary} /></Pressable><View style={styles.headerCopy}><Text style={styles.title}>{title}</Text><Text style={styles.count}>{showSkeleton ? "Loading products." : `${results.length} ${results.length === 1 ? "product" : "products"}`}</Text></View></View>
    <CatalogueSearch value={search} onChangeText={setSearch} placeholder="Search products..." />
    <View style={styles.toolbar}><Pressable accessibilityRole="button" accessibilityLabel="Open filters and sort" onPress={() => { setDraft(filters); setShowFilters(true) }} style={styles.toolButton}><SlidersHorizontal size={16} color={colors.primary} /><Text style={styles.toolLabel}>Filters</Text>{active.length > 0 && <View style={styles.toolBadge}><Text style={styles.toolBadgeText}>{active.length}</Text></View>}</Pressable><Pressable accessibilityRole="button" accessibilityLabel="Sort products" onPress={() => { setDraft(filters); setShowFilters(true) }} style={styles.toolButton}><ArrowUpDown size={16} color={colors.primary} /><Text style={styles.toolLabel}>{!filters.sort || filters.sort === "Featured" ? "Sort" : filters.sort === "Price: low to high" ? "Price: low" : filters.sort === "Price: high to low" ? "Price: high" : filters.sort === "Newest" ? "Newest" : filters.sort}</Text></Pressable></View>
    {active.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{active.map((item) => <View key={item} style={styles.chip}><Text style={styles.chipText}>{item}</Text></View>)}<Pressable accessibilityRole="button" accessibilityLabel="Clear filters" onPress={() => { setFilters(defaultFilters) }}><Text style={styles.clear}>Clear all</Text></Pressable></ScrollView>}
    {showSkeleton ? <View style={styles.grid}>{[0, 1, 2, 3, 4, 5].map((item) => <View key={item} style={styles.gridItem}><ProductSkeleton /></View>)}</View>
      : productsState.error && products.length === 0 ? <ErrorState title="Products unavailable" message={productsState.error} />
      : results.length === 0 ? <EmptyState title="No tiles found" message="Try a different search or clear a filter to see more of the collection." />
      : <View style={styles.grid}>{results.map((product) => <View key={product.id} style={styles.gridItem}><ProductCard product={product} onPress={() => router.push({ pathname: "/product/[id]", params: { id: product.slug ?? product.id } })} /></View>)}</View>}
    {productsState.error && products.length > 0 ? <Pressable accessibilityRole="button" onPress={productsState.retry} style={styles.inlineRetry}><Text style={styles.inlineRetryText}>Could not refresh products. Tap to retry.</Text></Pressable> : null}
  </ScrollView>
  <FilterSheet visible={showFilters} value={draft} categories={categories} products={products} onChange={setDraft} onClose={() => setShowFilters(false)} onApply={() => { setFilters(draft); setShowFilters(false) }} onClear={() => { setDraft(defaultFilters) }} />
  </SafeAreaView>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 30 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 15 }, back: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }, headerCopy: { flex: 1 }, title: { color: colors.primary, fontSize: 24, fontWeight: "800", letterSpacing: -0.3 }, count: { color: colors.muted, fontSize: 12, marginTop: 2 },
  toolbar: { flexDirection: "row", gap: 10, marginTop: 13 }, toolButton: { flex: 1, minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderRadius: radii.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }, toolLabel: { color: colors.primary, fontSize: 12, fontWeight: "700" }, toolBadge: { minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: radii.pill, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }, toolBadgeText: { color: colors.primary, fontSize: 9, fontWeight: "800" },
  chips: { gap: 8, alignItems: "center", paddingVertical: 13 }, chip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }, chipText: { color: colors.secondary, fontSize: 11, fontWeight: "700" }, clear: { color: colors.muted, fontSize: 11, fontWeight: "700", paddingHorizontal: 4, paddingVertical: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, paddingTop: 4 }, gridItem: { width: "48%", minWidth: 0, flexGrow: 1, flexBasis: "46%" },
  inlineRetry: { marginTop: 14, paddingVertical: 10 }, inlineRetryText: { color: colors.secondary, fontSize: 12, fontWeight: "700", textAlign: "center" },
})
