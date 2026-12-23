# Relay by thailabx

พื้นที่ทำงาน AI ส่วนตัว สำหรับสลับบัญชี ส่งงานต่อ และสร้าง workflow ของตัวเอง

> มี 2 โหมด โหมดเดโมเก็บข้อมูลไว้ในเบราว์เซอร์จนกว่าจะรีเฟรช ส่วนโหมด Supabase เข้าสู่ระบบด้วย Google และบันทึกข้อมูลจริง ทั้งสองโหมดยังจำลองโมเดล เครื่องมือ MCP อีเมล และวิดีโอ

เว็บไซต์: <https://relay.thailabx.com>

## เริ่มใช้งาน

ต้องมี Node.js 24 และ pnpm 11 ถ้าไม่มีไฟล์ `.env` แอปจะเปิดในโหมดเดโม วิธีเปิดโหมด Supabase อยู่ใน[เอกสารการเชื่อมต่อ](docs/integrations.md)

```bash
pnpm install --frozen-lockfile
pnpm dev
```

เปิด <http://localhost:3000>

## ตรวจโปรเจกต์

```bash
pnpm lint
pnpm typecheck
pnpm format:check
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
pnpm test:live
```

`pnpm test:e2e` ใช้ผลจาก `pnpm build` ล่าสุด จึงต้อง build ก่อน ส่วน `pnpm test:live` ทดสอบการเข้าสู่ระบบและการบันทึกกับ Supabase จำลองในเครื่อง

## โค้ดอยู่ที่ไหน

| ที่อยู่                   | หน้าที่                                     |
| --------------------- | ---------------------------------------- |
| `src/domain`          | กฎของระบบ ไม่ขึ้นกับ React                   |
| `src/state`           | คำสั่งที่เปลี่ยนข้อมูล และ store ในหน่วยความจำ    |
| `src/data/demo`       | ข้อมูลตัวอย่างและตัวจำลองบริการ                |
| `src/server`          | เข้าสู่ระบบและโหลดข้อมูล ทำงานบนเซิร์ฟเวอร์เท่านั้น |
| `supabase/migrations` | ตารางและกฎสิทธิ์ของฐานข้อมูล                  |
| `src/features`        | หน้าจอแต่ละส่วน                             |
| `src/components`      | ส่วนประกอบที่ใช้ร่วมกัน                        |
| `public/relay.svg`    | โลโก้ต้นฉบับ ห้ามแก้หรือจัดรูปแบบ                |

## เอกสาร

- [โครงสร้างระบบ](docs/architecture.md)
- [การเชื่อมต่อบริการ](docs/integrations.md)
- [สถานะบริการภายนอก](docs/infrastructure-setup.md)
- [ตัวแปรสภาพแวดล้อม](docs/environment.th.md)
- [ข้อกำหนดฉบับเต็ม](docs/thailabx-relay-full-prompt-v4.md)

ห้าม commit ไฟล์ `.env*` ยกเว้น `.env.example`
