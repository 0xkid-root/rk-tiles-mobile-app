import { useCallback, useState } from "react"
import { ActivityIndicator, Alert, Image, ImageBackground, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { useRouter } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ArrowRight, Bell, Layers3, RefreshCw, ShoppingBag } from "lucide-react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { CatalogueSearch } from "@/components/catalogue/catalogue-search"
import { CategoryCard } from "@/components/catalogue/category-card"
import { ProductCard } from "@/components/catalogue/product-card"
import { CategorySkeleton, ProductSkeleton } from "@/components/catalogue/product-skeleton"
import { colors, radii } from "@/constants/theme"
import { useCatalogue } from "@/features/catalogue/catalogue-context"
import { useCategories, useProducts } from "@/features/catalogue/use-catalogue-data"
import bannerImage from "@/public/tiles/catalogue-banner.jpg"

export function HomeScreen() {
  const router = useRouter()
  const { cartCount, profile } = useCatalogue()
  const [search, setSearch] = useState("")
  const categoriesState = useCategories()
  const productsState = useProducts()
  const categories = categoriesState.data
  const products = productsState.data
  const insets = useSafeAreaInsets()
  const tabBarHeight = 62 + Math.max(insets.bottom, 8)
  const refreshing = (categoriesState.isRefreshing || productsState.isRefreshing) && (categories.length > 0 || products.length > 0)
  const canRefresh = categories.length > 0 || products.length > 0 || (!categoriesState.isLoading && !productsState.isLoading)

  const onRefresh = useCallback(() => {
    if (categoriesState.isRefreshing || productsState.isRefreshing) return
    void Promise.all([categoriesState.refresh({ force: true }), productsState.refresh({ force: true })])
  }, [categoriesState, productsState])

  function submitSearch() { const value = search.trim(); router.push({ pathname: "/products", params: value ? { search: value } : {} }) }

  return <SafeAreaView edges={["top"]} style={styles.screen}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + 20 }]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}>
    <View style={styles.header}><View style={styles.brandRow}><Image source={require("../../assets/rk-tiles-app-icon.png")} style={styles.logo} resizeMode="contain" /><View style={styles.headerCopy}><Text style={styles.eyebrow}>RK TILES</Text><Text style={styles.greeting}>Hello, {profile.ownerName.split(" ")[0] || "Dealer"}</Text></View></View><View style={styles.actions}><Pressable accessibilityRole="button" accessibilityLabel="Refresh catalogue" disabled={!canRefresh || refreshing} onPress={onRefresh} style={({ pressed }) => [styles.iconButton, (!canRefresh || refreshing) && styles.iconDisabled, pressed && canRefresh && !refreshing && styles.pressed]}>{refreshing ? <ActivityIndicator size="small" color={colors.primary} /> : <RefreshCw size={19} color={colors.primary} />}</Pressable><Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => Alert.alert("Notifications", "Notifications are not available yet.")} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}><Bell size={20} color={colors.primary} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Cart" onPress={() => router.push("/cart")} style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}><ShoppingBag size={20} color={colors.primary} />{cartCount > 0 ? <View style={styles.badge}><Text style={styles.badgeText}>{cartCount > 9 ? "9+" : cartCount}</Text></View> : null}</Pressable></View></View>
    <CatalogueSearch value={search} onChangeText={setSearch} placeholder="Search tiles, collections or sizes" onSubmitEditing={submitSearch} />
    <Pressable accessibilityRole="button" accessibilityLabel="Browse featured collection" onPress={() => router.push("/products")} style={styles.heroWrap}><ImageBackground source={bannerImage} style={styles.hero} imageStyle={styles.heroImage}><View style={styles.heroOverlay} /><View style={styles.heroContent}><View style={styles.heroPill}><Text style={styles.heroPillText}>FEATURED COLLECTION</Text></View><Text style={styles.heroTitle}>The Art of{"\n"}Fine Surfaces</Text><Text style={styles.heroSubtitle}>Premium tiles crafted for lasting beauty.</Text><View style={styles.heroButton}><Text style={styles.heroButtonText}>Explore collection</Text><ArrowRight size={15} color={colors.primary} /></View></View></ImageBackground></Pressable>
    <Section title="Shop by Category" action="View all" onPress={() => router.push("/categories")} />
    {categoriesState.isLoading && categories.length === 0 ? <View style={styles.categoryGrid}><CategorySkeleton /><CategorySkeleton /></View> : categoriesState.error && categories.length === 0 ? <InlineError message={categoriesState.error} onRetry={() => { void categoriesState.refresh({ force: true }) }} /> : <View style={styles.categoryGrid}>{categories.slice(0, 4).map((category) => <View key={category.id} style={styles.categoryCell}><CategoryCard name={category.name} image={category.image} count={category.productCount ?? products.filter((product) => product.categoryIds.includes(category.backendId ?? category.id)).length} onPress={() => router.push({ pathname: "/products", params: { category: category.backendId ?? category.id } })} /></View>)}</View>}
    <Section title="New Arrivals" action="See all" onPress={() => router.push("/products")} />
    {productsState.isLoading && products.length === 0 ? <View style={styles.horizontalList}><ProductSkeleton /><ProductSkeleton /></View> : productsState.error && products.length === 0 ? <InlineError message={productsState.error} onRetry={() => { void productsState.refresh({ force: true }) }} /> : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>{products.slice(0, 6).map((product) => <View key={product.id} style={styles.productCell}><ProductCard product={product} onPress={() => router.push(`/product/${product.slug}`)} /></View>)}</ScrollView>}
    <Section title="Our Promise" />
    <View style={styles.promiseCard}><Layers3 size={20} color={colors.secondary} /><View style={styles.promiseCopy}><Text style={styles.promiseTitle}>Curated for every space</Text><Text style={styles.promiseText}>From living rooms to outdoors, find surfaces that match your vision.</Text></View></View>
    {(categoriesState.error && categories.length > 0) || (productsState.error && products.length > 0) ? <InlineError message="Some catalogue data could not be refreshed. Showing last available content." onRetry={onRefresh} /> : null}
  </ScrollView></SafeAreaView>
}

function Section({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) { return <View style={styles.section}><Text style={styles.sectionTitle}>{title}</Text>{action && onPress ? <Pressable accessibilityRole="button" accessibilityLabel={action} onPress={onPress}><Text style={styles.sectionAction}>{action}</Text></Pressable> : null}</View> }

function InlineError({ message, onRetry }: { message: string; onRetry: () => void }) { return <Pressable accessibilityRole="button" onPress={onRetry} style={styles.inlineError}><Text style={styles.inlineErrorText}>{message}</Text><Text style={styles.inlineErrorAction}>Tap to retry</Text></Pressable> }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 18, gap: 12 }, brandRow: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }, logo: { width: 42, height: 42 }, headerCopy: { flex: 1 }, eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: "800", letterSpacing: 1.8 }, greeting: { color: colors.primary, fontSize: 22, fontWeight: "800", marginTop: 2 }, actions: { flexDirection: "row", gap: 10 }, iconButton: { width: 42, height: 42, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }, iconDisabled: { opacity: 0.55 }, pressed: { opacity: 0.85 }, badge: { position: "absolute", top: -4, right: -4, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: radii.pill, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }, badgeText: { color: colors.card, fontSize: 9, fontWeight: "800" },
  heroWrap: { marginTop: 18, borderRadius: radii.lg, overflow: "hidden" }, hero: { minHeight: 250, justifyContent: "flex-end" }, heroImage: { borderRadius: radii.lg }, heroOverlay: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(26,46,68,0.34)" }, heroContent: { padding: 22, maxWidth: 300 }, heroPill: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 6, borderRadius: radii.pill, backgroundColor: "rgba(246,243,238,0.22)", borderWidth: 1, borderColor: "rgba(246,243,238,0.25)", marginBottom: 12 }, heroPillText: { color: colors.background, fontSize: 9, fontWeight: "800", letterSpacing: 1.4 }, heroTitle: { color: "#FFFFFF", fontSize: 34, lineHeight: 38, fontWeight: "800", letterSpacing: -0.8 }, heroSubtitle: { color: "rgba(255,255,255,0.88)", fontSize: 13, lineHeight: 19, marginTop: 10 }, heroButton: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 8, marginTop: 18, paddingHorizontal: 16, paddingVertical: 12, borderRadius: radii.md, backgroundColor: colors.background }, heroButtonText: { color: colors.primary, fontSize: 13, fontWeight: "800" },
  section: { marginTop: 26, marginBottom: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }, sectionTitle: { color: colors.primary, fontSize: 20, fontWeight: "800", letterSpacing: -0.3 }, sectionAction: { color: colors.secondary, fontSize: 13, fontWeight: "700" },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 14 }, categoryCell: { width: "47.5%" },
  horizontalList: { gap: 14, paddingRight: 4 }, productCell: { width: 220 },
  promiseCard: { flexDirection: "row", gap: 12, padding: 18, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "flex-start" }, promiseCopy: { flex: 1 }, promiseTitle: { color: colors.primary, fontSize: 15, fontWeight: "800" }, promiseText: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 4 },
  inlineError: { marginTop: 10, padding: 14, borderRadius: radii.md, backgroundColor: "#FFF8F0", borderWidth: 1, borderColor: "#F2E2B8" }, inlineErrorText: { color: colors.text, fontSize: 13, lineHeight: 19 }, inlineErrorAction: { color: colors.secondary, fontSize: 12, fontWeight: "800", marginTop: 6 },
})
