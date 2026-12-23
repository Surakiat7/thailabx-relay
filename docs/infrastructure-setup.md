# สถานะบริการภายนอก

ตรวจล่าสุด 23 ธันวาคม 2026 เดโมไม่ใช้บริการเหล่านี้

| บริการ         | สถานะ        | รายละเอียด                                                    |
| ------------- | ------------ | ------------------------------------------------------------ |
| Supabase      | สร้างแล้ว      | โปรเจกต์ `thailabx-relay` แผน Free ภูมิภาค Singapore ยังไม่มีตาราง |
| Supabase Auth | ตั้ง URL แล้ว   | Google provider ยังปิดอยู่                                       |
| Google OAuth  | ยังไม่ได้สร้าง   | บัญชี Google Cloud ต้องเปิดการยืนยันตัวตนสองขั้นตอนก่อน                |
| Resend        | เพิ่มโดเมนแล้ว  | `notify.thailabx.com` รอการยืนยัน ยังไม่มี API key                |
| Hostinger DNS | เพิ่มระเบียนแล้ว | 3 รายการสำหรับ Resend ระเบียนเดิมไม่ถูกแก้                         |

## URL ที่ตั้งไว้

- Site URL: `http://localhost:3000`
- Redirect: `http://localhost:3000/auth/callback`
- Redirect: `https://relay.thailabx.com/auth/callback`
- Google OAuth callback: `https://didqtummscfcfvriobew.supabase.co/auth/v1/callback`

## ระเบียน DNS

| ชนิด   | ชื่อ                         | ค่า                           |
| ----- | -------------------------- | ---------------------------- |
| TXT   | `resend._domainkey.notify` | กุญแจ DKIM จากหน้า Resend      |
| CNAME | `rsend.notify`             | `rsend-apne1.forge.rmta.net` |
| CNAME | `send.notify`              | `send.forge.rmta.net`        |

## สิ่งที่ต้องทำต่อ

1. เปิดการยืนยันตัวตนสองขั้นตอนของบัญชี Google แล้วสร้าง OAuth client แบบ Web application
2. ใส่ Client ID และ Secret ในหน้า Supabase Auth
3. ตรวจว่า `notify.thailabx.com` ขึ้นเป็น Verified
4. สร้าง Resend key ชื่อ `thailabx-relay-notifications` แบบ Sending access และจำกัดเฉพาะ `notify.thailabx.com`
5. เก็บค่าลับไว้ใน `.env.local` หรือ secret ของเซิร์ฟเวอร์ ห้าม commit
