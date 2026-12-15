import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { AlertCircle, PackageOpen } from 'lucide-react-native'
import { colors } from '@/constants/theme'

export function LoadingIndicator({ label = 'Please wait' }: { label?: string }) { return <View style={styles.center}><ActivityIndicator size="large" color={colors.secondary} /><Text style={styles.body}>{label}</Text></View> }
export function EmptyState({ title, message }: { title: string; message: string }) { return <View style={styles.center}><PackageOpen size={30} color={colors.secondary} /><Text style={styles.title}>{title}</Text><Text style={styles.body}>{message}</Text></View> }
export function ErrorState({ title = 'Something went wrong', message }: { title?: string; message: string }) { return <View style={styles.center}><AlertCircle size={30} color={colors.error} /><Text style={styles.title}>{title}</Text><Text style={styles.body}>{message}</Text></View> }
const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 }, title: { color: colors.text, fontSize: 17, fontWeight: '700', textAlign: 'center' }, body: { color: colors.muted, fontSize: 14, lineHeight: 21, textAlign: 'center' } })
