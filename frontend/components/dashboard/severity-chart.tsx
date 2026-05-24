'use client'

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { ShieldAlert } from 'lucide-react'
import { useIsMobile } from '@/hooks/use-mobile'

interface SeverityChartProps {
  critical: number
  high: number
  medium: number
  low: number
}

const COLORS = {
  Critical: '#ef4444', // red-500
  High: '#f97316',     // orange-500
  Medium: '#eab308',   // yellow-500
  Low: '#22c55e'       // green-500
}

export function SeverityChart({ critical, high, medium, low }: SeverityChartProps) {
  const isMobile = useIsMobile()

  const data = [
    { name: 'Critical', value: critical },
    { name: 'High', value: high },
    { name: 'Medium', value: medium },
    { name: 'Low', value: low },
  ].filter(item => item.value > 0) // Only show non-zero values

  const hasData = data.length > 0
  const innerRadius = isMobile ? 42 : 60
  const outerRadius = isMobile ? 58 : 82

  return (
    <div className="flex flex-col rounded-xl border border-border bg-card p-4 sm:p-4">
      <h2 className="mb-4 flex items-center gap-2 font-semibold">
        <ShieldAlert className="h-5 w-5 text-muted-foreground" />
        Vulnerability Distribution
      </h2>
      
      <div className="relative flex h-[240px] w-full flex-col items-center justify-center gap-3 sm:h-[280px]">
        {hasData ? (
          <>
            <ResponsiveContainer width="100%" height={isMobile ? 190 : 220}>
              <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <Pie
                data={data}
                cx="50%"
                cy="46%"
                innerRadius={innerRadius}
                outerRadius={outerRadius}
                paddingAngle={isMobile ? 2 : 5}
                dataKey="value"
                stroke="rgba(255,255,255,0.05)"
              >
                {data.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={COLORS[entry.name as keyof typeof COLORS]} 
                    className="drop-shadow-lg transition-all duration-300 hover:opacity-80"
                  />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(10, 10, 15, 0.9)', 
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  color: '#fff'
                }}
                itemStyle={{ color: '#fff' }}
              />
            </PieChart>
            </ResponsiveContainer>

            <div className="flex w-full flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm">
              {data.map((entry) => (
                <div key={entry.name} className="flex items-center gap-2 whitespace-nowrap text-muted-foreground">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: COLORS[entry.name as keyof typeof COLORS] }}
                  />
                  <span>{entry.name}</span>
                  <span className="font-medium text-foreground">{entry.value}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-muted-foreground h-full">
            <div className="h-16 w-16 rounded-full border-4 border-dashed border-muted-foreground/30 flex items-center justify-center mb-2">
              <ShieldAlert className="h-6 w-6 opacity-30" />
            </div>
            <p className="text-sm">No vulnerabilities found yet</p>
          </div>
        )}
      </div>
    </div>
  )
}
