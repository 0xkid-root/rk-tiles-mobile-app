import { useMemo, useState } from "react"
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native"
import { useRouter } from "expo-router"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { CatalogueSearch } from "@/components/catalogue/catalogue-search"
import { CategoryCard } from "@/components/catalogue/category-card"
import { CategorySkeleton } from "@/components/catalogue/skeletons"
import { EmptyState, ErrorState } from "@/components/ui/feedback"
import { colors } from "@/constants/theme"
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

  return <SafeAreaView edges={["top"]} style={styles.screen}>
    {showSkeleton ? <View style={[styles.content, { paddingBottom: tabBarHeight + 16 }]}><Text style={styles.title}>Categories</Text><Text style={styles.subtitle}>Loading categories.</Text><View style={styles.searchWrap}><CatalogueSearch value={search} onChangeText={setSearch} placeholder="Search categories..." /></View><View style={styles.grid}>{[0, 1, 2, 3, 4, 5, 6].map((item) => <View key={item} style={styles.gridItem}><CategorySkeleton /></View>)}</View></View>
      : categoriesState.error && categoriesState.data.length === 0 ? <ErrorState title="Categories unavailable" message={categoriesState.error} />
      : <FlatList data={filtered} keyExtractor={(item) => item.id} numColumns={2} showsVerticalScrollIndicator={false} columnWrapperStyle={styles.row} contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + 16 }]} ListHeaderComponent={<View><Text style={styles.title}>Categories</Text><Text style={styles.subtitle}>{`${filtered.length} collections, made for everyday living`}</Text><View style={styles.searchWrap}><CatalogueSearch value={search} onChangeText={setSearch} placeholder="Search categories..." /></View>{productsState.error ? <Pressable accessibilityRole="button" onPress={productsState.retry}><Text style={styles.inlineError}>Product counts may be unavailable. Tap to retry.</Text></Pressable> : null}</View>} renderItem={({ item }) => <View style={styles.gridItem}><CategoryCard name={item.name} count={item.productCount ?? productsState.data.filter((product) => product.categoryIds.includes(item.backendId ?? item.id)).length} image={item.image} onPress={() => item.backendId ? router.push({ pathname: "/products", params: { category: item.backendId } }) : Alert.alert("Category unavailable", "This category is missing its catalogue ID.")} /></View>} ListEmptyComponent={<EmptyState title="No categories found" message="Try another name to find the look you need." />} ListFooterComponent={categoriesState.error ? <Pressable accessibilityRole="button" onPress={categoriesState.retry}><Text style={styles.inlineError}>Could not refresh categories. Tap to retry.</Text></Pressable> : <View />} />}
  </SafeAreaView>
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 30 },
  title: { color: colors.primary, fontSize: 28, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 4, marginBottom: 15 },
  searchWrap: { marginBottom: 18 },
  row: { gap: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  gridItem: { flex: 1, minWidth: 0, marginBottom: 12 },
  inlineError: { color: colors.secondary, fontSize: 12, fontWeight: "600", marginBottom: 12 },
})
