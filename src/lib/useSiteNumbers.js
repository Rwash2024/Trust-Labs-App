import { useEffect, useState } from 'react'
import brand from '../brand'
import { supabase } from './supabase'
import { loadSiteNumbers, pickNumbers } from './siteNumbers'

// One request per page load, shared by every component that shows a number.
let pending = null

export default function useSiteNumbers() {
  const [numbers, setNumbers] = useState(() => pickNumbers(null, brand))
  useEffect(() => {
    let alive = true
    pending = pending || loadSiteNumbers(supabase, brand)
    pending.then((n) => alive && setNumbers(n))
    return () => { alive = false }
  }, [])
  return numbers
}
