import React from 'react'

// ─── 数値入力フィールド ─────────────────────────────────────────────────────
// type="text" で受け取り、inputmode="numeric" でスマホ数字キーを出す。
// value=0 のとき空欄表示し、途中入力（"1234" 打ち込み中）を妨げない。

type NumProps = {
  label: string
  value: number          // 親が持つ数値
  onChange: (n: number) => void
  placeholder?: string
}

export function NumField({ label, value, onChange, placeholder = '0' }: NumProps) {
  // ローカルのテキスト状態で管理
  const [text, setText] = React.useState<string>(value === 0 ? '' : String(value))

  // 親のvalueが外から変わったときに同期（月切り替えなど）
  React.useEffect(() => {
    setText(value === 0 ? '' : String(value))
  }, [value])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value
    // 数字・小数点・マイナスのみ許可
    if (raw !== '' && !/^-?\d*\.?\d*$/.test(raw)) return
    setText(raw)
    const n = parseFloat(raw)
    onChange(isNaN(n) ? 0 : n)
  }

  function handleBlur() {
    // blur時に正規化（空欄→0、不完全な小数→補完）
    const n = parseFloat(text)
    if (isNaN(n) || text === '') {
      setText('')
      onChange(0)
    } else {
      setText(String(n))
      onChange(n)
    }
  }

  return (
    <div className="form-group">
      <label>{label}</label>
      <input
        type="text"
        inputMode="numeric"
        value={text}
        placeholder={placeholder}
        onChange={handleChange}
        onBlur={handleBlur}
      />
    </div>
  )
}

// ─── テキスト・日付・テキストエリア ─────────────────────────────────────────

type TextProps = {
  label: string
  value: string
  onChange: (v: string) => void
  type?: 'text' | 'date'
  placeholder?: string
  rows?: number
}

export function FormField({ label, value, onChange, type = 'text', placeholder, rows }: TextProps) {
  return (
    <div className="form-group">
      <label>{label}</label>
      {rows ? (
        <textarea
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={e => onChange(e.target.value)}
          style={{ resize: 'vertical' }}
        />
      ) : (
        <input
          type={type}
          value={value}
          placeholder={placeholder ?? ''}
          onChange={e => onChange(e.target.value)}
        />
      )}
    </div>
  )
}

// ─── セレクトボックス ────────────────────────────────────────────────────────

type SelectProps = {
  label: string
  value: string
  onChange: (v: string) => void
  options: readonly string[]
}

export function SelectField({ label, value, onChange, options }: SelectProps) {
  return (
    <div className="form-group">
      <label>{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)}>
        {options.map(o => <option key={o}>{o}</option>)}
      </select>
    </div>
  )
}
