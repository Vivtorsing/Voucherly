import { IconSearch } from './Icons'

export default function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="search-box" style={{ flex: 1, maxWidth: 360 }}>
      <IconSearch size={16} />
      <input
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  )
}
