# สถานะบริการภายนอก

ตรวจล่าสุด 23 ธันวาคม 2026 เดโมไม่ใช้บริการเหล่านี้

| บริการ         | สถานะ          | รายละเอียด                                                                                     |
| ------------- | -------------- | --------------------------------------------------------------------------------------------- |
| Supabase      | สร้างแล้ว        | โปรเจกต์ `thailabx-relay` แผน Free ภูมิภาค Singapore ยังไม่มีตาราง                                  |
| Supabase Auth | เปิด Google แล้ว | ตั้ง Site URL และ redirect URL แล้ว                                                              |
| Google OAuth  | สร้างแล้ว        | โปรเจกต์ `thailabx-relay` client `Relay Web Client` แบบ External สถานะ Testing ไม่ได้เปิด billing |
| Resend        | โดเมนยืนยันแล้ว   | `notify.thailabx.com` ภูมิภาค Tokyo ยังไม่มี API key                                               |
| Hostinger DNS | เพิ่มระเบียนแล้ว   | 3 รายการสำหรับ Resend และ 1 รายการสำหรับ Vercel ระเบียนเดิมไม่ถูกแก้                                 |
| Vercel        | ออนไลน์แล้ว      | โปรเจกต์ `thailabx-relay` แผน Hobby โหมดเดโม ไม่มีตัวแปรสภาพแวดล้อม                                |

## URL ที่ตั้งไว้

- เว็บไซต์: <https://relay.thailabx.com>
- Site URL: `http://localhost:3000`
- Redirect: `http://localhost:3000/auth/callback`
- Redirect: `https://relay.thailabx.com/auth/callback`
- Google OAuth callback: `https://didqtummscfcfvriobew.supabase.co/auth/v1/callback`

## ระเบียน DNS

| ชนิด   | ชื่อ                         | ค่า                                    |
| ----- | -------------------------- | ------------------------------------- |
| TXT   | `resend._domainkey.notify` | กุญแจ DKIM จากหน้า Resend               |
| CNAME | `rsend.notify`             | `rsend-apne1.forge.rmta.net`          |
| CNAME | `send.notify`              | `send.forge.rmta.net`                 |
| CNAME | `relay`                    | `79826d9ab0575931.vercel-dns-017.com` |

## การ deploy

ทุกครั้งที่ push ขึ้น `main` Vercel จะ build และอัปเดตเว็บไซต์ให้เอง branch อื่นจะได้ลิงก์ตัวอย่างแยก

## สิ่งที่ต้องทำต่อ

1. สร้าง Resend key ชื่อ `thailabx-relay-notifications` แบบ Sending access และจำกัดเฉพาะ `notify.thailabx.com`
2. เก็บค่าลับไว้ใน `.env.local` หรือ secret ของเซิร์ฟเวอร์ ห้าม commit
3. เขียนส่วนเชื่อมต่อ Supabase ก่อนใช้ Google login จริง หน้าเข้าสู่ระบบในแอปยังเป็นการจำลอง และยังไม่ได้ทดสอบเข้าสู่ระบบจนจบ
