'use client'

import { useEffect } from 'react'

export function ClientSecurityShield() {
  useEffect(() => {
    try {
      if (window.top && window.top !== window.self) {
        window.top.location.href = 'https://d-assong.dembasolution.com'
      }
    } catch {
      window.location.href = 'https://d-assong.dembasolution.com'
    }
  }, [])

  return null
}

