import { useMemo, useState, type KeyboardEvent } from 'react'

interface AutocompleteProps {
  value: string
  onChange: (value: string) => void
  options: string[]
  placeholder?: string
  required?: boolean
}

const MAX_SUGGESTIONS = 8

export function Autocomplete({
  value,
  onChange,
  options,
  placeholder,
  required,
}: AutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)

  const suggestions = useMemo(() => {
    const query = value.trim().toLowerCase()
    const matches = query
      ? options.filter((option) => option.toLowerCase().includes(query))
      : options
    return matches.slice(0, MAX_SUGGESTIONS)
  }, [options, value])

  function selectSuggestion(suggestion: string) {
    onChange(suggestion)
    setIsOpen(false)
    setHighlightedIndex(-1)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!isOpen || suggestions.length === 0) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setHighlightedIndex((prev) => Math.min(prev + 1, suggestions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlightedIndex((prev) => Math.max(prev - 1, 0))
    } else if (event.key === 'Enter' && highlightedIndex >= 0) {
      event.preventDefault()
      selectSuggestion(suggestions[highlightedIndex])
    } else if (event.key === 'Escape') {
      setIsOpen(false)
      setHighlightedIndex(-1)
    }
  }

  return (
    <div className="relative">
      <input
        required={required}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value)
          setIsOpen(true)
          setHighlightedIndex(-1)
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        onKeyDown={handleKeyDown}
        className="mt-1 w-full rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
      />
      {isOpen && suggestions.length > 0 && (
        <ul className="absolute z-10 mt-1 w-full max-h-48 overflow-y-auto rounded border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion}
              // preventDefault keeps the input focused so this fires instead of
              // the input's onBlur closing the list first.
              onMouseDown={(e) => {
                e.preventDefault()
                selectSuggestion(suggestion)
              }}
              className={`cursor-pointer px-2 py-1 text-sm dark:text-gray-100 ${
                index === highlightedIndex
                  ? 'bg-blue-50 dark:bg-blue-900/40'
                  : 'hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              {suggestion}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
