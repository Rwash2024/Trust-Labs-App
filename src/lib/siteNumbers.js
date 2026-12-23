// Hotline + WhatsApp from the "محتوى الموقع" admin tab (table site_settings), shared with the website.
// Any value the dashboard leaves empty (or a database without that table) keeps the brand's own number.

const filled = (v) => (typeof v === 'string' && v.trim() ? v.trim() : '')

export function pickNumbers(row, brand) {
  return {
    hotline: filled(row?.hotline) || brand.hotline,
    whatsapp: filled(row?.whatsapp) || brand.whatsapp,
  }
}

export async function loadSiteNumbers(client, brand) {
  if (!client) return pickNumbers(null, brand)
  try {
    const { data, error } = await client.from('site_settings').select('hotline,whatsapp').eq('id', 1).maybeSingle()
    return pickNumbers(error ? null : data, brand)
  } catch {
    return pickNumbers(null, brand)
  }
}
