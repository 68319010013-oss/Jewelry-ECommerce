แอป React Native + Expo Router ใช้ TypeScript และเชื่อมต่อ Backend ผ่าน REST API

## Expo SDK 59
ดูขั้นตอนติดตั้งและตรวจสอบ Dependencies ที่ `UPGRADE-SDK59.md`

เริ่มต้นจากโฟลเดอร์ frontend:
```powershell
npm install
npx expo install --fix
npx expo-doctor
npx tsc --noEmit
npx expo start -c
```

ตั้งค่า API URL ใน `.env` ตาม `.env.example` ก่อนทดสอบเชื่อมต่อ Backend
