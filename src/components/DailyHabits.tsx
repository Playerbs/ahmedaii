/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, CheckCircle2, ChevronDown, ChevronUp, Sparkles, Droplet, Dumbbell, Coffee, Calendar, Download, ExternalLink } from 'lucide-react';
import * as d3 from 'd3';
import { Habit } from '../types';
import { synths } from '../utils/audio';
import { downloadRoutineICS, getGoogleCalendarTemplateURL } from '../utils/calendar';

interface ChartPoint {
  day: string;
  value: number;
}

interface DailyHabitsProps {
  habits: Habit[];
  onToggleHabit: (id: string) => void;
  onAddHabit: (name: string, category: 'Health' | 'Career' | 'Personal') => void;
  onDeleteHabit: (id: string) => void;
  onNudgeAafreen: () => void;
}

export const DailyHabits: React.FC<DailyHabitsProps> = ({
  habits,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
  onNudgeAafreen,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [newHabitName, setNewHabitName] = useState('');
  const [habitCategory, setHabitCategory] = useState<'Health' | 'Career' | 'Personal'>('Personal');

  const completedCount = habits.filter(h => h.completed).length;
  const totalCount = habits.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Initialize and persist 7 days of historical completions (today is the last point)
  const [history, setHistory] = useState<number[]>(() => {
    const saved = localStorage.getItem('sarah_habits_history');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === 7) return parsed;
      } catch (e) {}
    }
    // Realistic initial trends so the user sees a climbing/pulsing chart
    return [45, 60, 50, 75, 80, 70, progressPercent];
  });

  // Sync today's current completion percent with the last index in real-time
  useEffect(() => {
    setHistory(prev => {
      const updated = [...prev.slice(0, 6), progressPercent];
      localStorage.setItem('sarah_habits_history', JSON.stringify(updated));
      return updated;
    });
  }, [progressPercent]);

  // D3 calculations
  const daysLabels = ['6d', '5d', '4d', '3d', '2d', 'Yesterday', 'Today'];
  const chartPoints: ChartPoint[] = history.map((val, idx) => ({
    day: daysLabels[idx],
    value: val
  }));

  const chartWidth = 260;
  const chartHeight = 80;
  const chartMargin = { top: 10, right: 12, bottom: 20, left: 24 };

  const xScale = d3.scalePoint()
    .domain(daysLabels)
    .range([chartMargin.left, chartWidth - chartMargin.right]);

  const yScale = d3.scaleLinear()
    .domain([0, 100])
    .range([chartHeight - chartMargin.bottom, chartMargin.top]);

  const lineGen = d3.line<ChartPoint>()
    .x(d => xScale(d.day) || 0)
    .y(d => yScale(d.value))
    .curve(d3.curveMonotoneX);

  const linePath = lineGen(chartPoints) || '';

  const areaGen = d3.area<ChartPoint>()
    .x(d => xScale(d.day) || 0)
    .y0(chartHeight - chartMargin.bottom)
    .y1(d => yScale(d.value))
    .curve(d3.curveMonotoneX);

  const areaPath = areaGen(chartPoints) || '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;
    onAddHabit(newHabitName.trim(), habitCategory);
    setNewHabitName('');
  };

  const getHabitIcon = (name: string) => {
    const lowercase = name.toLowerCase();
    if (lowercase.includes('water') || lowercase.includes('pani')) return <Droplet className="w-4 h-4 text-sky-400" />;
    if (lowercase.includes('tea') || lowercase.includes('cha') || lowercase.includes('coffee')) return <Coffee className="w-4 h-4 text-amber-500 animate-pulse" />;
    if (lowercase.includes('eat') || lowercase.includes('meal') || lowercase.includes('beef') || lowercase.includes('bhaat') || lowercase.includes('khabar')) return <Coffee className="w-4 h-4 text-emerald-400" />;
    if (lowercase.includes('workout') || lowercase.includes('gym') || lowercase.includes('stretch') || lowercase.includes('rotations')) return <Dumbbell className="w-4 h-4 text-orange-450" />;
    if (lowercase.includes('cuddle') || lowercase.includes('gossip') || lowercase.includes('chat') || lowercase.includes('love')) return <Sparkles className="w-4 h-4 text-rose-450" />;
    return <CheckCircle2 className="w-4 h-4 text-purple-400" />;
  };

  return (
    <div className="bg-[#202c33] border border-[#2a3942] rounded-2xl shadow-md transition-all duration-300 overflow-hidden mb-3">
      {/* Header bar */}
      <div 
        onClick={() => { synths.playClick(); setIsOpen(!isOpen); }}
        className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors select-none"
      >
        <div className="flex items-center gap-2.5">
          <div className="bg-[#111b21] p-2 rounded-xl text-[#00a884]">
            <Sparkles className="w-4.5 h-4.5 animate-pulse" />
          </div>
          <div>
            <h3 className="font-semibold text-[#e9edef] text-sm">Today's Healthy Routine</h3>
            <p className="text-xs text-[#8696a0] font-mono">
              {completedCount}/{totalCount} Completed ({progressPercent}%)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {/* Circular/horizontal tiny progress */}
          <div className="w-16 sm:w-24 bg-slate-800 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-[#00a884] h-full transition-all duration-500" 
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          {isOpen ? <ChevronUp className="w-4 h-4 text-[#8696a0]" /> : <ChevronDown className="w-4 h-4 text-[#8696a0]" />}
        </div>
      </div>

      {/* Expandable tasks list */}
      {isOpen && (
        <div className="p-4 border-t border-[#2a3942] bg-[#111b21] transition-all duration-300">
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {habits.length === 0 ? (
              <p className="text-xs text-center text-[#8696a0] py-4">No habits listed. Add some tasks below! 🥺</p>
            ) : (
              habits.map((habit) => (
                <div 
                  key={habit.id}
                  className={`flex items-center justify-between p-2 rounded-xl transition-all duration-250 ${
                    habit.completed 
                      ? 'bg-[#202c33]/40 border border-[#2a3942]/40 line-through text-[#8696a0]' 
                      : 'bg-[#202c33] border border-[#2a3942] text-[#e9edef] shadow-sm'
                  }`}
                >
                  <label className="flex items-center gap-3 cursor-pointer flex-1 select-none">
                    <input 
                      type="checkbox"
                      checked={habit.completed}
                      onChange={() => onToggleHabit(habit.id)}
                      className="w-4.5 h-4.5 rounded-full text-[#00a884] border-[#2a3942] focus:ring-[#00a884] accent-[#00a884] cursor-pointer"
                    />
                    <span className="flex items-center gap-1.5 text-xs sm:text-sm font-medium flex-wrap">
                      {getHabitIcon(habit.name)}
                      <span className="truncate max-w-[120px] sm:max-w-[150px]">{habit.name}</span>
                      {habit.category && (
                        <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded border tracking-wide select-none ${
                          habit.category === 'Health'
                            ? 'bg-emerald-500/10 text-[#00a884] border-emerald-500/20'
                            : habit.category === 'Career'
                              ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                              : 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                        }`}>
                          {habit.category}
                        </span>
                      )}
                    </span>
                  </label>
                  <button 
                    onClick={() => { synths.playClick(); onDeleteHabit(habit.id); }}
                    className="p-1 hover:bg-white/5 rounded-lg text-[#8696a0] hover:text-[#fa3e3e] transition-colors"
                    title="Delete habit"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Add Habit input form */}
          <form onSubmit={handleSubmit} className="mt-3.5 flex flex-col gap-2">
            <div className="flex gap-2">
              <input 
                type="text"
                placeholder="Drink water / walk..."
                value={newHabitName}
                onChange={(e) => setNewHabitName(e.target.value)}
                className="flex-1 bg-[#2a3942] border border-[#2a3942] rounded-xl px-3 py-2 text-xs sm:text-sm text-[#e9edef] focus:outline-none focus:border-[#00a884] placeholder-[#8696a0]"
              />
              <button 
                type="submit"
                className="bg-[#00a884] hover:bg-[#008f72] font-semibold text-white px-3.5 py-2 rounded-xl text-xs flex items-center gap-1 transition-all active:scale-95 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            
            {/* Category chooser pills */}
            <div className="flex items-center gap-2 select-none py-1">
              <span className="text-[9px] uppercase font-bold text-[#8696a0] font-sans">Tag:</span>
              <div className="flex gap-1.5 flex-wrap">
                {(['Health', 'Career', 'Personal'] as const).map((cat) => {
                  const isSelected = habitCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => { synths.playClick(); setHabitCategory(cat); }}
                      className={`px-2 py-0.5 rounded-full border text-[9px] font-bold tracking-wide transition-all uppercase cursor-pointer ${
                        isSelected 
                          ? cat === 'Health' ? 'bg-emerald-500/20 text-[#00a884] border-[#00a884] shadow-3xs'
                            : cat === 'Career' ? 'bg-sky-500/20 text-sky-400 border-sky-400 shadow-3xs'
                            : 'bg-purple-500/20 text-purple-400 border-purple-400 shadow-3xs'
                          : 'bg-transparent text-gray-500 border-[#2a3942] hover:bg-white/5 hover:text-gray-400'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          {/* D3 LINE CHART PROGRESS TREND */}
          <div className="mt-4 p-3 bg-[#111b21] border border-[#2a3942] rounded-xl">
            <h4 className="text-[11px] font-semibold text-[#e9edef] mb-2 flex items-center gap-1.5 font-sans">
              <Sparkles className="w-3 h-3 text-emerald-400 animate-pulse" />
              7-Day Habit Progress Trend
            </h4>
            <div className="flex justify-center">
              <svg width={chartWidth} height={chartHeight} className="overflow-visible font-mono text-[9px] text-[#8696a0]">
                <defs>
                  <linearGradient id="chartProgressGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00a884" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#00a884" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Y-axis helper lines */}
                <line x1={chartMargin.left} y1={yScale(50)} x2={chartWidth - chartMargin.right} y2={yScale(50)} stroke="#202c33" strokeDasharray="2,2" />
                <line x1={chartMargin.left} y1={yScale(100)} x2={chartWidth - chartMargin.right} y2={yScale(100)} stroke="#202c33" strokeDasharray="2,2" />
                
                {/* Vertical labels */}
                <text x={chartMargin.left - 5} y={yScale(100) + 3} textAnchor="end" className="fill-[#8696a0] select-none text-[8px] font-mono">100%</text>
                <text x={chartMargin.left - 5} y={yScale(50) + 3} textAnchor="end" className="fill-[#8696a0] select-none text-[8px] font-mono">50%</text>
                <text x={chartMargin.left - 5} y={yScale(0) + 3} textAnchor="end" className="fill-[#8696a0] select-none text-[8px] font-mono">0%</text>

                {/* Shaded Area under the path */}
                <path d={areaPath} fill="url(#chartProgressGradient)" />

                {/* Line path */}
                <path 
                  d={linePath} 
                  fill="none" 
                  stroke="#00a884" 
                  strokeWidth="2" 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                />

                {/* Nodes/Data Markers */}
                {chartPoints.map((pt, idx) => {
                  const x = xScale(pt.day) || 0;
                  const y = yScale(pt.value);
                  const isToday = idx === chartPoints.length - 1;
                  return (
                    <g key={idx}>
                      {isToday && (
                        <circle 
                          cx={x} 
                          cy={y} 
                          r="5" 
                          fill="#00a884" 
                          opacity="0.3" 
                          className="animate-ping"
                        />
                      )}
                      <circle 
                        cx={x} 
                        cy={y} 
                        r={isToday ? "3.5" : "2.5"} 
                        fill={isToday ? "#00a884" : "#2a3942"} 
                        stroke={isToday ? "#e9edef" : "#00a884"} 
                        strokeWidth="1.2" 
                      />
                      <title>{pt.day === 'Today' ? 'Today' : pt.day}: {pt.value}%</title>
                    </g>
                  );
                })}

                {/* X-axis indicators */}
                {chartPoints.map((pt, idx) => {
                  const x = xScale(pt.day) || 0;
                  const y = chartHeight - chartMargin.bottom + 12;
                  const isToday = idx === chartPoints.length - 1;
                  return (
                    <text 
                      key={idx} 
                      x={x} 
                      y={y} 
                      textAnchor="middle" 
                      className={`fill-[#8696a0] font-mono select-none text-[8px] ${isToday ? 'font-bold fill-[#00a884]' : ''}`}
                    >
                      {pt.day === 'Today' ? 'Td' : pt.day}
                    </text>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* 📅 EXPORT ROUTINE TO CALENDAR */}
          <div className="mt-4 p-3 bg-[#111b21] border border-[#2a3942] rounded-xl font-sans text-left">
            <h4 className="text-[11px] font-semibold text-[#e9edef] mb-2 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-400" />
              Calendar Scheduler Integration
            </h4>
            
            <p className="text-[10px] text-[#8696a0] leading-relaxed mb-3">
              Sync your routine to stay committed! Import your daily slot schedule to your preferred calendar client or add tasks individually.
            </p>

            <div className="grid grid-cols-2 gap-2">
              {/* Local Device .ICS Exporter */}
              <button
                type="button"
                onClick={() => {
                  try {
                    synths.playClick();
                  } catch (_) {}
                  downloadRoutineICS(habits);
                }}
                disabled={habits.length === 0}
                className="flex items-center justify-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#2a3942] hover:border-sky-500/40 bg-[#202c33]/40 hover:bg-[#202c33] text-sky-400 hover:text-sky-300 transition-all text-xs cursor-pointer select-none disabled:opacity-50 disabled:pointer-events-none active:scale-95"
              >
                <Download className="w-3 h-3" />
                <span>Local/ICS file</span>
              </button>

              {/* Google Calendar Bulk Template Sync */}
              <button
                type="button"
                onClick={() => {
                  try {
                    synths.playClick();
                  } catch (_) {}
                  const confirmed = window.confirm("Ready to schedule your active routine tasks? Staggered slots starting from 8:00 AM will be opened individually for you to save.");
                  if (confirmed) {
                    habits.forEach((hb, index) => {
                      setTimeout(() => {
                        window.open(getGoogleCalendarTemplateURL(hb, index), "_blank");
                      }, index * 250);
                    });
                  }
                }}
                disabled={habits.length === 0}
                className="flex items-center justify-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#2a3942] hover:border-[#00a884]/40 bg-[#202c33]/40 hover:bg-[#202c33] text-[#00a884] hover:text-[#008f72] transition-all text-xs cursor-pointer select-none disabled:opacity-50 disabled:pointer-events-none active:scale-95"
              >
                <Calendar className="w-3 h-3" />
                <span>Google Calendar</span>
              </button>
            </div>

            {/* Individual Google Calendar Links */}
            {habits.length > 0 && (
              <div className="mt-3 border-t border-[#2a3942]/55 pt-2.5">
                <span className="text-[9px] uppercase font-bold text-[#8696a0] tracking-wider block mb-1.5 select-none">
                  ⚡ Individual Add links
                </span>
                <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                  {habits.map((habit, idx) => (
                    <div key={`cal-${habit.id}`} className="flex items-center justify-between text-[10px] text-[#e9edef] bg-[#202c33]/25 p-1 px-1.5 rounded-md border border-[#2a3942]/45">
                      <span className="truncate max-w-[125px] flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {habit.name}
                      </span>
                      <a
                        href={getGoogleCalendarTemplateURL(habit, idx)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          try {
                            synths.playClick();
                          } catch (_) {}
                        }}
                        className="text-[9px] text-[#00a884] hover:text-emerald-300 hover:underline flex items-center gap-0.5 font-sans"
                      >
                        Schedule <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Aafreen dynamic Nudge button */}
          <button 
            type="button"
            onClick={onNudgeAafreen}
            className="w-full mt-3.5 bg-gradient-to-r from-[#00a884] via-emerald-500 to-teal-500 hover:opacity-95 text-white py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 animate-pulse" /> Ask Aafreen to Nudge Me! 🥺💚
          </button>
        </div>
      )}
    </div>
  );
};
