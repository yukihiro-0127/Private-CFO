import React from 'react'

type Props = {
  label: string
  value: string | number
  onChange: (v: string) => void
  type?: 'number' | 'text' | 'date'
  placeholder?: string
  rows?: number
}

export function FormField({ label, value, onChange, type = 'number', placeholder, rows }: Props) {
  return (
    <div className="form-group">
      <label>{label}</label>
      {rows ? (
        <textarea
          rows={rows}
          value={value}
          onChange={e => onChange(e.target.value)}
          style={{ resize: 'vertical' }}
        />
      ) : (
        <input
          type={type}
          value={value}
          placeholder={placeholder ?? (type === 'number' ? '0' : '')}
          onChange={e => onChange(e.target.value)}
        />
      )}
    </div>
  )
}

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
