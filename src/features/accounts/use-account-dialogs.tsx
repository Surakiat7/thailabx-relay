'use client'

import { useState } from 'react'
import type { AccountProfile } from '@/domain/models'
import { AccountFormDialog, type AccountFormTarget } from './account-form-dialog'
import { AccountPicker } from './account-picker'

/** The picker and form share one slot, so only one dialog is ever open. */
export function useAccountDialogs() {
  const [picker, setPicker] = useState<string | null>(null)
  const [form, setForm] = useState<AccountFormTarget | null>(null)
  const add = (providerId = 'claude') => {
    setPicker(null)
    setForm({ providerId })
  }
  return {
    pick: setPicker,
    add,
    edit: (profile: AccountProfile) => setForm({ profile }),
    dialogs: (
      <>
        {picker && (
          <AccountPicker
            providerId={picker}
            onClose={() => setPicker(null)}
            onAdd={() => add(picker)}
          />
        )}
        {form && <AccountFormDialog target={form} onClose={() => setForm(null)} />}
      </>
    ),
  }
}
