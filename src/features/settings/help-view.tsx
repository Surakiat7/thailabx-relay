'use client'

import Link from 'next/link'
import { PageHeader, Panel } from '@/components/shared/page'
import { routes } from '@/config/routes'
import { useWorkspace } from '@/state/workspace-provider'

const guides = [
  {
    title: 'ย้ายงานจาก Claude Personal ไป Claude Work',
    href: routes.overview,
    action: 'เปิด Overview',
    steps: [
      'เปิดงานที่ต้องการจาก Recent artifacts แล้วกด Handoff',
      'ตรวจว่าช่อง To เป็น Claude · Work',
      'เลือกโน้ตที่จำเป็นและเขียนงานถัดไป',
      'อ่านตัวอย่าง แล้วกด Simulate handoff',
    ],
  },
  {
    title: 'ลองใช้ Factory',
    href: routes.factories,
    action: 'เปิด Factory Studio',
    steps: [
      'Coding: กด Run demo แล้วตรวจงานก่อนบันทึกร่าง Pull request',
      'Video Content: แก้คำบรรยาย เลื่อนเส้นเวลา แล้วอนุมัติสคริปต์และวิดีโอ',
      'Research: รวบรวมแหล่งข้อมูลสมมติและตรวจรายงาน',
    ],
  },
  {
    title: 'สร้าง Factory ของคุณเอง',
    href: routes.newFactory,
    action: 'สร้าง Factory',
    steps: [
      'ตั้งชื่อและเลือก Blank',
      'เพิ่ม widget ใน Edit layout',
      'เพิ่มและเชื่อมขั้นตอนใน Workflow แล้วกด Save draft',
      'เขียนโจทย์และตรวจโมเดลใน Settings แล้วกด Run demo',
    ],
  },
]

export function HelpView() {
  const { isDemo } = useWorkspace()
  return (
    <>
      <PageHeader title="Help & guides" description="เริ่มใช้งาน Relay ในโหมดสาธิต" />
      <div lang="th" className="grid gap-5 wide:grid-cols-3">
        {guides.map((guide) => (
          <Panel key={guide.title} title={guide.title}>
            <ol className="grid list-decimal gap-2 pl-5 leading-relaxed">
              {guide.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <Link
              href={guide.href}
              className="mt-4 inline-block font-medium text-primary hover:underline"
            >
              {guide.action}
            </Link>
          </Panel>
        ))}
      </div>
      <Panel title="สิ่งที่เป็นการจำลอง">
        <p lang="th" className="leading-relaxed">
          โมเดล เครื่องมือ MCP วิดีโอ เสียง และอีเมล เป็นการจำลองทั้งหมด{' '}
          {isDemo
            ? 'การเข้าสู่ระบบก็เป็นการจำลอง ข้อมูลไม่ออกจากเบราว์เซอร์ และจะกลับเป็นค่าเริ่มต้นเมื่อรีเฟรชหน้า'
            : 'ส่วนการเข้าสู่ระบบและข้อมูลที่คุณเพิ่มเป็นของจริง และบันทึกไว้ใน workspace ส่วนตัวของคุณ'}
        </p>
      </Panel>
    </>
  )
}
