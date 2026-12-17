# อัปเกรด Jewelry E-Commerce เป็น Expo SDK 58

แพ็กเกจนี้เตรียม `frontend/package.json` ให้ใช้ Expo SDK 58 แล้ว
แต่ต้องให้ Expo CLI จัดเวอร์ชันแพ็กเกจที่ผูกกับ SDK 58 ให้ตรงกันบนเครื่องของคุณก่อน
(การจัดเวอร์ชันต้องใช้อินเทอร์เน็ต)

## 1. สำรองงานเดิม
เก็บ ZIP/โฟลเดอร์โปรเจกต์เดิมไว้ก่อน และอย่าลบ `backend/` หรือ `database/`

## 2. อัปเดต Dependencies ของ Frontend
เปิด Terminal ใน VS Code:

```bash
cd frontend
npm install
npx expo install --fix
```

ถ้า `npm install` หยุดเพราะ peer dependency conflict ให้ลอง:

```bash
npm install --legacy-peer-deps
npx expo install --fix
```

คำสั่ง `expo install --fix` จะเลือกเวอร์ชันที่ Expo SDK ปัจจุบันรองรับ
สำหรับแพ็กเกจ Expo/React Native ที่ตรวจพบใน `package.json`

## 3. ตรวจสอบแพ็กเกจและโปรเจกต์

```bash
npx expo install --check
npx expo-doctor
```

ถ้าคำสั่งรายงานปัญหา ให้เก็บข้อความ Error ทั้งหมดไว้ก่อน อย่าลบแพ็กเกจหรือแก้เลขเวอร์ชันแบบสุ่ม

## 4. เปิด Metro ใหม่

```bash
npx expo start -c
```

จากนั้นสแกน QR Code ด้วย Expo Go SDK 58 บนมือถือ
ให้คอมพิวเตอร์และมือถืออยู่ Wi-Fi เดียวกัน

## 5. ตรวจสอบ API
หาก Backend ทำงานบนคอมพิวเตอร์ ให้ตั้งค่า `frontend/.env` เป็น IPv4 ของคอมพิวเตอร์:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:4000/api
```

เปลี่ยน IP ตัวอย่างเป็น IPv4 จริงจาก `ipconfig` และอย่าใช้ `localhost` ในมือถือ

## หมายเหตุสำคัญ
- ไม่ได้เปลี่ยนโค้ดหน้าจอ/ฟังก์ชันร้านค้า, Backend หรือ SQL ในการเตรียมไฟล์นี้
- ไม่ได้สร้าง/แก้ lockfile เพราะต้องให้ npm และ Expo CLI สร้างใหม่ตามระบบและเวอร์ชัน SDK ที่ติดตั้งจริง
- การเตรียม ZIP นี้ยังไม่ใช่การยืนยันว่าทุก dependency ติดตั้งและ build ผ่านแล้ว การยืนยันขั้นสุดท้ายต้องรันคำสั่งด้านบนบนเครื่องที่มีอินเทอร์เน็ต
- ถ้าใช้ Expo Go แบบ SDK 58 ได้เฉพาะ Native modules ที่รองรับ Expo Go; หากเพิ่ม native module ภายนอกในอนาคต อาจต้องใช้ Development Build
