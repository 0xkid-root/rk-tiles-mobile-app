import { useMemo, useState } from 'react'
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { CatalogueSearch } from '@/components/catalogue/catalogue-search'
import { CategoryCard } from '@/components/catalogue/category-card'
import { EmptyState, ErrorState, LoadingIndicator } from '@/components/ui/feedback'
import { colors } from '@/constants/theme'
import { useCategories, useProducts } from '@/features/catalogue/use-catalogue-data'

export function CategoriesScreen() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const categoriesState = useCategories()
  const productsState = useProducts()
  const filtered = useMemo(() => categoriesState.data.filter((category) => category.name.toLowerCase().includes(search.toLowerCase())), [categoriesState.data, search])

  if (categoriesState.isLoading) return <SafeAreaView edges={['top']} style={styles.screen}><LoadingIndicator label="Loading categories…" /></SafeAreaView>
  if (categoriesState.error) return <SafeAreaView edges={['top']} style={styles.screen}><ErrorState title="Categories unavailable" message={categoriesState.error} /><Pressable accessibilityRole="button" onPress={categoriesState.retry} style={styles.retry}><Text style={styles.retryText}>Try again</Text></Pressable></SafeAreaView>

  return <SafeAreaView edges={['top']} style={styles.screen}><FlatList data={filtered} keyExtractor={(item) => item.id} numColumns={2} columnWrapperStyle={styles.row} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} ListHeaderComponent={<View style={styles.header}><Text style={styles.eyebrow}>FIND YOUR FINISH</Text><Text style={styles.title}>Categories</Text><Text style={styles.subtitle}>Explore surfaces by style, space and material.</Text><CatalogueSearch value={search} onChangeText={setSearch} placeholder="Search categories" /></View>} renderItem={({ item }) => {
    const count = item.productCount ?? productsState.data.filter((product) => product.categoryIds.includes(item.backendId ?? item.id)).length
    return <CategoryCard name={item.name} count={count} image={item.image} onPress={() => {
      if (!item.backendId) {
        Alert.alert('Category unavailable', 'This category is missing its catalogue ID. Please try again later.')
        return
      }
      router.push({ pathname: '/products', params: { category: item.backendId } })
    }} />
  }} ListEmptyComponent={<View style={styles.empty}><EmptyState title="No categories found" message="Try another search term." /></View>} />
  </SafeAreaView>
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: colors.background }, content: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 20, paddingBottom: 30, gap: 12 }, row: { gap: 12 }, header: { paddingTop: 12, paddingBottom: 9 }, eyebrow: { color: colors.secondary, fontSize: 10, fontWeight: '800', letterSpacing: 1.6 }, title: { color: colors.primary, fontSize: 29, fontWeight: '800', marginTop: 6 }, subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21, marginTop: 6, marginBottom: 18 }, empty: { alignItems: 'center', paddingVertical: 40 }, retry: { alignSelf: 'center', padding: 12 }, retryText: { color: colors.secondary, fontSize: 14, fontWeight: '700', textAlign: 'center' } })
