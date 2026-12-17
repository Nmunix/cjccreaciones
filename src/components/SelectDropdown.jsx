import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

function getMenuPosition(trigger) {
  const rect = trigger.getBoundingClientRect();
  const margin = 8;
  const roomBelow = window.innerHeight - rect.bottom - margin;
  const roomAbove = rect.top - margin;
  const openAbove = roomBelow < 200 && roomAbove > roomBelow;
  const availableHeight = Math.max(96, Math.min(256, openAbove ? roomAbove : roomBelow));

  return {
    position: 'fixed',
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    top: openAbove ? 'auto' : `${rect.bottom + 6}px`,
    bottom: openAbove ? `${window.innerHeight - rect.top + 6}px` : 'auto',
    maxHeight: `${availableHeight}px`,
  };
}

export default function SelectDropdown({
  id,
  label,
  options,
  value,
  onChange,
  disabled = false,
  className = '',
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuPosition, setMenuPosition] = useState(null);
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const triggerRef = useRef(null);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const activeOption = options[activeIndex];

  useEffect(() => {
    if (!isOpen) return;
    document.getElementById(`${id}-option-${activeIndex}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, id, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    function closeOnOutsidePointer(event) {
      if (
        !rootRef.current?.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }

    function handleDocumentKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    function repositionMenu() {
      if (triggerRef.current) setMenuPosition(getMenuPosition(triggerRef.current));
    }

    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', handleDocumentKeyDown);
    window.addEventListener('resize', repositionMenu);
    window.addEventListener('scroll', repositionMenu, true);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', handleDocumentKeyDown);
      window.removeEventListener('resize', repositionMenu);
      window.removeEventListener('scroll', repositionMenu, true);
    };
  }, [isOpen]);

  function openAt(index = selectedIndex) {
    if (triggerRef.current) setMenuPosition(getMenuPosition(triggerRef.current));
    setActiveIndex(index);
    setIsOpen(true);
  }

  function selectOption(option) {
    if (!option || option.disabled) return;
    onChange(option.value);
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  function handleKeyDown(event) {
    if (disabled) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        openAt(selectedIndex);
      } else {
        const direction = event.key === 'ArrowDown' ? 1 : -1;
        setActiveIndex((current) => (current + direction + options.length) % options.length);
      }
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      if (!isOpen) openAt(event.key === 'Home' ? 0 : Math.max(0, options.length - 1));
      else setActiveIndex(event.key === 'Home' ? 0 : Math.max(0, options.length - 1));
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isOpen) selectOption(activeOption);
      else openAt(selectedIndex);
    }
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-listbox`}
        aria-activedescendant={isOpen && activeOption ? `${id}-option-${activeIndex}` : undefined}
        disabled={disabled}
        onClick={() => (isOpen ? setIsOpen(false) : openAt())}
        onKeyDown={handleKeyDown}
        className="flex h-[42px] w-full items-center justify-between rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 text-left text-sm text-[#111827] transition-colors hover:border-gray-300 focus:border-brand-lavender focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="truncate">{options[selectedIndex]?.label ?? label}</span>
        <ChevronDown
          className={`ml-3 h-4 w-4 shrink-0 text-gray-400 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      {isOpen && menuPosition && createPortal(
        <div
          ref={menuRef}
          id={`${id}-listbox`}
          role="listbox"
          aria-label={label}
          style={menuPosition}
          className="animate-scale-in z-[100] overflow-y-auto rounded-xl border border-brand-lavender-border bg-white p-1.5 shadow-xl shadow-gray-900/10"
        >
          {options.map((option, index) => {
            const selected = option.value === value;
            const active = index === activeIndex;
            return (
              <div
                id={`${id}-option-${index}`}
                key={option.value}
                role="option"
                aria-selected={selected}
                aria-disabled={option.disabled || undefined}
                onMouseEnter={() => setActiveIndex(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectOption(option)}
                className={`flex min-h-10 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  option.disabled
                    ? 'cursor-not-allowed text-gray-300'
                    : selected
                      ? 'bg-brand-lavender-soft font-medium text-brand-lavender-dark'
                      : active
                        ? 'bg-[#F9FAFB] text-[#111827]'
                        : 'text-gray-700 hover:bg-[#F9FAFB] hover:text-[#111827]'
                }`}
              >
                <span className="truncate">{option.label}</span>
                {selected && <Check className="h-4 w-4 shrink-0 text-brand-lavender-dark" aria-hidden="true" />}
              </div>
            );
          })}
        </div>,
        document.body
      )}
    </div>
  );
}
