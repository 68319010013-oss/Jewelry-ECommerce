import React, { useState } from 'react';
import { Alert, Text, View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, saveSession } from '../services/api';
import { Screen, Card, colors } from '../components/Screen';
import { Field, Button } from '../components/Controls';
import { validateEmail } from '../utils/validation';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const emailErr = submitted || email.length > 0 ? validateEmail(email) : undefined;
  const passErr = submitted && !password ? 'กรุณากรอกรหัสผ่าน' : undefined;

  async function submit() {
    setSubmitted(true);
    const eErr = validateEmail(email);
    const pErr = !password ? 'กรุณากรอกรหัสผ่าน' : undefined;
    if (eErr || pErr) {
      return Alert.alert('ข้อมูลไม่ถูกต้อง', eErr || pErr);
    }

    setBusy(true);
    try {
      const r = await api<any>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), password })
      });
      await saveSession(r.token, r.user);
      router.replace('/');
    } catch (e: any) {
      Alert.alert('เข้าสู่ระบบไม่สำเร็จ', e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <View style={s.logoBox}>
        <View style={s.logoCircle}>
          <Ionicons name="diamond-outline" size={30} color={colors.gold} />
        </View>
        <Text style={s.brand}>LUMIÈRE</Text>
        <Text style={s.sub}>ยินดีต้อนรับกลับสู่บูทีคเครื่องประดับ</Text>
      </View>

      <Card>
        <Field
          label="อีเมล"
          value={email}
          onChangeText={(v) => setEmail(v.replace(/\s/g, ''))}
          placeholder="example@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          error={emailErr}
        />
        <Field
          label="รหัสผ่าน"
          value={password}
          onChangeText={setPassword}
          placeholder="กรอกรหัสผ่านของคุณ"
          secureTextEntry
          error={passErr}
        />
        <Button title="เข้าสู่ระบบ" onPress={submit} loading={busy} gold icon="log-in-outline" />
      </Card>

      <Text onPress={() => router.push('/register')} style={s.switchLink}>
        ยังไม่มีบัญชี? <Text style={{ color: colors.gold, fontWeight: '800' }}>สมัครสมาชิกเลย</Text>
      </Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  logoBox: { alignItems: 'center', marginTop: 12, marginBottom: 24 },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  brand: { fontSize: 22, fontWeight: '900', letterSpacing: 4, color: colors.ink },
  sub: { fontSize: 13, color: colors.muted, marginTop: 4 },
  switchLink: { textAlign: 'center', marginTop: 20, fontSize: 14, color: colors.muted }
});
