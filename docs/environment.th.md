# Relay by thailabx • สิ่งที่ต้องเตรียม

## เฟสปัจจุบัน — Demo

**ใช้ค่าลับ 0 รายการ** ให้ Coding Agent สร้างโปรเจกต์ที่เปิดได้แม้ไม่มี `.env.local` แนะนำ Node.js 24 รุ่นรองรับระยะยาว และ pnpm สำหรับ repo ใหม่ ใช้อินเทอร์เน็ตเมื่อติดตั้งแพ็กเกจและเครื่องมือทดสอบครั้งแรก ไม่ต้องติดตั้ง Docker หรือตั้งค่า Supabase และ Google Cloud สำหรับ Demo

| ตัวแปรที่กำหนดสำหรับ Relay | ค่าเริ่มต้น | จำเป็นเมื่อใด |
| --- | --- | --- |
| NEXT_PUBLIC_RELAY_MODE | demo | ค่าตั้งต้นเมื่อไม่ได้กำหนด ต้องพัฒนาโหมดจริงก่อนจึงจะเปลี่ยนได้ |
| APP_ORIGIN | http://localhost:3000 | ฝั่งเซิร์ฟเวอร์ในเฟสจริง ใช้กำหนดต้นทางที่เชื่อถือได้สำหรับการกลับเข้าแอป |
| NEXT_PUBLIC_SUPABASE_URL | เว้นว่าง | เฟสจริง ใช้ Project URL ของโปรเจกต์ Supabase |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | เว้นว่าง | เฟสจริง ใช้ Publishable key ของโปรเจกต์เดียวกัน |
| EMAIL_MODE | preview | แสดงตัวอย่างใน Demo หรือเลือก off เพื่อปิดอีเมล |
| RESEND_API_KEY | เว้นว่าง | คีย์ส่งอีเมลฝั่งเซิร์ฟเวอร์เท่านั้น |
| RESEND_FROM | alerts@notify.thailabx.com | ผู้ส่งที่แนะนำ ต้องยืนยันโดเมนก่อนใช้งานจริง |
| NOTIFICATION_TO | เว้นว่าง | ผู้รับหนึ่งรายตามข้อมูลส่วนตัวของเจ้าของ |

หากต้องการสร้างไฟล์ตั้งค่าเพื่อทดลอง ให้ใช้เพียงคำสั่งที่ตรงกับเครื่อง โดยคำสั่งจะข้ามไฟล์ที่มีอยู่แล้ว

**Windows PowerShell**

```powershell
if (-not (Test-Path -LiteralPath .env.local)) {
    Copy-Item -LiteralPath .env.example -Destination .env.local
}
```

**Windows Command Prompt**

```bat
if not exist .env.local copy .env.example .env.local
```

**macOS หรือ Linux**

```bash
if [ ! -e .env.local ]; then cp .env.example .env.local; fi
```

เก็บ `.env.local` ไว้ข้าง `package.json` ที่รากโปรเจกต์ อย่าใส่ใน `src/` หากมีไฟล์เดิมให้เทียบเฉพาะชื่อคีย์และเพิ่มรายการที่ขาด เก็บไฟล์ตัวอย่างใน Git ได้โดยต้องไม่มีค่าลับ ค่าที่ขึ้นต้นด้วย `NEXT_PUBLIC_` จะอยู่ในโค้ดฝั่งเบราว์เซอร์ตอน build เมื่อเปลี่ยนค่าดังกล่าวต้อง build ใหม่

## เฟสถัดไป — เปิดเมื่อพัฒนาและตรวจระบบจริงเสร็จเท่านั้น

การเปลี่ยนข้อความ demo เป็น supabase อย่างเดียวไม่ได้สร้างระบบล็อกอินหรือฐานข้อมูล เมื่อพร้อมค่อยให้ Agent ทำระบบยืนยันตัวตน ฝั่งเซิร์ฟเวอร์ เส้นทางรับผลล็อกอิน และการตรวจสิทธิ์ก่อนเปลี่ยนโหมด

| ขั้นตอน | ค่าที่ต้องเตรียม | ตำแหน่ง |
| --- | --- | --- |
| 1 | Project URL และ Publishable key | Supabase Dashboard ของโปรเจกต์ที่เลือก แล้วตั้งตัวแปรของ Next.js สองตัวตามตาราง |
| 2 | Google OAuth Client ID และ Client Secret ชนิด Web application | สร้างใน Google Cloud แล้วใส่ใน Google provider ของ Supabase Auth |
| 3 | ต้นทางแอปในเครื่องและโดเมนจริง | ตั้ง APP_ORIGIN ให้ตรงกับแต่ละสภาพแวดล้อม ไม่ใส่ path หรือ / ท้าย URL |
| 4 | นโยบายจำกัดข้อมูลรายผู้ใช้และเจ้าของที่อนุญาต | เปิด Row Level Security ในตารางที่เปิดให้ผู้ใช้เข้าถึงและกำหนดสิทธิ์พื้นที่เก็บไฟล์ส่วนตัว ทดสอบด้วยผู้ใช้ต่างกันก่อนเปิดใช้ |

### ที่อยู่สำหรับรับผลล็อกอิน

ตัวอย่างนี้สมมติว่าใช้ Supabase แบบ Hosted ขณะที่เว็บ Next.js รันในเครื่อง

| จากระบบใด | ใส่ค่าไหน |
| --- | --- |
| Google Cloud → Authorized JavaScript origins | `http://localhost:3000` สำหรับการพัฒนา |
| Google Cloud → Authorized redirect URIs | คัดลอก Callback URL ที่แสดงใน Google provider ของ Supabase โดยทั่วไปคือ `https://<project-ref>.supabase.co/auth/v1/callback` |
| Supabase Auth → Site URL | `http://localhost:3000` สำหรับโปรเจกต์พัฒนา |
| Supabase Auth → Redirect URLs | `http://localhost:3000/auth/callback` ตามเส้นทางที่วางแผนให้ Next.js รองรับ |

เมื่อเว็บพร้อมใช้งาน ให้ตั้ง Google Authorized JavaScript origins และ Supabase Site URL เป็น `https://relay.thailabx.com` เพิ่ม `https://relay.thailabx.com/auth/callback` ใน Supabase Redirect URLs ส่วน Google Authorized redirect URIs ยังคงใช้ที่อยู่รับผลของ Supabase ตามตารางด้านบน แยกชุดพัฒนาออกจากระบบจริงและหลีกเลี่ยงการอนุญาตแบบกว้าง

## เฟสผู้ให้บริการ AI และ MCP

MCP ย่อมาจาก Model Context Protocol ใช้เชื่อมเครื่องมือกับแอป ใน Demo บันทึกเพียงชื่อโมเดล ความสามารถและสิทธิ์จำลองได้เลย ไม่ต้องสร้างคีย์

เมื่อเลือกผู้ให้บริการจริง ให้ตรวจว่าเปิดใช้ผ่านช่องทางใดได้ เตรียมเฉพาะข้อมูลที่ตัวเชื่อมต่อนั้นใช้ เช่น ชื่อโมเดล ปลายทาง และวิธีอนุญาตสิทธิ์ แยกข้อมูลลับของบริการไว้ฝั่งเซิร์ฟเวอร์ หากเป็นสิทธิ์รายบุคคลให้ใช้ระบบเก็บความลับที่แยกตามผู้ใช้ อย่าเก็บ token รายบัญชีในไฟล์ตั้งค่าที่ใช้ร่วมกัน

ห้ามใส่ Google Client Secret, Supabase secret key หรือ service role, รหัสผ่านฐานข้อมูล, คีย์ผู้ให้บริการ AI, token ของ MCP และคุกกี้ในตัวแปรที่ขึ้นต้นด้วย NEXT_PUBLIC_ โครงการตามแผนนี้ไม่ต้องใช้สิทธิ์ผู้ดูแลฐานข้อมูลในเว็บเพื่อให้ผู้ใช้ลงชื่อเข้าใช้

## ตั้งค่า Resend สำหรับส่งอีเมลแจ้งเตือน

**ตอนทำ Demo** เปิด Settings → Notifications → Preview email เพื่อดูหน้าตาและข้อความ ระบบแสดงตัวอย่างในหน่วยความจำเท่านั้น ไม่ต้องใช้คีย์ แม้ใส่คีย์ไว้ก็จะไม่ส่งจริง

| เหตุการณ์ | แจ้งในเว็บ | ค่าเริ่มต้นของอีเมลเมื่อเปิดระบบจริง |
| --- | --- | --- |
| งานล้มเหลว | เปิด | เปิด พร้อมลิงก์ไปขั้นตอนที่มีปัญหา |
| รออนุมัติ | เปิด | เปิด พร้อมลิงก์ไปตรวจงาน |
| ใช้โควตาถึง 80% หรือ 100% | เปิด | ครั้งเดียวต่อระดับและรอบโควตา หากข้ามทั้งสองระดับพร้อมกันจะแจ้งเฉพาะระดับสูงสุด |
| เซิร์ฟเวอร์ MCP ที่เคยเชื่อมต่อหลุดต่อเนื่องครบ 60 วินาที | เปิด | เปิด แจ้งครั้งเดียวจนกว่าจะกลับมาเชื่อมต่อ |
| งานเสร็จ | เปิด | ปิด เลือกเปิดราย Factory ได้ |

**เมื่อพัฒนาระบบจริงตามหัวข้อ 12 แล้ว** ให้เจ้าของระบบเตรียมค่าบนเซิร์ฟเวอร์ดังนี้

1. เพิ่มโดเมนย่อย `notify.thailabx.com` ใน [Resend Domains](https://resend.com/domains) เพื่อแยกการส่งอีเมลออกจากหน้าเว็บ แนะนำชื่อผู้ส่ง `Relay by thailabx <alerts@notify.thailabx.com>`
2. เปิดหน้าจัดการ DNS หรือระบบที่ชี้ชื่อโดเมนไปยังบริการต่าง ๆ ใน Hostinger หากใช้ Nameserver ของผู้ให้บริการอื่นให้แก้ที่ผู้ให้บริการนั้น คัดลอกเฉพาะรายการยืนยันโดเมนและรายการส่งอีเมลจาก Resend ตามชื่อ ชนิด ค่า และลำดับที่แสดงจริง รายการ SPF กำหนดผู้ส่งที่ได้รับอนุญาต และ DKIM ใช้ตรวจลายเซ็นอีเมล หลีกเลี่ยงการแก้รายการรับเมลเดิมของโดเมนหลัก ตรวจชื่อโดเมนที่ระบบเติมท้ายอัตโนมัติให้ถูกต้องก่อนบันทึก
3. รอให้ Resend ยืนยันโดเมนสำเร็จ จากนั้นสร้าง [API Key](https://resend.com/api-keys) สำหรับเรียกบริการ เลือก Sending access และจำกัดเฉพาะ `notify.thailabx.com` เก็บคีย์ในระบบเก็บค่าลับของเซิร์ฟเวอร์
4. ใส่อีเมลเจ้าของเพียงหนึ่งที่อยู่ใน NOTIFICATION_TO ตามไฟล์ส่วนตัว `.env.owner.local` ที่แนบใน ZIP ไฟล์นี้เป็นข้อมูลอ้างอิงสำหรับเจ้าของเท่านั้น ระบบจะไม่โหลดให้อัตโนมัติ ให้ตรวจว่า Git ข้ามไฟล์ด้วยคำสั่ง `git check-ignore .env.owner.local` ก่อนนำโค้ดขึ้น Repository อย่าส่งไฟล์นี้ให้ผู้อื่น
5. ตรวจการล็อกอิน สิทธิ์เจ้าของ การป้องกันส่งซ้ำ และลิงก์ปลายทางให้ครบก่อนเปิดส่งจริง ทดสอบกับตัวจำลองก่อน เมื่อเจ้าของยืนยันจึงส่งอีเมลทดสอบหนึ่งฉบับ ตรวจทั้งประวัติใน Resend และกล่องจดหมายผู้รับ หากต้องหยุดส่ง ให้ตั้ง EMAIL_MODE=off แล้วนำการตั้งค่าไปใช้ใหม่ การแจ้งเตือนในเว็บยังทำงานได้

ตัวอย่างส่วนของระบบจริงสำหรับแอปที่มีตัวเชื่อมต่อแล้ว ให้กรอกช่องว่างในระบบจัดการค่าลับของผู้ให้บริการโฮสต์ และใช้ค่าของ Supabase ที่เตรียมไว้ด้านบนด้วย

```dotenv
NEXT_PUBLIC_RELAY_MODE=supabase
APP_ORIGIN=https://relay.thailabx.com
EMAIL_MODE=resend
RESEND_API_KEY=
RESEND_FROM=alerts@notify.thailabx.com
NOTIFICATION_TO=
```

ห้ามเติมคำนำหน้า NEXT_PUBLIC_ ให้ตัวแปรอีเมลทั้งสี่ ช่องทางส่งจริงจะหยุดทำงานเมื่อไม่มีผู้รับหรือคีย์ ไม่ใช้บัญชี Google ที่ล็อกอินเป็นผู้รับโดยอัตโนมัติ การแจ้งเตือนของ Relay แยกจากอีเมลยืนยันตัวตนของ Supabase

[ส่งอีเมลจาก Next.js](https://resend.com/docs/send-with-nextjs) · [ยืนยันโดเมน](https://resend.com/docs/dashboard/domains/introduction) · [จำกัดสิทธิ์คีย์](https://resend.com/docs/dashboard/api-keys/introduction) · [ป้องกันส่งซ้ำ](https://resend.com/docs/dashboard/emails/idempotency-keys)

## เอกสารอ้างอิง

[Next.js Environment Variables](https://nextjs.org/docs/app/guides/environment-variables) · [Supabase Server Clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client) · [Supabase Google Auth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) · [MCP Architecture](https://modelcontextprotocol.io/docs/learn/architecture)
