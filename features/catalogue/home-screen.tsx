import { useState } from "react"
import { Alert, Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { useRouter } from "expo-router"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { ArrowRight, Bell, Layers3, ShoppingBag } from "lucide-react-native"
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
  const openProduct = (id: string) => router.push({ pathname: "/product/[id]", params: { id } })
  const goToProducts = (query?: string) => router.push({ pathname: "/products", params: query ? { search: query } : {} })
  const dealerName = profile.ownerName?.trim() || "Dealer"
  const visibleCategories = categories.slice(0, 8)
  const newProducts = products.filter((product) => product.isNew).slice(0, 6)

  return <SafeAreaView edges={["top"]} style={styles.screen}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.scroll, { paddingBottom: tabBarHeight + 16 }]}>
    <View style={styles.content}>
      <View style={styles.topbar}><View style={styles.brand}><View style={styles.logo}><Layers3 size={19} color={colors.accent} strokeWidth={2.2} /></View><View><Text style={styles.brandName}>RK TILES</Text><Text style={styles.brandCaption}>DEALER COLLECTION</Text></View></View><View style={styles.actions}><Pressable accessibilityRole="button" accessibilityLabel={`Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}`} onPress={() => router.push("/cart")} style={styles.iconButton}><ShoppingBag size={19} color={colors.primary} />{cartCount > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{cartCount}</Text></View>}</Pressable><Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={() => Alert.alert("You'\''re all caught up", "New collections and dealer updates will appear here.")} style={styles.iconButton}><Bell size={19} color={colors.primary} /></Pressable></View></View>
      <View style={styles.greeting}><Text style={styles.eyebrow}>YOUR DEALER COLLECTION</Text><Text style={styles.title}>Hello, {dealerName}.</Text><Text style={styles.subtitle}>Find the right surface for every space.</Text></View>
      <CatalogueSearch value={search} onChangeText={setSearch} onSubmitEditing={() => goToProducts(search)} />
      <Pressable accessibilityRole="button" accessibilityLabel="Explore the new season collection" onPress={() => goToProducts()} style={styles.bannerWrap}>
        <ImageBackground source={bannerImage} resizeMode="cover" style={styles.banner} imageStyle={styles.bannerImage}><View style={styles.bannerShade} /><View style={styles.bannerCopy}><Text style={styles.bannerEyebrow}>A NEW SEASON OF SURFACES</Text><Text style={styles.bannerTitle}>Designed to{ "\n" }feel like home.</Text><View style={styles.bannerLink}><Text style={styles.bannerLinkText}>Explore collection</Text><ArrowRight size={15} color={colors.primary} /></View></View><View style={styles.bannerMark}><Layers3 size={21} color={colors.accent} /></View></ImageBackground>
      </Pressable>
      <SectionHeading title="Explore categories" link="View all" onPress={() => router.push("/categories")} />

      {categoriesState.isLoading && visibleCategories.length === 0 ? <View style={styles.categoryGrid}>{[0, 1, 2, 3].map((item) => <View key={item} style={styles.categoryGridItem}><CategorySkeleton /></View>)}</View>
        : categoriesState.error && visibleCategories.length === 0 ? <View style={styles.stateCard}><Text style={styles.stateTitle}>Categories unavailable</Text><Text style={styles.stateText}>{categoriesState.error}</Text><Pressable accessibilityRole="button" onPress={categoriesState.retry} style={styles.retryButton}><Text style={styles.retryButtonText}>Try again</Text></Pressable></View>
        : visibleCategories.length > 0 ? <><View style={styles.categoryGrid}>{visibleCategories.map((category) => <View key={category.id} style={styles.categoryGridItem}><CategoryCard name={category.name} count={category.productCount ?? products.filter((product) => product.categoryIds.includes(category.backendId ?? category.id)).length} image={category.image} onPress={() => category.backendId ? router.push({ pathname: "/products", params: { category: category.backendId } }) : Alert.alert("Category unavailable", "This category is missing its catalogue ID.")} /></View>)}</View>{categoriesState.error ? <Pressable accessibilityRole="button" onPress={categoriesState.retry}><Text style={styles.inlineRetry}>Could not refresh categories. Tap to retry.</Text></Pressable> : null}</>
        : <View style={styles.stateCard}><Text style={styles.stateTitle}>No categories available</Text><Text style={styles.stateText}>Categories will appear here once they are available.</Text></View>}

      <Pressable accessibilityRole="button" accessibilityLabel="View more categories" onPress={() => router.push("/categories")} style={styles.viewMoreCategories}><Text style={styles.viewMoreCategoriesText}>View More Categories</Text><ArrowRight size={15} color={colors.primary} /></Pressable>

      <SectionHeading title="Just added" link="View all" onPress={() => goToProducts()} />
      {productsState.isLoading ? <View style={styles.productGrid}>{[0, 1, 2, 3].map((item) => <View key={item} style={styles.productGridItem}><ProductSkeleton /></View>)}</View>
        : productsState.error ? <View style={styles.stateCard}><Text style={styles.stateTitle}>Products unavailable</Text><Text style={styles.stateText}>{productsState.error}</Text><Pressable accessibilityRole="button" onPress={productsState.retry} style={styles.retryButton}><Text style={styles.retryButtonText}>Try again</Text></Pressable></View>
        : newProducts.length > 0 ? <View style={styles.productGrid}>{newProducts.map((product) => <View key={product.id} style={styles.productGridItem}><ProductCard product={product} onPress={() => openProduct(product.slug ?? product.id)} /></View>)}</View>
        : <View style={styles.stateCard}><Text style={styles.stateTitle}>No new products yet</Text><Text style={styles.stateText}>New arrivals will appear here when products are added.</Text></View>}

      <View style={styles.footer}><Text style={styles.footerText}>Thoughtfully made. Ready for real life.</Text><Image source={bannerImage} style={styles.footerImage} /></View>
    </View>
  </ScrollView></SafeAreaView>
}

function SectionHeading({ title, link, onPress }: { title: string; link: string; onPress: () => void }) { return <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>{title}</Text><Pressable accessibilityRole="button" onPress={onPress} style={styles.viewAll}><Text style={styles.viewAllText}>{link}</Text><ArrowRight size={14} color={colors.secondary} /></Pressable></View> }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, scroll: { paddingBottom: 30 }, content: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 20 },
  topbar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 6, paddingBottom: 21 }, brand: { flexDirection: "row", alignItems: "center", gap: 10 }, logo: { width: 40, height: 40, borderRadius: radii.md, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }, brandName: { color: colors.primary, fontSize: 15, fontWeight: "900", letterSpacing: 1.1 }, brandCaption: { color: colors.muted, fontSize: 8, fontWeight: "700", letterSpacing: 1.3, marginTop: 2 }, actions: { flexDirection: "row", gap: 8 }, iconButton: { width: 39, height: 39, borderRadius: radii.pill, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" }, badge: { position: "absolute", right: -2, top: -2, height: 16, minWidth: 16, paddingHorizontal: 3, borderRadius: radii.pill, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }, badgeText: { color: colors.primary, fontSize: 9, fontWeight: "800" },
  greeting: { marginBottom: 17 }, eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: "800", letterSpacing: 1.7 }, title: { color: colors.primary, fontSize: 30, lineHeight: 37, fontWeight: "800", letterSpacing: -0.6, marginTop: 5 }, subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 3 },
  bannerWrap: { marginTop: 17, borderRadius: radii.lg, overflow: "hidden" }, banner: { height: 218, justifyContent: "center" }, bannerImage: { borderRadius: radii.lg }, bannerShade: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(20,43,74,0.43)" }, bannerCopy: { paddingHorizontal: 21 }, bannerEyebrow: { color: colors.card, fontSize: 9, fontWeight: "800", letterSpacing: 1.7 }, bannerTitle: { color: colors.card, fontSize: 28, lineHeight: 33, fontWeight: "800", marginTop: 8, letterSpacing: -0.4 }, bannerLink: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 9, backgroundColor: colors.accent, paddingVertical: 9, paddingHorizontal: 12, borderRadius: radii.pill, marginTop: 14 }, bannerLinkText: { color: colors.primary, fontSize: 11, fontWeight: "800" }, bannerMark: { position: "absolute", right: 20, top: 20, width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: radii.pill, backgroundColor: "rgba(20,43,74,0.5)" },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 29, marginBottom: 13 }, sectionTitle: { color: colors.primary, fontSize: 18, fontWeight: "800", letterSpacing: -0.2 }, viewAll: { flexDirection: "row", alignItems: "center", gap: 5, padding: 3 }, viewAllText: { color: colors.secondary, fontSize: 12, fontWeight: "700" },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 }, categoryGridItem: { width: "48%", minWidth: 0, flexGrow: 1, flexBasis: "46%" },
  viewMoreCategories: { marginTop: 14, minHeight: 44, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, alignSelf: "flex-start", paddingHorizontal: 16 }, viewMoreCategoriesText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
  productGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, alignItems: "stretch" }, productGridItem: { width: "48%", minWidth: 0, flexGrow: 1, flexBasis: "46%" },
  stateCard: { padding: 16, borderRadius: radii.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, gap: 6 }, stateTitle: { color: colors.primary, fontSize: 14, fontWeight: "800" }, stateText: { color: colors.muted, fontSize: 12, lineHeight: 18 }, retryButton: { alignSelf: "flex-start", marginTop: 4, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radii.md, backgroundColor: colors.primary }, retryButtonText: { color: colors.card, fontSize: 12, fontWeight: "700" }, inlineRetry: { color: colors.secondary, fontSize: 12, fontWeight: "700", marginTop: 10 },
  footer: { marginTop: 31, minHeight: 76, overflow: "hidden", flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 17, borderRadius: radii.lg, backgroundColor: colors.primary }, footerText: { maxWidth: 210, color: colors.card, fontSize: 14, lineHeight: 20, fontWeight: "700" }, footerImage: { width: 68, height: 68, borderRadius: radii.md, opacity: 0.9 },
})
