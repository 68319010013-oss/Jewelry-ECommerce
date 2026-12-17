import React, { useEffect, useState } from 'react';
import { View, Text, Image, Alert, StyleSheet, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, getUser, imageUrl } from '../../services/api';
import { Product } from '../../types';
import { Screen, Card, Badge, Loading, colors } from '../../components/Screen';
import { Button } from '../../components/Controls';

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [p, setP] = useState<Product | null>(null);
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<any>(`/products/${id}`)
      .then((r) => setP(r.data))
      .catch((e) => Alert.alert('ผิดพลาด', e.message));
  }, [id]);

  async function add() {
    if (!p) return;
    const user = await getUser();
    if (!user) {
      Alert.alert('กรุณาเข้าสู่ระบบ', 'เข้าสู่ระบบก่อนเพิ่มสินค้าลงตะกร้า', [
        { text: 'ยกเลิก', style: 'cancel' },
        { text: 'เข้าสู่ระบบ', onPress: () => router.push('/login') }
      ]);
      return;
    }

    setBusy(true);
    try {
      await api('/cart', {
        method: 'POST',
        body: JSON.stringify({ product_id: Number(id), quantity: qty })
      });
      Alert.alert('เพิ่มลงตะกร้าแล้ว', `${p.name} (${qty} ชิ้น)`, [
        { text: 'เลือกซื้อต่อ', style: 'cancel' },
        { text: 'ไปที่ตะกร้า', onPress: () => router.push('/cart') }
      ]);
    } catch (e: any) {
      Alert.alert('ไม่สำเร็จ', e.message);
    } finally {
      setBusy(false);
    }
  }

  if (!p) {
    return (
      <Screen>
        <Loading label="กำลังโหลดรายละเอียดสินค้า..." />
      </Screen>
    );
  }

  const outOfStock = p.stock <= 0;
  const imgUri = imageUrl(p.image_path);

  return (
    <Screen>
      <View style={s.photoFrame}>
        {imgUri ? (
          <Image source={{ uri: imgUri }} style={s.photo} resizeMode="cover" />
        ) : (
          <View style={s.blank}>
            <Ionicons name="diamond-outline" size={64} color={colors.gold} />
          </View>
        )}
      </View>

      <View style={s.metaRow}>
        <Badge label={p.category || 'Jewelry Collection'} tone="gold" />
        <Badge
          label={outOfStock ? 'สินค้าหมดชั่วคราว' : `พร้อมส่ง ${p.stock} ชิ้น`}
          tone={outOfStock ? 'red' : p.stock <= 10 ? 'amber' : 'green'}
        />
      </View>

      <Text style={s.title}>{p.name}</Text>
      <Text style={s.price}>฿{Number(p.price).toLocaleString('th-TH')}</Text>

      <Card style={{ marginTop: 16, marginBottom: 16 }}>
        <Text style={s.sectionLabel}>รายละเอียดชิ้นงาน</Text>
        <Text style={s.desc}>
          {p.description || 'เครื่องประดับดีไซน์สวยงาม ผลิตอย่างประณีต เหมาะสำหรับทุกโอกาสพิเศษ'}
        </Text>
        <View style={s.assuranceList}>
          <View style={s.assuranceItem}>
            <Ionicons name="checkmark-circle-outline" size={16} color={colors.green} />
            <Text style={s.assuranceText}>แพ็กเกจกล่องกำมะหยี่พร้อมถุงของขวัญ LUMIÈRE</Text>
          </View>
          <View style={s.assuranceItem}>
            <Ionicons name="shield-checkmark-outline" size={16} color={colors.gold} />
            <Text style={s.assuranceText}>รับประกันตัวเรือนและบริการทำความสะอาดฟรี 1 ปี</Text>
          </View>
        </View>
      </Card>

      {!outOfStock ? (
        <Card style={{ marginBottom: 16 }}>
          <View style={s.qtyRow}>
            <Text style={s.sectionLabel}>จำนวนที่ต้องการ</Text>
            <View style={s.stepper}>
              <TouchableOpacity
                onPress={() => setQty((q) => Math.max(1, q - 1))}
                style={s.stepBtn}
              >
                <Ionicons name="remove" size={18} color={colors.ink} />
              </TouchableOpacity>
              <Text style={s.qtyText}>{qty}</Text>
              <TouchableOpacity
                onPress={() => setQty((q) => Math.min(p.stock, 99, q + 1))}
                style={s.stepBtn}
              >
                <Ionicons name="add" size={18} color={colors.ink} />
              </TouchableOpacity>
            </View>
          </View>
        </Card>
      ) : null}

      <Button
        title={
          outOfStock
            ? 'สินค้าหมดชั่วคราว'
            : `เพิ่มลงตะกร้า · ฿${(Number(p.price) * qty).toLocaleString('th-TH')}`
        }
        onPress={add}
        disabled={outOfStock}
        loading={busy}
        icon="bag-add-outline"
      />
      <Button
        title="เปิดตะกร้าสินค้า"
        secondary
        onPress={() => router.push('/cart')}
        icon="bag-handle-outline"
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  photoFrame: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#F3ECE2',
    borderWidth: 1,
    borderColor: colors.line,
    marginBottom: 16
  },
  photo: { width: '100%', height: '100%' },
  blank: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  title: { fontSize: 23, fontWeight: '800', color: colors.ink, lineHeight: 30 },
  price: { fontSize: 26, fontWeight: '900', color: colors.gold, marginTop: 6 },
  sectionLabel: { fontSize: 14, fontWeight: '800', color: colors.ink },
  desc: { fontSize: 14, lineHeight: 22, color: colors.muted, marginTop: 8 },
  assuranceList: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    gap: 8
  },
  assuranceItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  assuranceText: { fontSize: 12, color: colors.ink, flex: 1 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center'
  },
  qtyText: { fontSize: 16, fontWeight: '800', color: colors.ink, minWidth: 24, textAlign: 'center' }
});
