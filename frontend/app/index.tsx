import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  FlatList,
  StyleSheet,
  Alert,
  ScrollView,
  RefreshControl
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, imageUrl, getUser, clearSession } from '../services/api';
import { Product, Category, User } from '../types';
import { Loading, EmptyState, BottomNav, colors } from '../components/Screen';

const SORTS = [
  { key: 'popular', label: 'แนะนำ' },
  { key: 'newest', label: 'ใหม่ล่าสุด' },
  { key: 'price_asc', label: 'ราคา ต่ำ-สูง' },
  { key: 'price_desc', label: 'ราคา สูง-ต่ำ' },
  { key: 'name', label: 'ชื่อ A-Z' }
];

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<number | undefined>();
  const [sort, setSort] = useState('popular');
  const [user, setUser] = useState<User | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [busy, setBusy] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);

  const load = useCallback(
    async (search = q, category = cat, sortKey = sort, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setBusy(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('q', search.trim());
        if (category) params.set('category_id', String(category));
        params.set('sort', sortKey);
        params.set('limit', '100');

        const [p, c, localUser] = await Promise.all([
          api<any>(`/products?${params.toString()}`),
          api<any>('/categories'),
          getUser()
        ]);
        setProducts(p.data || []);
        setCats(c.data || []);

        if (localUser) {
          try {
            const [meRes, cartRes] = await Promise.all([api<any>('/me'), api<any>('/cart')]);
            setUser(meRes.user);
            const totalQty = (cartRes.data || []).reduce(
              (sum: number, item: any) => sum + Number(item.quantity || 0),
              0
            );
            setCartCount(totalQty);
          } catch {
            setUser(null);
            setCartCount(0);
          }
        } else {
          setUser(null);
          setCartCount(0);
        }
      } catch (e: any) {
        Alert.alert(
          'เชื่อมต่อไม่สำเร็จ',
          `${e.message}\nตรวจสอบว่า Backend เปิดอยู่และตั้งค่า API URL ถูกต้อง`
        );
      } finally {
        setBusy(false);
        setRefreshing(false);
      }
    },
    [q, cat, sort]
  );

  useFocusEffect(
    useCallback(() => {
      load(q, cat, sort);
    }, [cat, sort])
  );

  async function quickAdd(product: Product) {
    if (!user) {
      Alert.alert('กรุณาเข้าสู่ระบบ', 'เข้าสู่ระบบเพื่อเพิ่มเครื่องประดับลงตะกร้า', [
        { text: 'ยกเลิก', style: 'cancel' },
        { text: 'เข้าสู่ระบบ', onPress: () => router.push('/login') }
      ]);
      return;
    }
    if (product.stock <= 0) return;

    setAddingId(product.id);
    try {
      await api('/cart', {
        method: 'POST',
        body: JSON.stringify({ product_id: product.id, quantity: 1 })
      });
      setCartCount((c) => c + 1);
      Alert.alert('เพิ่มลงตะกร้าแล้ว', `${product.name} อยู่ในตะกร้าของคุณแล้ว`);
    } catch (e: any) {
      Alert.alert('ไม่สามารถเพิ่มได้', e.message);
    } finally {
      setAddingId(null);
    }
  }

  const totalCatalogCount = cats.reduce((sum, c) => sum + Number(c.product_count || 0), 0);

  return (
    <SafeAreaView style={s.safe} edges={['top', 'left', 'right', 'bottom']}>
      {/* Top Boutique Header */}
      <View style={s.header}>
        <View>
          <Text style={s.brand}>LUMIÈRE</Text>
          <Text style={s.tagline}>FINE JEWELRY BOUTIQUE</Text>
        </View>
        <View style={s.headerActions}>
          {user?.role === 'admin' ? (
            <TouchableOpacity style={s.iconBtn} onPress={() => router.push('/admin')}>
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.gold} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={s.iconBtn} onPress={() => router.push('/orders')}>
            <Ionicons name="receipt-outline" size={20} color={colors.ink} />
          </TouchableOpacity>
          <TouchableOpacity style={s.cartBtn} onPress={() => router.push('/cart')}>
            <Ionicons name="bag-handle-outline" size={20} color="#fff" />
            {cartCount > 0 ? (
              <View style={s.cartBadge}>
                <Text style={s.cartBadgeText}>{cartCount > 99 ? '99+' : cartCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(q, cat, sort, true)}
            tintColor={colors.gold}
          />
        }
      >
        {/* User Greeting Bar */}
        {user ? (
          <View style={s.userBar}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <View style={s.avatar}>
                <Text style={s.avatarText}>{user.full_name.slice(0, 1).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.welcomeName} numberOfLines={1}>
                  สวัสดีคุณ {user.full_name}
                </Text>
                <Text style={s.welcomeRole}>
                  {user.role === 'admin' ? 'บัญชีผู้ดูแลร้านค้า' : 'สมาชิก LUMIÈRE'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={async () => {
                await clearSession();
                setUser(null);
                setCartCount(0);
              }}
              style={s.logoutPill}
            >
              <Text style={s.logoutText}>ออกจากระบบ</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={s.guestBanner}>
            <View style={{ flex: 1 }}>
              <Text style={s.guestTitle}>เข้าสู่ระบบเพื่อรับสิทธิ์สมาชิก</Text>
              <Text style={s.guestSub}>สั่งซื้อสะดวก ติดตามสถานะได้ทันที</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity style={s.guestLoginBtn} onPress={() => router.push('/login')}>
                <Text style={s.guestLoginText}>เข้าสู่ระบบ</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.guestRegBtn} onPress={() => router.push('/register')}>
                <Text style={s.guestRegText}>สมัคร</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Editorial Hero Card */}
        <View style={s.hero}>
          <View style={s.heroPill}>
            <Ionicons name="sparkles" size={12} color={colors.gold} />
            <Text style={s.heroPillText}>NEW SEASON COLLECTION 2026</Text>
          </View>
          <Text style={s.heroTitle}>เครื่องประดับที่เติมเต็มทุกช่วงเวลาพิเศษ</Text>
          <Text style={s.heroSub}>
            คัดสรรดีไซน์ระดับบูทีค {totalCatalogCount || 50} รายการ ทั้งสร้อยคอ แหวน ต่างหู กำไล และเซ็ตของขวัญสุดหรู
          </Text>
          <View style={s.trustRow}>
            <View style={s.trustItem}>
              <Ionicons name="gift-outline" size={14} color={colors.goldBorder} />
              <Text style={s.trustText}>กล่องกำมะหยี่ฟรี</Text>
            </View>
            <View style={s.trustItem}>
              <Ionicons name="shield-checkmark-outline" size={14} color={colors.goldBorder} />
              <Text style={s.trustText}>รับประกัน 1 ปี</Text>
            </View>
            <View style={s.trustItem}>
              <Ionicons name="car-outline" size={14} color={colors.goldBorder} />
              <Text style={s.trustText}>ส่งฟรีทั่วไทย</Text>
            </View>
          </View>
        </View>

        {/* Search Input */}
        <View style={s.searchWrap}>
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={() => load(q, cat, sort)}
            returnKeyType="search"
            placeholder="ค้นหาสร้อยคอ แหวน มรกต ไข่มุก..."
            placeholderTextColor="#AA9D91"
            style={s.searchInput}
          />
          {q.length > 0 ? (
            <TouchableOpacity
              onPress={() => {
                setQ('');
                load('', cat, sort);
              }}
            >
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity style={s.searchBtn} onPress={() => load(q, cat, sort)}>
            <Text style={s.searchBtnText}>ค้นหา</Text>
          </TouchableOpacity>
        </View>

        {/* Category Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chipsRow}
        >
          <TouchableOpacity
            onPress={() => {
              setCat(undefined);
              load(q, undefined, sort);
            }}
            style={[s.chip, !cat && s.chipActive]}
          >
            <Text style={[s.chipText, !cat && s.chipTextActive]}>
              ทั้งหมด ({totalCatalogCount || products.length})
            </Text>
          </TouchableOpacity>
          {cats.map((c) => {
            const active = cat === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                onPress={() => {
                  setCat(c.id);
                  load(q, c.id, sort);
                }}
                style={[s.chip, active && s.chipActive]}
              >
                <Text style={[s.chipText, active && s.chipTextActive]}>
                  {c.name} ({c.product_count ?? 0})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Sort Chips & Section Title */}
        <View style={s.sectionHead}>
          <View>
            <Text style={s.sectionTitle}>คอลเลกชันเครื่องประดับ</Text>
            <Text style={s.sectionCount}>แสดง {products.length} รายการ</Text>
          </View>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.sortRow}
        >
          {SORTS.map((item) => {
            const active = sort === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => {
                  setSort(item.key);
                  load(q, cat, item.key);
                }}
                style={[s.sortChip, active && s.sortChipActive]}
              >
                <Text style={[s.sortText, active && s.sortTextActive]}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Product Grid */}
        {busy ? (
          <Loading label="กำลังจัดเตรียมคอลเลกชัน..." />
        ) : products.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="ไม่พบสินค้าที่ค้นหา"
            sub="ลองเปลี่ยนคำค้นหาหรือเลือกดูหมวดหมู่อื่น"
          />
        ) : (
          <FlatList
            data={products}
            numColumns={2}
            scrollEnabled={false}
            columnWrapperStyle={{ gap: 12 }}
            contentContainerStyle={{ gap: 12 }}
            keyExtractor={(x) => String(x.id)}
            renderItem={({ item }) => {
              const imgUri = imageUrl(item.image_path);
              const outOfStock = item.stock <= 0;
              return (
                <TouchableOpacity
                  style={s.card}
                  activeOpacity={0.9}
                  onPress={() => router.push(`/products/${item.id}`)}
                >
                  <View style={s.photoWrap}>
                    {imgUri ? (
                      <Image source={{ uri: imgUri }} style={s.photo} resizeMode="cover" />
                    ) : (
                      <View style={s.placeholder}>
                        <Ionicons name="diamond-outline" size={32} color={colors.gold} />
                      </View>
                    )}
                    {item.category ? (
                      <View style={s.catTag}>
                        <Text style={s.catTagText} numberOfLines={1}>
                          {item.category}
                        </Text>
                      </View>
                    ) : null}
                    {outOfStock ? (
                      <View style={[s.stockTag, { backgroundColor: colors.redSoft }]}>
                        <Text style={[s.stockTagText, { color: colors.red }]}>สินค้าหมด</Text>
                      </View>
                    ) : item.stock <= 10 ? (
                      <View style={[s.stockTag, { backgroundColor: colors.amberSoft }]}>
                        <Text style={[s.stockTagText, { color: colors.amber }]}>
                          เหลือ {item.stock}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={s.cardBody}>
                    <Text style={s.productName} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <View style={s.priceRow}>
                      <Text style={s.price}>฿{Number(item.price).toLocaleString('th-TH')}</Text>
                      <TouchableOpacity
                        disabled={outOfStock || addingId === item.id}
                        onPress={() => quickAdd(item)}
                        style={[s.quickAddBtn, outOfStock && { opacity: 0.35 }]}
                      >
                        <Ionicons
                          name={addingId === item.id ? 'hourglass-outline' : 'add'}
                          size={16}
                          color="#fff"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        )}
      </ScrollView>

      <BottomNav
        cartCount={cartCount}
        isAdmin={user?.role === 'admin'}
        isLoggedIn={Boolean(user)}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.cream },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: colors.cream,
    borderBottomWidth: 1,
    borderBottomColor: colors.line
  },
  brand: { fontSize: 22, fontWeight: '900', letterSpacing: 4.5, color: colors.ink },
  tagline: { fontSize: 9, letterSpacing: 2.2, color: colors.gold, fontWeight: '700', marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cartBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.cream
  },
  cartBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  scrollContent: { padding: 18, paddingBottom: 32 },
  userBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.line
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarText: { fontWeight: '800', color: colors.gold, fontSize: 15 },
  welcomeName: { fontSize: 14, fontWeight: '700', color: colors.ink },
  welcomeRole: { fontSize: 11, color: colors.muted },
  logoutPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.redSoft
  },
  logoutText: { fontSize: 11, fontWeight: '700', color: colors.red },
  guestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 10
  },
  guestTitle: { fontSize: 13, fontWeight: '800', color: colors.ink },
  guestSub: { fontSize: 11, color: colors.muted, marginTop: 2 },
  guestLoginBtn: {
    backgroundColor: colors.ink,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10
  },
  guestLoginText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  guestRegBtn: {
    backgroundColor: colors.goldSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.goldBorder
  },
  guestRegText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  hero: {
    backgroundColor: colors.ink,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#231B16',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: 'rgba(184,137,67,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(184,137,67,0.45)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10
  },
  heroPillText: { color: '#F0D5A3', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', lineHeight: 28 },
  heroSub: { color: '#D6CBC1', fontSize: 12, lineHeight: 18, marginTop: 6 },
  trustRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)'
  },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  trustText: { color: '#EADBC8', fontSize: 11, fontWeight: '600' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
    marginBottom: 14,
    gap: 8
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.ink, paddingVertical: 6 },
  searchBtn: {
    backgroundColor: colors.gold,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10
  },
  searchBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  chipsRow: { gap: 8, paddingBottom: 14 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.ink },
  chipTextActive: { color: '#fff' },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 4,
    marginBottom: 10
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: colors.ink },
  sectionCount: { fontSize: 12, color: colors.muted, marginTop: 2 },
  sortRow: { gap: 8, paddingBottom: 14 },
  sortChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.goldSoft
  },
  sortChipActive: { backgroundColor: colors.gold },
  sortText: { fontSize: 11, fontWeight: '700', color: colors.muted },
  sortTextActive: { color: '#fff' },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    shadowColor: '#2B2018',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2
  },
  photoWrap: { position: 'relative', width: '100%', aspectRatio: 1, backgroundColor: '#F3ECE2' },
  photo: { width: '100%', height: '100%' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  catTag: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(35,27,22,0.75)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    maxWidth: '70%'
  },
  catTagText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  stockTag: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8
  },
  stockTagText: { fontSize: 10, fontWeight: '800' },
  cardBody: { padding: 11 },
  productName: { fontSize: 13, fontWeight: '700', color: colors.ink, minHeight: 36, lineHeight: 18 },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8
  },
  price: { fontSize: 15, fontWeight: '800', color: colors.gold },
  quickAddBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
