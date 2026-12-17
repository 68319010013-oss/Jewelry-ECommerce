import React, { useState } from 'react';
import { Alert, Text, Image, View, StyleSheet, Platform } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { Screen, Heading, Card, Badge, colors } from '../components/Screen';
import { Button } from '../components/Controls';

export default function Payment() {
  const { orderId, total, orderNo } = useLocalSearchParams<{
    orderId: string;
    total?: string;
    orderNo?: string;
  }>();
  const [image, setImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);

  async function choose() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return Alert.alert('ต้องอนุญาต', 'กรุณาอนุญาตให้แอปเข้าถึงคลังรูปภาพเพื่อเลือกสลิป');
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85
    });
    if (!result.canceled && result.assets[0]) {
      setImage(result.assets[0]);
    }
  }

  async function send() {
    if (!image) {
      return Alert.alert('กรุณาแนบสลิป', 'เลือกรูปภาพหลักฐานการโอนเงินก่อนส่ง');
    }

    setBusy(true);
    try {
      const form = new FormData();
      form.append('order_id', String(orderId));

      const mime = image.mimeType || 'image/jpeg';
      const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
      const fileName = image.fileName || `payment-slip.${ext}`;

      if (Platform.OS === 'web') {
        const res = await fetch(image.uri);
        const blob = await res.blob();
        form.append('slip', blob, fileName);
      } else {
        form.append('slip', {
          uri: image.uri,
          name: fileName,
          type: mime
        } as any);
      }

      await api('/payments', { method: 'POST', body: form });
      Alert.alert('ส่งสลิปเรียบร้อย', 'เจ้าหน้าที่จะตรวจสอบการชำระเงินของคุณโดยเร็วที่สุด', [
        { text: 'ตกลง', onPress: () => router.replace('/orders') }
      ]);
    } catch (e: any) {
      Alert.alert('อัปโหลดไม่สำเร็จ', e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Heading sub={orderNo ? `เลขที่คำสั่งซื้อ ${orderNo}` : `คำสั่งซื้อ #${orderId}`}>
        แจ้งชำระเงิน
      </Heading>

      <Card style={s.bankCard}>
        <View style={s.bankHead}>
          <Badge label="โอนผ่านธนาคาร / PromptPay" tone="gold" />
          {total ? (
            <Text style={s.amount}>฿{Number(total).toLocaleString('th-TH')}</Text>
          ) : null}
        </View>
        <View style={s.bankRow}>
          <Ionicons name="business-outline" size={18} color={colors.gold} />
          <View style={{ flex: 1 }}>
            <Text style={s.bankName}>ธนาคารกสิกรไทย (KBANK)</Text>
            <Text style={s.accNo}>เลขที่บัญชี: 099-8-76543-2</Text>
            <Text style={s.accName}>ชื่อบัญชี: บจก. ลูมิแยร์ จิวเวลรี่ บูทีค</Text>
          </View>
        </View>
        <Text style={s.hint}>
          รองรับไฟล์ภาพ JPG, PNG หรือ WEBP ขนาดไม่เกิน 5MB (เก็บสลิปเป็นความลับเฉพาะคุณและผู้ดูแล)
        </Text>
      </Card>

      <Button
        title={image ? 'เปลี่ยนรูปสลิปใหม่' : 'เลือกรูปสลิปการโอนเงิน'}
        onPress={choose}
        secondary
        icon="image-outline"
      />

      {image ? (
        <Card style={{ marginVertical: 12, padding: 10 }}>
          <Image source={{ uri: image.uri }} style={s.preview} />
        </Card>
      ) : null}

      <Button
        title="ส่งหลักฐานการชำระเงิน"
        onPress={send}
        loading={busy}
        disabled={!image}
        gold
        icon="cloud-upload-outline"
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  bankCard: { marginBottom: 16, backgroundColor: colors.surface },
  bankHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  amount: { fontSize: 20, fontWeight: '900', color: colors.gold },
  bankRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder
  },
  bankName: { fontSize: 14, fontWeight: '800', color: colors.ink },
  accNo: { fontSize: 15, fontWeight: '900', color: colors.gold, marginTop: 3 },
  accName: { fontSize: 12, color: colors.muted, marginTop: 2 },
  hint: { fontSize: 12, color: colors.muted, marginTop: 12, lineHeight: 18 },
  preview: { width: '100%', height: 320, borderRadius: 12, resizeMode: 'contain' }
});
