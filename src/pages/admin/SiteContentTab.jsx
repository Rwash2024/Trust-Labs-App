import { useEffect, useState } from 'react'
import { adminGetSiteSettings, adminSaveSiteSettings } from '../../lib/admin'
import { normalizeDigits } from '../../lib/phone'
import ImageUploadField from '../../components/admin/ImageUploadField'

// Same values the website shows today, used until the first save.
const defaults = {
  hero_title: 'معمل تثق به، ونتيجة تطمئن عليها',
  hero_subtitle: 'خبرة أكثر من 30 عامًا في التحاليل الطبية. احجز تحصيل منزلي أو موعد في أقرب فرع، وتابع نتيجتك أونلاين خطوة بخطوة.',
  hero_button: 'احجز تحليل الآن',
  hero_image_url: null,
  hotline: '16183',
  whatsapp: '201277610492',
  contact_phones: ['01277610492'],
  email: '',
}

const digits = (v) => normalizeDigits(v || '').replace(/\D/g, '')

// One message per wrong field, so the admin knows exactly what to fix.
function siteSettingsError(s) {
  if (!/^\d{3,11}$/.test(s.hotline || '')) return 'الخط الساخن لازم يكون أرقام بس (زي 16183)'
  if (!/^20\d{10}$/.test(s.whatsapp || '')) return 'رقم الواتساب لازم يبدأ بـ 20 وبعده الرقم من غير الصفر (زي 201277610492)'
  const bad = (s.contact_phones || []).find((p) => p && !/^\d{5,15}$/.test(p))
  if (bad) return `رقم التواصل ${bad} مش مظبوط`
  return ''
}

export default function SiteContentTab() {
  const [s, setS] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedAt, setSavedAt] = useState(null)

  useEffect(() => {
    adminGetSiteSettings()
      .then((data) => setS({ ...defaults, ...(data || {}), contact_phones: data?.contact_phones?.length ? data.contact_phones : defaults.contact_phones }))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const update = (field, value) => setS({ ...s, [field]: value })
  const updatePhone = (i, value) => update('contact_phones', s.contact_phones.map((p, k) => (k === i ? digits(value) : p)))

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSavedAt(null)
    const problem = siteSettingsError(s)
    if (problem) return setError(problem)
    setSaving(true)
    try {
      await adminSaveSiteSettings(s)
      setSavedAt(new Date())
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading || !s) return <p className="admin-loading">جاري التحميل...</p>

  return (
    <div>
      <div className="admin-toolbar">
        <h2>محتوى الموقع</h2>
      </div>
      <p className="admin-form__hint">أي تعديل هنا بيظهر في الموقع والتطبيق أول ما حد يفتح الصفحة.</p>

      {error && <p className="admin-error">{error}</p>}
      {savedAt && <p className="admin-success">تم الحفظ بنجاح</p>}

      <form className="admin-form" onSubmit={handleSave}>
        <h3>بانر الصفحة الرئيسية</h3>
        <label>
          <span>العنوان الكبير</span>
          <input required value={s.hero_title || ''} onChange={(e) => update('hero_title', e.target.value)} />
        </label>
        <label>
          <span>الكلام اللي تحت العنوان</span>
          <textarea rows={3} required value={s.hero_subtitle || ''} onChange={(e) => update('hero_subtitle', e.target.value)} />
        </label>
        <label>
          <span>كلام زرار الحجز</span>
          <input required value={s.hero_button || ''} onChange={(e) => update('hero_button', e.target.value)} />
        </label>
        <ImageUploadField
          label="صورة البانر (اختياري: لو فاضية مفيش صورة)"
          folder="site-hero"
          value={s.hero_image_url}
          onChange={(url) => update('hero_image_url', url)}
          targetWidth={1600}
          targetHeight={500}
          ratioTolerance={1.2}
          minWidth={800}
        />
        {s.hero_image_url && (
          <div className="admin-form__actions">
            <button type="button" className="admin-btn admin-btn--sm admin-btn--danger" onClick={() => update('hero_image_url', null)}>
              شيل صورة البانر
            </button>
          </div>
        )}

        <h3>أرقام التواصل</h3>
        <div className="admin-form__row">
          <label>
            <span>الخط الساخن</span>
            <input required dir="ltr" inputMode="numeric" value={s.hotline || ''} onChange={(e) => update('hotline', digits(e.target.value))} />
          </label>
          <label>
            <span>رقم الواتساب (يبدأ بـ 20)</span>
            <input required dir="ltr" inputMode="numeric" value={s.whatsapp || ''} onChange={(e) => update('whatsapp', digits(e.target.value))} />
          </label>
        </div>
        {s.contact_phones.map((p, i) => (
          <div className="admin-form__row" key={i}>
            <label>
              <span>رقم تواصل {i + 1}</span>
              <input dir="ltr" inputMode="numeric" value={p} onChange={(e) => updatePhone(i, e.target.value)} />
            </label>
            <div className="admin-form__actions">
              <button type="button" className="admin-btn admin-btn--sm admin-btn--danger" onClick={() => update('contact_phones', s.contact_phones.filter((_, k) => k !== i))}>
                حذف
              </button>
            </div>
          </div>
        ))}
        <div className="admin-form__actions">
          <button type="button" className="admin-btn admin-btn--sm" onClick={() => update('contact_phones', [...s.contact_phones, ''])}>
            + رقم تواصل
          </button>
        </div>
        <label>
          <span>الإيميل (اختياري)</span>
          <input type="email" dir="ltr" value={s.email || ''} onChange={(e) => update('email', e.target.value)} />
        </label>
        <p className="admin-form__hint">رقم كل فرع ولينك الخريطة بتاعه بيتعدلوا من تبويب الفروع.</p>

        <div className="admin-form__actions">
          <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
            {saving ? 'جاري الحفظ...' : 'حفظ كل التعديلات'}
          </button>
        </div>
      </form>
    </div>
  )
}
