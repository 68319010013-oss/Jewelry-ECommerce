# Jewelry E-Commerce (Expo + Node.js + MariaDB)

โปรเจกต์แปลงจาก PHP/Android Kotlin เป็น TypeScript ทั้งระบบ

## โครงสร้าง
- `backend/` Node.js + Express + TypeScript REST API
- `frontend/` React Native + Expo Router (เปิดผ่าน Expo Go)
- `database/jewelry_shop.sql` โครงสร้างและข้อมูล MariaDB เดิม



## 1) ฐานข้อมูล
ใช้ MariaDB เดิมตามไฟล์ `database/jewelry_shop.sql`
เปิด DBeaver แล้วรัน SQL หากยังไม่มีฐานข้อมูลนี้ **คำเตือน: SQL เดิมมี DROP TABLE** หากมีข้อมูลจริงอยู่แล้ว ให้สำรองข้อมูลก่อน ห้ามรันซ้ำโดยไม่สำรอง

## 2) Backend
```bash
cd backend
npm install
```
คัดลอก `.env.example` เป็น `.env` แล้วกำหนดค่าการเชื่อมต่อ MariaDB
```bash
npm run dev
```
API จะทำงานที่ `http://localhost:4000`

## 3) Frontend / Expo Go
```bash
cd frontend
npm install
```
แก้ `frontend/.env` ให้ `EXPO_PUBLIC_API_URL` เป็น IPv4 ของคอมพิวเตอร์ เช่น `http://192.168.1.10:4000/api`
จากนั้น
```bash
npx expo start
```
ให้โทรศัพท์และคอมพิวเตอร์อยู่ Wi-Fi วงเดียวกัน แล้วสแกน QR ด้วย Expo Go
อย่าใช้ `localhost` หรือ `127.0.0.1` ในมือถือ เพราะจะชี้กลับไปที่โทรศัพท์เอง
เปิด Firewall ให้พอร์ต 4000 เข้าถึงได้ในเครือข่ายส่วนตัว

## บัญชีผู้ดูแลจาก SQL เดิม
- Email: `admin@jewelry.local`
- Password: `Admin123!`
เปลี่ยนรหัสผ่านก่อนใช้งานจริง

## หมายเหตุ
- Expo Go ติดต่อ MariaDB ไม่ได้โดยตรง แอปเรียก REST API ที่ Backend เท่านั้น
- รูปสินค้าและสลิปเก็บใน `backend/uploads/` และ API ส่ง URL กลับให้แอป
- การชำระเงินเป็นการแนบสลิปเพื่อให้ผู้ดูแลตรวจสอบ ไม่ได้ตัดเงินอัตโนมัติ
- ตัวอย่างนี้เป็น starter ที่มี flow หลักพร้อมต่อยอด ควรทดสอบและ harden ก่อน deploy จริง


## อัปเกรด Expo SDK 59
ดูคำแนะนำการติดตั้งและตรวจสอบ Dependencies ที่ `frontend/UPGRADE-SDK59.md` ต้องใช้ Expo Go SDK 59 หรือ Development Build ที่ตรงกัน
