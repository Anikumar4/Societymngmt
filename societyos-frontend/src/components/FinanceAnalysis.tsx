import React, { useState, useMemo } from 'react';
import { PieChart, TrendingUp, Users } from 'lucide-react';
import { Pie, Bar } from 'react-chartjs-2';
import { Chart, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';
Chart.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

interface Expense {
  id: string;
  date: string;
  description: string;
  category: string;
  amount: number;
  requiresVoucher: boolean;
}

interface Vendor {
  name: string;
  totalPaid: number;
  percentOfSpend: number;
}

interface SelectedSociety {
  name: string;
}

interface FinanceAnalysisProps {
  selectedSociety?: SelectedSociety | null;
  expenses?: Expense[];
  vendors?: Vendor[];
  onTimeRangeChange?: (value: string) => void;
  onSocietyChange?: (value: string) => void;
}

const timeRanges = [
  { label: 'Last 3 Months', value: '3m' },
  { label: 'Last 6 Months', value: '6m' },
  { label: 'Financial Year', value: 'fy' },
];

const FinanceAnalysis: React.FC<FinanceAnalysisProps> = ({ selectedSociety, expenses = [], vendors = [], onTimeRangeChange, onSocietyChange }) => {
  const [timeRange, setTimeRange] = useState<string>('3m');


  // --- Expense Distribution (Pie) ---
  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    expenses.forEach((e: Expense) => {
      totals[e.category] = (totals[e.category] || 0) + e.amount;
    });
    return totals;
  }, [expenses]);
  const pieData = {
    labels: Object.keys(categoryTotals),
    datasets: [
      {
        data: Object.values(categoryTotals),
        backgroundColor: [
          '#6366f1', '#818cf8', '#a5b4fc', '#fbbf24', '#f59e42', '#10b981', '#f43f5e', '#f472b6', '#38bdf8', '#facc15',
        ],
        borderWidth: 1,
      },
    ],
  };

  // --- Monthly Burn Rate (Bar) ---
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(d.toLocaleString('en-US', { month: 'short', year: '2-digit' }));
  }
  const burnByMonth = months.map(label => {
    // Sum expenses for each month
    return expenses.filter(e => {
      const d = new Date(e.date);
      const m = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      return m === label;
    }).reduce((sum, e) => sum + e.amount, 0);
  });
  const barData = {
    labels: months,
    datasets: [
      {
        label: 'Total Expenses',
        data: burnByMonth,
        backgroundColor: '#6366f1',
        borderRadius: 6,
      },
    ],
  };

  // --- Summary Row ---
  const highestCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0] || ['-', 0];
  const highestCategoryAmount = highestCategory[1];
  // Month-on-Month Change
  const lastMonth = months[months.length - 2];
  const thisMonth = months[months.length - 1];
  const lastMonthTotal = burnByMonth[burnByMonth.length - 2] || 0;
  const thisMonthTotal = burnByMonth[burnByMonth.length - 1] || 0;
  const momChange = lastMonthTotal === 0 ? 'N/A' : `${((thisMonthTotal - lastMonthTotal) / lastMonthTotal * 100).toFixed(1)}%`;
  // Annual Run Rate
  const monthsConsidered = Math.max(1, burnByMonth.filter(Boolean).length);
  const avgMonth = burnByMonth.reduce((a, b) => a + b, 0) / monthsConsidered;
  const annualRunRate = Math.round(avgMonth * 12);
  const topVendors = vendors.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Filters */}
      <div className="flex flex-wrap gap-4 items-center mb-4">
        <select
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
          value={timeRange}
          onChange={e => { setTimeRange(e.target.value); onTimeRangeChange?.(e.target.value); }}
        >
          {timeRanges.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        {onSocietyChange && (
          <select
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm"
            value={selectedSociety?.name || ''}
            onChange={e => onSocietyChange(e.target.value)}
          >
            {/* Populate with society options externally */}
            <option value="">Select Society</option>
          </select>
        )}
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="border-l-4 border-indigo-600 bg-white rounded-2xl shadow p-4 flex items-center gap-4">
          <PieChart className="h-8 w-8 text-indigo-600" />
          <div>
            <div className="text-xs text-slate-500">Highest Expense Category</div>
            <div className="font-bold text-lg text-slate-900">{highestCategory} - ₹{highestCategoryAmount.toLocaleString()}</div>
          </div>
        </div>
        <div className="border-l-4 border-indigo-600 bg-white rounded-2xl shadow p-4 flex items-center gap-4">
          <TrendingUp className="h-8 w-8 text-indigo-600" />
          <div>
            <div className="text-xs text-slate-500">Month-on-Month Change</div>
            <div className="font-bold text-lg text-slate-900">{momChange} vs last month</div>
          </div>
        </div>
        <div className="border-l-4 border-indigo-600 bg-white rounded-2xl shadow p-4 flex items-center gap-4">
          <TrendingUp className="h-8 w-8 text-indigo-600" />
          <div>
            <div className="text-xs text-slate-500">Annual Run Rate</div>
            <div className="font-bold text-lg text-slate-900">₹{annualRunRate.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow p-6 border-l-4 border-indigo-600">
          <div className="flex items-center gap-2 mb-2">
            <PieChart className="h-5 w-5 text-indigo-600" />
            <span className="font-semibold text-slate-700">Expense Distribution</span>
          </div>
          <div className="h-56 flex items-center justify-center">
            <Pie data={pieData} options={{ plugins: { legend: { position: 'bottom' } } }} />
          </div>
        </div>
        <div className="bg-white rounded-2xl shadow p-6 border-l-4 border-indigo-600">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="h-5 w-5 text-indigo-600" />
            <span className="font-semibold text-slate-700">Monthly Burn Rate</span>
          </div>
          <div className="h-56 flex items-center justify-center">
            <Bar data={barData} options={{
              plugins: { legend: { display: false } },
              scales: { y: { beginAtZero: true, ticks: { color: '#64748b' } }, x: { ticks: { color: '#64748b' } } },
              responsive: true,
              maintainAspectRatio: false,
            }} />
          </div>
        </div>
      </div>

      {/* Top Vendors Table */}
      <div className="bg-white rounded-2xl shadow p-6 border-l-4 border-indigo-600 mt-6">
        <div className="flex items-center gap-2 mb-4">
          <Users className="h-5 w-5 text-indigo-600" />
          <span className="font-semibold text-slate-700">Top Vendors</span>
        </div>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-slate-500">
              <th className="py-2 px-3 text-left">Vendor Name</th>
              <th className="py-2 px-3 text-right">Total Paid</th>
              <th className="py-2 px-3 text-right">% of Spend</th>
            </tr>
          </thead>
          <tbody>
            {topVendors.map((v, i) => (
              <tr key={i} className="border-t border-slate-100">
                <td className="py-2 px-3">{v.name}</td>
                <td className="py-2 px-3 text-right">₹{v.totalPaid?.toLocaleString() || '-'}</td>
                <td className="py-2 px-3 text-right">{v.percentOfSpend || '-'}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FinanceAnalysis;
