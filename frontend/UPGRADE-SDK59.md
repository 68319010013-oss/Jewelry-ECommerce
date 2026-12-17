# อัปเกรด Jewelry E-Commerce เป็น Expo SDK 59

โปรเจกต์กำหนดเป้าหมาย Expo SDK 59 ใน `package.json` แล้ว แต่การเปลี่ยนเลขเวอร์ชันอย่างเดียว **ยังไม่ถือว่าอัปเกรดเสร็จ** ต้องติดตั้งแพ็กเกจและตรวจสอบความเข้ากันได้จาก Expo SDK 59 ด้วย

## ขั้นตอนบน Windows (PowerShell / VS Code Terminal)

เปิด Terminal ในโฟลเดอร์ `frontend` แล้วรันทีละคำสั่ง:

```powershell
npm install
npx expo install --fix
npx expo-doctor
npx tsc --noEmit
npx expo start -c
```

`npx expo install --fix` จะปรับเวอร์ชันแพ็กเกจ Expo/native ที่ติดตั้งอยู่ให้ตรงกับ SDK ที่ลงไว้ หากคำสั่งแจ้งว่าแพ็กเกจบางตัวไม่รองรับ ให้เก็บข้อความ Error ไว้เพื่อแก้เป็นรายตัว

## ข้อจำกัดที่ต้องทราบ

- ต้องเชื่อมต่ออินเทอร์เน็ตและ SDK 59 ต้องเผยแพร่บน npm registry ที่เครื่องใช้งานก่อน `npm install` จึงจะสำเร็จ
- Expo Go SDK 58 ที่ปรากฏในภาพ Error เดิมไม่สามารถเปิดโปรเจกต์ SDK 59 ได้ ต้องใช้ Expo Go SDK 59 หรือ Development Build ที่ตรงกับ SDK 59
- ไม่ได้เปลี่ยน Backend, MariaDB หรือ schema ฐานข้อมูล
- ก่อนทดสอบ API ให้ตั้งค่า `EXPO_PUBLIC_API_URL` ใน `frontend/.env` เป็น IP ของคอมพิวเตอร์ เช่น `http://192.168.1.10:4000/api`

## หาก npm แจ้งว่าไม่พบ expo@~59.0.0

ตรวจสอบ registry และการเผยแพร่แพ็กเกจด้วย:

```powershell
npm config get registry
npm view expo@59 version
```

อย่าลด SDK หรือเปลี่ยนเลขเวอร์ชัน native packages แบบเดาสุ่ม ให้ใช้ผลจาก registry และ `expo install --fix` เป็นหลัก
