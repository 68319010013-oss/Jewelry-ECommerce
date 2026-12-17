import React, { useState } from 'react';
import { Alert, Text, View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, saveSession } from '../services/api';
import { Screen, Card, colors } from '../components/Screen';
import { Field, Button } from '../components/Controls';
import {
  normalizeDigits,
  validateEmail,
  validatePasswordStrong,
  validatePhone10
} from '../utils/validation';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const nameErr =
    submitted || name.length > 0
      ? name.trim().length < 2
        ? 'กรุณากรอกชื่อ-นามสกุลอย่างน้อย 2 ตัวอักษร'
        : name.trim().length > 150
          ? 'ชื่อ-นามสกุลต้องไม่เกิน 150 ตัวอักษร'
          : undefined
      : undefined;
  const emailErr = submitted || email.length > 0 ? validateEmail(email) : undefined;
  const phoneErr = submitted || phone.length > 0 ? validatePhone10(phone) : undefined;
  const passErr = submitted || password.length > 0 ? validatePasswordStrong(password) : undefined;

  async function submit() {
    setSubmitted(true);
    const trimmedName = name.trim();
    const nErr =
      trimmedName.length < 2 || trimmedName.length > 150
        ? 'กรุณากรอกชื่อ-นามสกุล (2–150 ตัวอักษร)'
        : undefined;
    const eErr = validateEmail(email);
    const phErr = validatePhone10(phone);
    const pwErr = validatePasswordStrong(password);

    const firstErr = nErr || eErr || phErr || pwErr;
    if (firstErr) {
      return Alert.alert('ข้อมูลไม่ถูกต้อง', firstErr);
    }

    setBusy(true);
    try {
      const r = await api<any>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          full_name: trimmedName,
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password
        })
      });
      await saveSession(r.token, r.user);
      router.replace('/');
    } catch (e: any) {
      Alert.alert('สมัครสมาชิกไม่สำเร็จ', e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={s.top}>
        <View style={s.iconWrap}>
          <Ionicons name="sparkles-outline" size={26} color={colors.gold} />
        </View>
        <Text style={s.title}>สร้างบัญชีสมาชิก</Text>
        <Text style={s.sub}>เพื่อสั่งซื้อเครื่องประดับและติดตามสถานะจัดส่ง</Text>
      </View>

      <Card>
        <Field
          label="ชื่อ-นามสกุล"
          value={name}
          onChangeText={setName}
          placeholder="เช่น นลิณี วงศ์สว่าง"
          error={nameErr}
        />
        <Field
          label="อีเมล"
          value={email}
          onChangeText={(v) => setEmail(v.replace(/\s/g, ''))}
          placeholder="example@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          error={emailErr}
          helper="ต้องมีเครื่องหมาย @ และโดเมนที่ถูกต้อง"
        />
        <Field
          label="เบอร์โทรศัพท์ (ตัวเลข 10 หลัก)"
          value={phone}
          onChangeText={(v) => setPhone(normalizeDigits(v, 10))}
          placeholder="0812345678"
          keyboardType="number-pad"
          maxLength={10}
          error={phoneErr}
          helper={`กรอกแล้ว ${phone.length}/10 หลัก (เฉพาะตัวเลขเท่านั้น)`}
        />
        <Field
          label="รหัสผ่าน"
          value={password}
          onChangeText={setPassword}
          placeholder="อย่างน้อย 8 ตัว มีตัวอักษรและตัวเลข"
          secureTextEntry
          error={passErr}
        />
        <Button title="สร้างบัญชีสมาชิก" onPress={submit} loading={busy} gold icon="person-add-outline" />
      </Card>

      <Text onPress={() => router.push('/login')} style={s.switchLink}>
        มีบัญชีอยู่แล้ว? <Text style={{ color: colors.gold, fontWeight: '800' }}>เข้าสู่ระบบ</Text>
      </Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { alignItems: 'center', marginBottom: 20 },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink },
  sub: { fontSize: 13, color: colors.muted, marginTop: 4 },
  switchLink: { textAlign: 'center', marginTop: 20, fontSize: 14, color: colors.muted }
});
