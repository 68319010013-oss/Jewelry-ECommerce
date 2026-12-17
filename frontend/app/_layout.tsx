import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function Layout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#FAF6F0' },
          headerShadowVisible: false,
          headerTintColor: '#231B16',
          headerTitleStyle: { fontWeight: '800', fontSize: 17 },
          contentStyle: { backgroundColor: '#FAF6F0' }
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ title: 'เข้าสู่ระบบ' }} />
        <Stack.Screen name="register" options={{ title: 'สมัครสมาชิก' }} />
        <Stack.Screen name="products/[id]" options={{ title: 'รายละเอียดเครื่องประดับ' }} />
        <Stack.Screen name="cart" options={{ title: 'ตะกร้าสินค้า' }} />
        <Stack.Screen name="orders" options={{ title: 'คำสั่งซื้อของฉัน' }} />
        <Stack.Screen name="admin" options={{ title: 'จัดการร้านค้า (Admin)' }} />
        <Stack.Screen name="payment" options={{ title: 'แจ้งชำระเงินและแนบสลิป' }} />
      </Stack>
    </>
  );
}
