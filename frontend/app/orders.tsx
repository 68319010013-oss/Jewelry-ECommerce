import React, { useCallback, useState } from 'react';
import { View, Text, Alert, StyleSheet } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, getUser } from '../services/api';
import { Order, User } from '../types';
import { Screen, Heading, Card, Badge, Loading, EmptyState, BottomNav, colors } from '../components/Screen';
import { Button } from '../components/Controls';

const STATUS_META: Record<
  string,
  { label: string; tone: 'gold' | 'green' | 'red' | 'blue' | 'amber' | 'neutral' }
> = {
  pending_payment: { label: 'รอชำระเงิน', tone: 'amber' },
  payment_review: { label: 'รอตรวจสอบสลิป', tone: 'blue' },
  paid: { label: 'ชำระเงินแล้ว', tone: 'green' },
  shipping: { label: 'กำลังจัดส่ง', tone: 'gold' },
  completed: { label: 'จัดส่งสำเร็จ', tone: 'green' },
  cancelled: { label: 'ยกเลิกแล้ว', tone: 'red' }
};

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setBusy(true);
    try {
      const localUser = await getUser();
      if (!localUser) {
        setUser(null);
        setOrders([]);
        return;
      }
      const [meRes, ordRes] = await Promise.all([api<any>('/me'), api<any>('/orders')]);
      setUser(meRes.user);
      setOrders(ordRes.data || []);
    } catch (e: any) {
      Alert.alert('แจ้งเตือน', e.message);
    } finally {
      setBusy(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function cancelOrder(order: Order) {
    Alert.alert('ยืนยันยกเลิกคำสั่งซื้อ', `ต้องการยกเลิกคำสั่งซื้อ ${order.order_no} หรือไม่?`, [
      { text: 'ไม่ใช่', style: 'cancel' },
      {
        text: 'ยกเลิกคำสั่งซื้อ',
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/orders/${order.id}/cancel`, { method: 'POST' });
            Alert.alert('ยกเลิกแล้ว', 'คืนสต็อกสินค้าเรียบร้อยแล้ว');
            load();
          } catch (e: any) {
            Alert.alert('ไม่สำเร็จ', e.message);
          }
        }
      }
    ]);
  }

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => load(true)}
      bottomBar={<BottomNav isAdmin={user?.role === 'admin'} isLoggedIn={Boolean(user)} />}
    >
      <Heading sub="ตรวจสอบสถานะการชำระเงินและการจัดส่ง">ประวัติคำสั่งซื้อ</Heading>

      {busy ? (
        <Loading label="กำลังโหลดประวัติคำสั่งซื้อ..." />
      ) : !user ? (
        <EmptyState
          icon="lock-closed-outline"
          title="กรุณาเข้าสู่ระบบ"
          sub="เข้าสู่ระบบเพื่อดูประวัติและสถานะคำสั่งซื้อของคุณ"
          action={<Button title="เข้าสู่ระบบ" onPress={() => router.push('/login')} gold />}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon="receipt-outline"
          title="ยังไม่มีคำสั่งซื้อ"
          sub="เมื่อคุณสั่งซื้อเครื่องประดับ รายการจะปรากฏที่นี่"
          action={<Button title="เลือกชมสินค้า" onPress={() => router.replace('/')} gold />}
        />
      ) : (
        <View style={{ gap: 12 }}>
          {orders.map((o) => {
            const meta = STATUS_META[o.status] || { label: o.status, tone: 'neutral' as const };
            return (
              <Card key={o.id}>
                <View style={s.headRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.orderNo}>{o.order_no}</Text>
                    <Text style={s.dateText}>
                      {new Date(o.created_at).toLocaleString('th-TH')}
                    </Text>
                  </View>
                  <Badge label={meta.label} tone={meta.tone} />
                </View>

                <View style={s.itemsBox}>
                  {o.items?.map((it, idx) => (
                    <View key={idx} style={s.itemLine}>
                      <Text style={s.itemTitle} numberOfLines={1}>
                        • {it.product_name} × {it.quantity}
                      </Text>
                      <Text style={s.itemAmt}>
                        ฿{Number(it.line_total).toLocaleString('th-TH')}
                      </Text>
                    </View>
                  ))}
                </View>

                {o.payment_status === 'rejected' && o.payment_note ? (
                  <View style={s.noteBox}>
                    <Ionicons name="alert-circle-outline" size={16} color={colors.red} />
                    <Text style={s.noteText}>หมายเหตุ: {o.payment_note}</Text>
                  </View>
                ) : null}

                <View style={s.totalRow}>
                  <Text style={s.totalLabel}>ยอดรวม</Text>
                  <Text style={s.totalVal}>
                    ฿{Number(o.total_amount).toLocaleString('th-TH')}
                  </Text>
                </View>

                {o.status === 'pending_payment' ? (
                  <View style={{ marginTop: 8 }}>
                    <Button
                      title="แจ้งชำระเงิน / แนบสลิป"
                      onPress={() =>
                        router.push({
                          pathname: '/payment',
                          params: {
                            orderId: String(o.id),
                            total: String(o.total_amount),
                            orderNo: o.order_no
                          }
                        })
                      }
                      gold
                      icon="cloud-upload-outline"
                    />
                    <Button
                      title="ยกเลิกคำสั่งซื้อ"
                      danger
                      onPress={() => cancelOrder(o)}
                    />
                  </View>
                ) : null}
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  orderNo: { fontSize: 15, fontWeight: '800', color: colors.ink },
  dateText: { fontSize: 11, color: colors.muted, marginTop: 2 },
  itemsBox: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    gap: 5
  },
  itemLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  itemTitle: { flex: 1, fontSize: 13, color: colors.muted },
  itemAmt: { fontSize: 13, fontWeight: '700', color: colors.ink },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.redSoft,
    padding: 10,
    borderRadius: 10,
    marginTop: 10
  },
  noteText: { fontSize: 12, color: colors.red, flex: 1 },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.line
  },
  totalLabel: { fontSize: 13, fontWeight: '700', color: colors.muted },
  totalVal: { fontSize: 18, fontWeight: '900', color: colors.gold }
});
