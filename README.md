# Relay by thailabx

พื้นที่ทำงาน AI ส่วนตัว สำหรับสลับบัญชี ส่งงานต่อ และสร้าง workflow ของตัวเอง

> รุ่นนี้เป็นเดโมแบบโต้ตอบได้ โมเดล เครื่องมือ MCP อีเมล วิดีโอ และการเข้าสู่ระบบเป็นการจำลองทั้งหมด แอปไม่เรียกบริการภายนอก และรีเฟรชหน้าแล้วข้อมูลจะกลับเป็นค่าเริ่มต้น

เว็บไซต์เดโม: <https://relay.thailabx.com>

## เริ่มใช้งาน

ต้องมี Node.js 24 และ pnpm 11 ไม่ต้องมีไฟล์ `.env`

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
```

`pnpm test:e2e` ใช้ผลจาก `pnpm build` ล่าสุด จึงต้อง build ก่อน

## โค้ดอยู่ที่ไหน

| ที่อยู่                | หน้าที่                                  |
| ------------------ | ------------------------------------- |
| `src/domain`       | กฎของระบบ ไม่ขึ้นกับ React                |
| `src/state`        | คำสั่งที่เปลี่ยนข้อมูล และ store ในหน่วยความจำ |
| `src/data/demo`    | ข้อมูลตัวอย่างและตัวจำลองบริการ             |
| `src/features`     | หน้าจอแต่ละส่วน                          |
| `src/components`   | ส่วนประกอบที่ใช้ร่วมกัน                     |
| `public/relay.svg` | โลโก้ต้นฉบับ ห้ามแก้หรือจัดรูปแบบ             |

## เอกสาร

- [โครงสร้างระบบ](docs/architecture.md)
- [การเชื่อมต่อบริการจริงในอนาคต](docs/integrations.md)
- [สถานะบริการภายนอก](docs/infrastructure-setup.md)
- [ตัวแปรสภาพแวดล้อม](docs/environment.th.md)
- [ข้อกำหนดฉบับเต็ม](docs/thailabx-relay-full-prompt-v4.md)

ห้าม commit ไฟล์ `.env*` ยกเว้น `.env.example`
