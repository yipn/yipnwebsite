import { useState } from 'react'

export function useMediaPicker(onSelect: (url: string) => void) {
  const [isOpen, setIsOpen] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)

  const openPicker = () => setIsOpen(true)
  const closePicker = () => setIsOpen(false)
  const confirmSelection = (url: string) => {
    setSelected(url)
    onSelect(url)
    setIsOpen(false)
  }

  return { isOpen, selected, openPicker, closePicker, confirmSelection }
}
