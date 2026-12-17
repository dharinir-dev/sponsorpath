'use client'

import { useEffect, useState } from 'react'
import { createClient } from '../../lib/supabase/client'

export default function TestConnection() {
  const [status, setStatus] = useState('Checking connection...')

  useEffect(() => {
    async function checkConnection() {
      const supabase = createClient()

      const { error } = await supabase
        .from('profiles')
        .select('id')
        .limit(1)

      if (error && error.code !== '42P01') {
        setStatus(`Connection error: ${error.message}`)
      } else {
        setStatus('Supabase connection successful!')
      }
    }

    checkConnection()
  }, [])

  return (
    <main className="min-h-screen flex items-center justify-center">
      <h1 className="text-2xl font-bold">{status}</h1>
    </main>
  )
}