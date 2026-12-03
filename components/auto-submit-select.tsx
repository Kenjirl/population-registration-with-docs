'use client'

import type { ComponentProps } from 'react'

// Submits its form as soon as the choice changes; without JS the form's own button still submits it
export function AutoSubmitSelect(props: ComponentProps<'select'>) {
    return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />
}
