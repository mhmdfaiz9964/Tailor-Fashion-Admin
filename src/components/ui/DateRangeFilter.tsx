"use client";

import React, { useState, useEffect } from "react";
import { Calendar, RotateCcw } from "lucide-react";

export type DatePreset = "all" | "today" | "last_week" | "last_month" | "last_year" | "custom";

export interface DateRangeValue {
  preset: DatePreset;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
}

interface DateRangeFilterProps {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  className?: string;
  compact?: boolean;
}

export function getDatePresetRange(preset: DatePreset): { startDate: string; endDate: string } {
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0];

  switch (preset) {
    case "today":
      return { startDate: todayStr, endDate: todayStr };
    case "last_week": {
      const pastWeek = new Date();
      pastWeek.setDate(now.getDate() - 7);
      return { startDate: pastWeek.toISOString().split("T")[0], endDate: todayStr };
    }
    case "last_month": {
      const pastMonth = new Date();
      pastMonth.setDate(now.getDate() - 30);
      return { startDate: pastMonth.toISOString().split("T")[0], endDate: todayStr };
    }
    case "last_year": {
      const pastYear = new Date();
      pastYear.setDate(now.getDate() - 365);
      return { startDate: pastYear.toISOString().split("T")[0], endDate: todayStr };
    }
    case "all":
    case "custom":
    default:
      return { startDate: "", endDate: "" };
  }
}

export function isDateInFilter(dateValue: any, filter: DateRangeValue): boolean { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (filter.preset === "all" && !filter.startDate && !filter.endDate) return true;
  if (!dateValue) return false;

  let dateStr = "";
  if (typeof dateValue === "string") {
    dateStr = dateValue.split("T")[0];
  } else if (typeof dateValue === "number") {
    dateStr = new Date(dateValue).toISOString().split("T")[0];
  } else if (dateValue.seconds) {
    dateStr = new Date(dateValue.seconds * 1000).toISOString().split("T")[0];
  } else if (dateValue instanceof Date) {
    dateStr = dateValue.toISOString().split("T")[0];
  }

  if (!dateStr) return false;

  if (filter.startDate && dateStr < filter.startDate) return false;
  if (filter.endDate && dateStr > filter.endDate) return false;
  return true;
}

export default function DateRangeFilter({
  value,
  onChange,
  className = "",
  compact = false,
}: DateRangeFilterProps) {
  const [isCustomOpen, setIsCustomOpen] = useState(value.preset === "custom");

  useEffect(() => {
    setIsCustomOpen(value.preset === "custom");
  }, [value.preset]);

  // Use compact flag to adjust container padding/gap if needed
  const containerClass = compact ? "flex flex-wrap items-center gap-1.5" : "flex flex-wrap items-center gap-2";

  const handlePresetSelect = (preset: DatePreset) => {
    if (preset === "custom") {
      setIsCustomOpen(true);
      onChange({
        preset: "custom",
        startDate: value.startDate || new Date().toISOString().split("T")[0],
        endDate: value.endDate || new Date().toISOString().split("T")[0],
      });
    } else {
      setIsCustomOpen(false);
      const range = getDatePresetRange(preset);
      onChange({
        preset,
        startDate: range.startDate,
        endDate: range.endDate,
      });
    }
  };

  const handleStartDateChange = (startDate: string) => {
    onChange({
      ...value,
      preset: "custom",
      startDate,
    });
  };

  const handleEndDateChange = (endDate: string) => {
    onChange({
      ...value,
      preset: "custom",
      endDate,
    });
  };

  const resetFilter = () => {
    onChange({
      preset: "all",
      startDate: "",
      endDate: "",
    });
    setIsCustomOpen(false);
  };

  const hasFilter = value.preset !== "all" || !!value.startDate || !!value.endDate;

  return (
    <div className={`${containerClass} ${className}`}>
      {/* Preset Buttons */}
      <div className="flex items-center gap-1 p-1 bg-slate-100/90 rounded-xl border border-slate-200/60 overflow-x-auto text-xs font-semibold">
        <button
          type="button"
          onClick={() => handlePresetSelect("all")}
          className={`px-2.5 py-1.5 rounded-lg transition ${
            value.preset === "all" && !value.startDate && !value.endDate
              ? "bg-white text-slate-900 shadow-sm font-bold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => handlePresetSelect("today")}
          className={`px-2.5 py-1.5 rounded-lg transition ${
            value.preset === "today"
              ? "bg-white text-primary shadow-sm font-bold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => handlePresetSelect("last_week")}
          className={`px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
            value.preset === "last_week"
              ? "bg-white text-primary shadow-sm font-bold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Last Week
        </button>
        <button
          type="button"
          onClick={() => handlePresetSelect("last_month")}
          className={`px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
            value.preset === "last_month"
              ? "bg-white text-primary shadow-sm font-bold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Last Month
        </button>
        <button
          type="button"
          onClick={() => handlePresetSelect("last_year")}
          className={`px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
            value.preset === "last_year"
              ? "bg-white text-primary shadow-sm font-bold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Last Year
        </button>
        <button
          type="button"
          onClick={() => handlePresetSelect("custom")}
          className={`px-2.5 py-1.5 rounded-lg transition flex items-center gap-1 ${
            value.preset === "custom" || isCustomOpen
              ? "bg-white text-primary shadow-sm font-bold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Custom
        </button>
      </div>

      {/* Custom Date Pickers */}
      {isCustomOpen && (
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-sm animate-in fade-in duration-150">
          <input
            type="date"
            value={value.startDate}
            onChange={(e) => handleStartDateChange(e.target.value)}
            className="px-2 py-1 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:ring-1 focus:ring-primary"
            placeholder="From"
          />
          <span className="text-xs text-slate-400 font-bold">to</span>
          <input
            type="date"
            value={value.endDate}
            onChange={(e) => handleEndDateChange(e.target.value)}
            className="px-2 py-1 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:ring-1 focus:ring-primary"
            placeholder="To"
          />
        </div>
      )}

      {/* Reset Filter Button */}
      {hasFilter && (
        <button
          type="button"
          onClick={resetFilter}
          title="Reset date filter"
          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
