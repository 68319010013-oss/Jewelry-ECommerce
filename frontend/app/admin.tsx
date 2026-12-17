import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Alert,
  TouchableOpacity,
  Image,
  Modal,
  StyleSheet,
  Platform,
  ScrollView
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import {
  api,
  fetchAuthorizedImageUri,
  getUser,
  imageUrl,
  slipUrl
} from '../services/api';
import { Category, Order, Product } from '../types';
import { Screen, Heading, Card, Badge, Loading, EmptyState, colors } from '../components/Screen';
import { Field, Button } from '../components/Controls';

const ORDER_ACTIONS: Record<string, { status: string; label: string; tone: 'gold' | 'green' | 'red' }[]> = {
  pending_payment: [
    { status: 'paid', label: 'ยืนยันชำระแล้ว', tone: 'green' },
    { status: 'cancelled', label: 'ยกเลิก', tone: 'red' }
  ],
  payment_review: [
    { status: 'paid', label: 'อนุมัติสลิป (Paid)', tone: 'green' },
    { status: 'pending_payment', label: 'ตีกลับสลิป', tone: 'gold' },
    { status: 'cancelled', label: 'ยกเลิก', tone: 'red' }
  ],
  paid: [
    { status: 'shipping', label: 'เริ่มจัดส่ง', tone: 'gold' },
    { status: 'completed', label: 'เสร็จสิ้น', tone: 'green' },
    { status: 'cancelled', label: 'ยกเลิก', tone: 'red' }
  ],
  shipping: [
    { status: 'completed', label: 'จัดส่งสำเร็จ', tone: 'green' },
    { status: 'cancelled', label: 'ยกเลิก', tone: 'red' }
  ]
};

export default function Admin() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [tab, setTab] = useState<'products' | 'orders'>('products');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);

  // Add / Edit Product Form
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [catId, setCatId] = useState<number | null>(null);
  const [pickedImage, setPickedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);

  // Slip Preview Modal
  const [slipModalUri, setSlipModalUri] = useState<string | null>(null);
  const [slipLoading, setSlipLoading] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const localUser = await getUser();
      if (!localUser || localUser.role !== 'admin') {
        setAuthorized(false);
        return;
      }
      const meRes = await api<any>('/me');
      if (meRes.user?.role !== 'admin') {
        setAuthorized(false);
        return;
      }
      setAuthorized(true);
      const [o, p, c] = await Promise.all([
        api<any>('/admin/orders'),
        api<any>('/admin/products'),
        api<any>('/categories')
      ]);
      setOrders(o.data || []);
      setProducts(p.data || []);
      setCats(c.data || []);
    } catch (e: any) {
      Alert.alert('ผิดพลาด', e.message);
      setAuthorized(false);
    } finally {
      setBusy(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  function resetForm() {
    setEditingId(null);
    setName('');
    setDesc('');
    setPrice('');
    setStock('');
    setCatId(null);
    setPickedImage(null);
  }

  function startEdit(p: Product) {
    setEditingId(p.id);
    setName(p.name);
    setDesc(p.description || '');
    setPrice(String(p.price));
    setStock(String(p.stock));
    setCatId(p.category_id ?? null);
    setPickedImage(null);
  }

  async function pickProductImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return Alert.alert('ต้องอนุญาต', 'กรุณาอนุญาตให้เข้าถึงรูปภาพ');
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85
    });
    if (!res.canceled && res.assets[0]) {
      setPickedImage(res.assets[0]);
    }
  }

  async function saveProduct() {
    setSaving(true);
    try {
      const form = new FormData();
      form.append('name', name.trim());
      form.append('description', desc.trim());
      form.append('price', price.trim());
      form.append('stock', stock.trim() || '0');
      if (catId) form.append('category_id', String(catId));

      if (pickedImage) {
        const mime = pickedImage.mimeType || 'image/jpeg';
        const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
        const fileName = pickedImage.fileName || `product.${ext}`;
        if (Platform.OS === 'web') {
          const r = await fetch(pickedImage.uri);
          const blob = await r.blob();
          form.append('image', blob, fileName);
        } else {
          form.append('image', { uri: pickedImage.uri, name: fileName, type: mime } as any);
        }
      }

      if (editingId) {
        await api(`/admin/products/${editingId}`, { method: 'PUT', body: form });
        Alert.alert('สำเร็จ', 'แก้ไขข้อมูลสินค้าแล้ว');
      } else {
        await api('/admin/products', { method: 'POST', body: form });
        Alert.alert('สำเร็จ', 'เพิ่มสินค้าใหม่แล้ว');
      }
      resetForm();
      await load();
    } catch (e: any) {
      Alert.alert('บันทึกไม่สำเร็จ', e.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(p: Product) {
    try {
      if (Number(p.is_active) === 1) {
        await api(`/admin/products/${p.id}`, { method: 'DELETE' });
      } else {
        await api(`/admin/products/${p.id}/restore`, { method: 'PATCH' });
      }
      load();
    } catch (e: any) {
      Alert.alert('ผิดพลาด', e.message);
    }
  }

  async function updateOrderStatus(orderId: number, status: string) {
    try {
      await api(`/admin/orders/${orderId}`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      load();
    } catch (e: any) {
      Alert.alert('ผิดพลาด', e.message);
    }
  }

  async function openSlip(orderId: number) {
    setSlipLoading(true);
    try {
      const uri = await fetchAuthorizedImageUri(slipUrl(orderId));
      setSlipModalUri(uri);
    } catch (e: any) {
      Alert.alert('ไม่สามารถเปิดสลิปได้', e.message);
    } finally {
      setSlipLoading(false);
    }
  }

  if (busy && authorized === null) {
    return (
      <Screen>
        <Loading label="กำลังตรวจสอบสิทธิ์ผู้ดูแล..." />
      </Screen>
    );
  }

  if (!authorized) {
    return (
      <Screen>
        <EmptyState
          icon="shield-outline"
          title="จำกัดสิทธิ์เฉพาะผู้ดูแลระบบ"
          sub="กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแล (Admin) เพื่อจัดการสินค้าและคำสั่งซื้อ"
          action={<Button title="กลับหน้าแรก" onPress={() => router.replace('/')} />}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Heading sub="จัดการแคตตาล็อกสินค้า ตรวจสอบสลิป และอัปเดตสถานะจัดส่ง">
        ระบบผู้ดูแลร้านค้า
      </Heading>

      <View style={s.tabs}>
        <TouchableOpacity
          style={[s.tabBtn, tab === 'products' && s.tabActive]}
          onPress={() => setTab('products')}
        >
          <Text style={[s.tabText, tab === 'products' && s.tabTextActive]}>
            สินค้า ({products.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[s.tabBtn, tab === 'orders' && s.tabActive]}
          onPress={() => setTab('orders')}
        >
          <Text style={[s.tabText, tab === 'orders' && s.tabTextActive]}>
            คำสั่งซื้อ ({orders.length})
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'products' ? (
        <>
          <Card style={{ marginBottom: 18 }}>
            <View style={s.formHead}>
              <Text style={s.formTitle}>
                {editingId ? `แก้ไขสินค้า #${editingId}` : 'เพิ่มสินค้าใหม่'}
              </Text>
              {editingId ? (
                <TouchableOpacity onPress={resetForm}>
                  <Text style={{ color: colors.red, fontWeight: '700', fontSize: 12 }}>ยกเลิกแก้ไข</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <Field label="ชื่อสินค้า" value={name} onChangeText={setName} placeholder="เช่น สร้อยคอเพชร..." />
            <Field label="รายละเอียดสินค้า" value={desc} onChangeText={setDesc} multiline />

            <Text style={s.fieldLabel}>หมวดหมู่สินค้า</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 14 }}>
              {cats.map((c) => {
                const active = catId === c.id;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setCatId(active ? null : c.id)}
                    style={[s.catChip, active && s.catChipActive]}
                  >
                    <Text style={[s.catChipText, active && { color: '#fff' }]}>{c.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Field label="ราคา (บาท)" value={price} onChangeText={setPrice} keyboardType="numeric" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="จำนวนคงเหลือ" value={stock} onChangeText={setStock} keyboardType="numeric" />
              </View>
            </View>

            <Button
              title={pickedImage ? 'เปลี่ยนรูปสินค้า' : 'เลือกรูปสินค้า (JPG/PNG/WEBP)'}
              secondary
              onPress={pickProductImage}
              icon="image-outline"
            />
            {pickedImage ? (
              <Image source={{ uri: pickedImage.uri }} style={s.pickedPreview} />
            ) : null}

            <Button
              title={editingId ? 'อัปเดตสินค้า' : 'บันทึกสินค้าใหม่'}
              onPress={saveProduct}
              loading={saving}
              gold
              icon="save-outline"
            />
          </Card>

          <Text style={s.listTitle}>รายการสินค้าทั้งหมด ({products.length})</Text>
          <View style={{ gap: 10 }}>
            {products.map((p) => {
              const active = Number(p.is_active ?? 1) === 1;
              const thumb = imageUrl(p.image_path);
              return (
                <Card key={p.id} style={{ padding: 12 }}>
                  <View style={s.prodRow}>
                    <View style={s.thumbBox}>
                      {thumb ? (
                        <Image source={{ uri: thumb }} style={s.thumbImg} />
                      ) : (
                        <Ionicons name="diamond-outline" size={20} color={colors.gold} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={s.prodName} numberOfLines={1}>
                          {p.name}
                        </Text>
                        <Badge
                          label={active ? 'เปิดขาย' : 'ปิดขาย'}
                          tone={active ? 'green' : 'red'}
                        />
                      </View>
                      <Text style={s.prodMeta}>
                        {p.category || 'ไม่ระบุหมวด'} · ฿{Number(p.price).toLocaleString('th-TH')} · คงเหลือ {p.stock}
                      </Text>
                      <View style={s.prodActions}>
                        <TouchableOpacity style={s.smallBtn} onPress={() => startEdit(p)}>
                          <Text style={s.smallBtnText}>แก้ไข</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[s.smallBtn, { backgroundColor: active ? colors.redSoft : colors.greenSoft }]}
                          onPress={() => toggleActive(p)}
                        >
                          <Text style={[s.smallBtnText, { color: active ? colors.red : colors.green }]}>
                            {active ? 'ปิดการขาย' : 'เปิดขายอีกครั้ง'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>
        </>
      ) : orders.length === 0 ? (
        <EmptyState icon="receipt-outline" title="ยังไม่มีคำสั่งซื้อเข้ามา" />
      ) : (
        <View style={{ gap: 12 }}>
          {orders.map((o) => {
            const actions = ORDER_ACTIONS[o.status] || [];
            return (
              <Card key={o.id}>
                <View style={s.orderHead}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.orderNo}>{o.order_no}</Text>
                    <Text style={s.orderMeta}>{o.customer_name} · {o.email}</Text>
                    <Text style={s.orderMeta}>โทร {o.phone} · {o.shipping_address}</Text>
                  </View>
                  <Badge label={o.status} tone={o.status === 'cancelled' ? 'red' : o.status === 'paid' || o.status === 'completed' ? 'green' : 'gold'} />
                </View>

                <Text style={s.orderTotal}>
                  ยอดรวม ฿{Number(o.total_amount).toLocaleString('th-TH')}
                </Text>

                {o.items?.map((it, idx) => (
                  <Text key={idx} style={s.orderItem}>
                    • {it.product_name} × {it.quantity} (฿{Number(it.line_total).toLocaleString('th-TH')})
                  </Text>
                ))}

                <View style={s.actionsWrap}>
                  {o.has_slip ? (
                    <TouchableOpacity
                      style={[s.actionChip, { backgroundColor: colors.blueSoft }]}
                      onPress={() => openSlip(o.id)}
                      disabled={slipLoading}
                    >
                      <Text style={[s.actionChipText, { color: colors.blue }]}>ดูสลิปโอนเงิน</Text>
                    </TouchableOpacity>
                  ) : null}
                  {actions.map((act) => (
                    <TouchableOpacity
                      key={act.status}
                      style={[
                        s.actionChip,
                        {
                          backgroundColor:
                            act.tone === 'green'
                              ? colors.greenSoft
                              : act.tone === 'red'
                                ? colors.redSoft
                                : colors.goldSoft
                        }
                      ]}
                      onPress={() => updateOrderStatus(o.id, act.status)}
                    >
                      <Text
                        style={[
                          s.actionChipText,
                          {
                            color:
                              act.tone === 'green'
                                ? colors.green
                                : act.tone === 'red'
                                  ? colors.red
                                  : colors.gold
                          }
                        ]}
                      >
                        {act.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </Card>
            );
          })}
        </View>
      )}

      <Modal visible={Boolean(slipModalUri)} transparent animationType="fade">
        <View style={s.modalBg}>
          <Card style={s.modalCard}>
            <View style={s.modalHead}>
              <Text style={s.formTitle}>หลักฐานการโอนเงิน</Text>
              <TouchableOpacity onPress={() => setSlipModalUri(null)}>
                <Ionicons name="close" size={24} color={colors.ink} />
              </TouchableOpacity>
            </View>
            {slipModalUri ? (
              <Image source={{ uri: slipModalUri }} style={s.slipImg} resizeMode="contain" />
            ) : null}
            <Button title="ปิดหน้าต่าง" onPress={() => setSlipModalUri(null)} />
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  tabBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center'
  },
  tabActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  tabText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  tabTextActive: { color: '#fff' },
  formHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  formTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: colors.ink, marginBottom: 6 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder
  },
  catChipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  catChipText: { fontSize: 12, fontWeight: '700', color: colors.ink },
  pickedPreview: { width: '100%', height: 180, borderRadius: 12, marginVertical: 10, resizeMode: 'cover' },
  listTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, marginBottom: 10 },
  prodRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  thumbBox: {
    width: 62,
    height: 62,
    borderRadius: 12,
    backgroundColor: '#F3ECE2',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center'
  },
  thumbImg: { width: '100%', height: '100%' },
  prodName: { fontSize: 14, fontWeight: '700', color: colors.ink, flex: 1 },
  prodMeta: { fontSize: 12, color: colors.muted, marginTop: 3 },
  prodActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  smallBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: colors.goldSoft
  },
  smallBtnText: { fontSize: 11, fontWeight: '700', color: colors.ink },
  orderHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  orderNo: { fontSize: 15, fontWeight: '800', color: colors.ink },
  orderMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  orderTotal: { fontSize: 16, fontWeight: '800', color: colors.gold, marginVertical: 8 },
  orderItem: { fontSize: 12, color: colors.muted, marginBottom: 2 },
  actionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  actionChip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 9 },
  actionChipText: { fontSize: 12, fontWeight: '700' },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20
  },
  modalCard: { padding: 16 },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  slipImg: { width: '100%', height: 360, borderRadius: 12, marginBottom: 12, backgroundColor: '#F6F1EA' }
});
