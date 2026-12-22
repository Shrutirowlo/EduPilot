import React, { useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { BarChart3, LineChart as LineIcon, PieChart as PieIcon, Table2, Info } from 'lucide-react';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#f43f5e'];

export default function DynamicChart({ chartData }) {
  const [viewMode, setViewMode] = useState('chart'); // 'chart' | 'table'

  if (!chartData || !chartData.data || chartData.data.length === 0) {
    return null;
  }

  const { chartType = 'bar', title, xKey, unit, description, data, series } = chartData;

  // Custom tooltip styling
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900/95 border border-slate-700/80 p-3 rounded-lg shadow-xl text-xs backdrop-blur-md">
          <p className="font-semibold text-slate-200 mb-1.5">{label || payload[0]?.name}</p>
          {payload.map((item, index) => (
            <div key={index} className="flex items-center gap-2 py-0.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color || item.fill }} />
              <span className="text-slate-400">{item.name}:</span>
              <span className="font-medium text-slate-100">
                {typeof item.value === 'number' ? item.value.toLocaleString() : item.value} {unit ? `(${unit})` : ''}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="my-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg backdrop-blur-sm">
      {/* Header with Title and Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3 mb-3">
        <div className="flex items-center gap-2">
          {chartType === 'line' && <LineIcon className="w-4 h-4 text-sky-400" />}
          {chartType === 'pie' && <PieIcon className="w-4 h-4 text-emerald-400" />}
          {(chartType === 'bar' || chartType === 'comparison') && <BarChart3 className="w-4 h-4 text-indigo-400" />}
          <h4 className="text-sm font-semibold text-slate-100">{title}</h4>
          {unit && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
              {unit}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 bg-slate-800/80 p-0.5 rounded-lg border border-slate-700/60 text-xs">
          <button
            onClick={() => setViewMode('chart')}
            className={`px-2.5 py-1 rounded-md transition-all ${
              viewMode === 'chart'
                ? 'bg-indigo-600 text-white shadow-sm font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Visual Chart
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${
              viewMode === 'table'
                ? 'bg-indigo-600 text-white shadow-sm font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            Data Table
          </button>
        </div>
      </div>

      {/* Chart Render Area */}
      {viewMode === 'chart' ? (
        <div className="w-full h-64 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'line' ? (
              <LineChart data={data} margin={{ top: 10, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                <XAxis dataKey={xKey} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                {series && series.map((s, idx) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.name || s.key}
                    stroke={s.color || COLORS[idx % COLORS.length]}
                    strokeWidth={2.5}
                    dot={{ r: 4, strokeWidth: 1.5 }}
                    activeDot={{ r: 6 }}
                  />
                ))}
              </LineChart>
            ) : chartType === 'pie' ? (
              <PieChart>
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  innerRadius={45}
                  paddingAngle={3}
                  dataKey="value"
                  nameKey={xKey || 'department'}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  labelLine={false}
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            ) : (
              /* Bar and Comparison Chart */
              <BarChart data={data} margin={{ top: 10, right: 20, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                <XAxis dataKey={xKey} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                {series && series.length > 0 ? (
                  series.map((s, idx) => (
                    <Bar
                      key={s.key}
                      dataKey={s.key}
                      name={s.name || s.key}
                      fill={s.color || COLORS[idx % COLORS.length]}
                      radius={[4, 4, 0, 0]}
                    />
                  ))
                ) : (
                  <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
                )}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      ) : (
        /* Data Table Mode */
        <div className="overflow-x-auto max-h-64 my-2 border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-800/90 text-slate-200 font-semibold sticky top-0">
              <tr>
                {Object.keys(data[0] || {}).map((col) => (
                  <th key={col} className="px-3 py-2 border-b border-slate-700 capitalize">
                    {col.replace(/([A-Z])/g, ' $1').trim()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 bg-slate-900/50">
              {data.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-800/30 transition-colors">
                  {Object.values(row).map((val, cIdx) => (
                    <td key={cIdx} className="px-3 py-2 whitespace-nowrap font-mono text-[11px]">
                      {typeof val === 'number' ? val.toLocaleString() : String(val)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Narrative Explanation */}
      {description && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-slate-950/60 p-2.5 text-xs text-slate-300 border border-slate-800/60">
          <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{description}</p>
        </div>
      )}
    </div>
  );
}
