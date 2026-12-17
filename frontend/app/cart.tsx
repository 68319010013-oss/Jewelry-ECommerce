import React, { useCallback, useState } from 'react';
import { View, Text, Alert, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, getUser, imageUrl } from '../services/api';
import { CartItem, User } from '../types';
import { Screen, Heading, Card, Loading, EmptyState, BottomNav, colors } from '../components/Screen';
import { Field, Button } from '../components/Controls';
import { normalizeDigits, validatePhone10 } from '../utils/validation';

export default function Cart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const localUser = await getUser();
      if (!localUser) {
        setUser(null);
        setItems([]);
        return;
      }
      const [meRes, cartRes] = await Promise.all([api<any>('/me'), api<any>('/cart')]);
      const u = meRes.user as User;
      setUser(u);
      setItems(cartRes.data || []);
      setName((prev) => prev || u.full_name || '');
      setPhone((prev) => prev || normalizeDigits(u.phone || '', 10));
    } catch (e: any) {
      Alert.alert('แจ้งเตือน', e.message);
    } finally {
      setBusy(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const total = items.reduce((n, x) => n + Number(x.subtotal), 0);
  const cartCount = items.reduce((n, x) => n + Number(x.quantity), 0);

  async function updateQty(productId: number, nextQty: number) {
    try {
      if (nextQty <= 0) {
        await api('/cart', { method: 'DELETE', body: JSON.stringify({ product_id: productId }) });
      } else {
        await api('/cart', {
          method: 'PATCH',
          body: JSON.stringify({ product_id: productId, quantity: nextQty })
        });
      }
      await load();
    } catch (e: any) {
      Alert.alert('ไม่สามารถอัปเดตได้', e.message);
    }
  }

  async function checkout() {
    const phoneErr = validatePhone10(phone);
    if (name.trim().length < 2) {
      return Alert.alert('ข้อมูลไม่ครบ', 'กรุณากรอกชื่อ-นามสกุลผู้รับ (อย่างน้อย 2 ตัวอักษร)');
    }
    if (phoneErr) {
      return Alert.alert('เบอร์โทรศัพท์ไม่ถูกต้อง', phoneErr);
    }
    if (address.trim().length < 8) {
      return Alert.alert('ที่อยู่ไม่ครบถ้วน', 'กรุณากรอกที่อยู่จัดส่งให้ครบถ้วน');
    }

    setSubmitting(true);
    try {
      const r = await api<any>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: name.trim(),
          phone: phone.trim(),
          shipping_address: address.trim()
        })
      });
      Alert.alert(
        'สร้างคำสั่งซื้อสำเร็จ',
        `เลขที่คำสั่งซื้อ ${r.order_no}\nยอดชำระ ฿${Number(r.total_amount).toLocaleString('th-TH')}`,
        [
          {
            text: 'แจ้งชำระเงินทันที',
            onPress: () =>
              router.replace({
                pathname: '/payment',
                params: { orderId: String(r.order_id), total: String(r.total_amount), orderNo: r.order_no }
              })
          },
          { text: 'ดูคำสั่งซื้อ', onPress: () => router.replace('/orders') }
        ]
      );
    } catch (e: any) {
      Alert.alert('สั่งซื้อไม่สำเร็จ', e.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Screen
      bottomBar={
        <BottomNav cartCount={cartCount} isAdmin={user?.role === 'admin'} isLoggedIn={Boolean(user)} />
      }
    >
      <Heading sub="ตรวจสอบเครื่องประดับและกรอกที่อยู่จัดส่ง">ตะกร้าสินค้า</Heading>

      {busy ? (
        <Loading label="กำลังโหลดตะกร้าสินค้า..." />
      ) : !user ? (
        <EmptyState
          icon="lock-closed-outline"
          title="กรุณาเข้าสู่ระบบ"
          sub="เข้าสู่ระบบเพื่อดูตะกร้าสินค้าและดำเนินการสั่งซื้อ"
          action={<Button title="เข้าสู่ระบบ" onPress={() => router.push('/login')} gold />}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon="bag-handle-outline"
          title="ตะกร้าสินค้ายังว่างอยู่"
          sub="เลือกชมสร้อยคอ แหวน ต่างหู และกำไลสวยๆ จากคอลเลกชันของเรา"
          action={<Button title="เลือกซื้อสินค้า" onPress={() => router.replace('/')} gold />}
        />
      ) : (
        <>
          <View style={{ gap: 10, marginBottom: 16 }}>
            {items.map((x) => {
              const thumb = imageUrl(x.image_path);
              return (
                <Card key={x.product_id} style={s.itemCard}>
                  <View style={s.itemRow}>
                    <View style={s.thumbWrap}>
                      {thumb ? (
                        <Image source={{ uri: thumb }} style={s.thumb} />
                      ) : (
                        <Ionicons name="diamond-outline" size={22} color={colors.gold} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.itemName} numberOfLines={2}>
                        {x.name}
                      </Text>
                      <Text style={s.unitPrice}>
                        ฿{Number(x.price).toLocaleString('th-TH')} / ชิ้น
                      </Text>
                      <View style={s.stepperRow}>
                        <TouchableOpacity
                          style={s.stepBtn}
                          onPress={() => updateQty(x.product_id, x.quantity - 1)}
                        >
                          <Ionicons name="remove" size={15} color={colors.ink} />
                        </TouchableOpacity>
                        <Text style={s.qtyVal}>{x.quantity}</Text>
                        <TouchableOpacity
                          style={s.stepBtn}
                          onPress={() => updateQty(x.product_id, x.quantity + 1)}
                        >
                          <Ionicons name="add" size={15} color={colors.ink} />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end', justifyContent: 'space-between', alignSelf: 'stretch' }}>
                      <TouchableOpacity onPress={() => updateQty(x.product_id, 0)}>
                        <Ionicons name="trash-outline" size={18} color={colors.red} />
                      </TouchableOpacity>
                      <Text style={s.subtotal}>฿{Number(x.subtotal).toLocaleString('th-TH')}</Text>
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>

          <Card style={{ marginBottom: 18 }}>
            <View style={s.summaryLine}>
              <Text style={s.summaryLabel}>จำนวนสินค้า</Text>
              <Text style={s.summaryValue}>{cartCount} ชิ้น</Text>
            </View>
            <View style={s.summaryLine}>
              <Text style={s.summaryLabel}>ค่าจัดส่ง (EMS / Kerry พร้อมกล่องหรู)</Text>
              <Text style={[s.summaryValue, { color: colors.green }]}>ฟรี</Text>
            </View>
            <View style={s.divider} />
            <View style={s.summaryLine}>
              <Text style={s.totalLabel}>ยอดรวมทั้งสิ้น</Text>
              <Text style={s.totalValue}>฿{total.toLocaleString('th-TH')}</Text>
            </View>
          </Card>

          <Heading sub="ข้อมูลผู้รับสำหรับจัดส่งพัสดุ">ที่อยู่จัดส่ง</Heading>
          <Card>
            <Field
              label="ชื่อ-นามสกุลผู้รับ"
              value={name}
              onChangeText={setName}
              placeholder="กรอกชื่อผู้รับ"
            />
            <Field
              label="เบอร์โทรศัพท์ติดต่อ (10 หลัก)"
              value={phone}
              onChangeText={(v) => setPhone(normalizeDigits(v, 10))}
              placeholder="0812345678"
              keyboardType="number-pad"
              maxLength={10}
              error={phone.length > 0 ? validatePhone10(phone) : undefined}
            />
            <Field
              label="ที่อยู่จัดส่ง (บ้านเลขที่ ถนน ตำบล อำเภอ จังหวัด รหัสไปรษณีย์)"
              value={address}
              onChangeText={setAddress}
              placeholder="กรอกที่อยู่ให้ครบถ้วน"
              multiline
            />
            <Button
              title={`ยืนยันสั่งซื้อ · ฿${total.toLocaleString('th-TH')}`}
              onPress={checkout}
              loading={submitting}
              gold
              icon="checkmark-circle-outline"
            />
          </Card>
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  itemCard: { padding: 12 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumbWrap: {
    width: 68,
    height: 68,
    borderRadius: 12,
    backgroundColor: '#F3ECE2',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line
  },
  thumb: { width: '100%', height: '100%' },
  itemName: { fontSize: 14, fontWeight: '700', color: colors.ink },
  unitPrice: { fontSize: 12, color: colors.muted, marginTop: 2 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  stepBtn: {
    width: 26,
    height: 26,
    borderRadius: 8,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center'
  },
  qtyVal: { fontSize: 14, fontWeight: '800', color: colors.ink, minWidth: 18, textAlign: 'center' },
  subtotal: { fontSize: 15, fontWeight: '800', color: colors.gold },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  summaryLabel: { fontSize: 13, color: colors.muted },
  summaryValue: { fontSize: 13, fontWeight: '700', color: colors.ink },
  divider: { height: 1, backgroundColor: colors.line, marginVertical: 10 },
  totalLabel: { fontSize: 16, fontWeight: '800', color: colors.ink },
  totalValue: { fontSize: 20, fontWeight: '900', color: colors.gold }
});
