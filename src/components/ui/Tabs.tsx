import { cn } from '@/lib/utils'

export interface TabItem {
  key: string
  label: string
  count?: number
}

export function Tabs({
  items,
  value,
  onChange,
}: {
  items: TabItem[]
  value: string
  onChange: (key: string) => void
}) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl bg-muted/70 p-1">
      {items.map((item) => (
        <button
          key={item.key}
          onClick={() => onChange(item.key)}
          className={cn(
            'press whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200',
            value === item.key
              ? 'bg-card text-foreground shadow-soft ring-1 ring-border'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {item.label}
          {typeof item.count === 'number' && (
            <span className="ml-1.5 rounded-full bg-primary/10 px-1.5 text-xs text-primary">{item.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}
