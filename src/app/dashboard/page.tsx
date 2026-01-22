"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Reminder {
  id: number;
  title: string;
  message: string;
  phone_number: string;
  reminder_datetime: string;
  timezone: string;
  status: string;
  created_at: string;
}

type ViewMode = "card" | "calendar";
type StatusFilter = "all" | "pending" | "completed" | "failed";

export default function Dashboard() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>("card");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchReminders();
  }, []);

  // Update current time every second for live countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const fetchReminders = async () => {
    try {
      const response = await fetch("http://localhost:8000/api/v1/reminders/");
      if (!response.ok) {
        throw new Error("Failed to fetch reminders");
      }
      const data = await response.json();
      setReminders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reminders");
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (datetime: string) => {
    const date = new Date(datetime);
    return {
      date: date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      time: date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };
  };

  const getTimeRemaining = (datetime: string) => {
    const reminderDate = new Date(datetime);
    const diffMs = reminderDate.getTime() - currentTime.getTime();

    if (diffMs < 0) {
      return { text: "Completed", color: "text-red-600 dark:text-green-400", isPast: true };
    }

    const diffSeconds = Math.floor(diffMs / 1000);
    const diffDays = Math.floor(diffSeconds / (60 * 60 * 24));
    const diffHours = Math.floor((diffSeconds % (60 * 60 * 24)) / (60 * 60));
    const diffMinutes = Math.floor((diffSeconds % (60 * 60)) / 60);
    const remainingSeconds = diffSeconds % 60;

    if (diffDays > 0) {
      return {
        text: `${diffDays}d ${diffHours}h ${diffMinutes}m`,
        color: "text-slate-600 dark:text-slate-400",
        isPast: false
      };
    } else if (diffHours > 0) {
      return {
        text: `${diffHours}h ${diffMinutes}m ${remainingSeconds}s`,
        color: "text-indigo-600 dark:text-indigo-400",
        isPast: false
      };
    } else if (diffMinutes > 0) {
      return {
        text: `${diffMinutes}m ${remainingSeconds}s`,
        color: "text-orange-600 dark:text-orange-400",
        isPast: false
      };
    } else {
      return {
        text: `${remainingSeconds}s`,
        color: "text-red-600 dark:text-red-400",
        isPast: false
      };
    }
  };

  const deleteReminder = async (id: number) => {
    if (!confirm("Are you sure you want to delete this reminder?")) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:8000/api/v1/reminders/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete reminder");
      }

      // Remove from local state
      setReminders((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete reminder");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "completed":
        return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
      case "failed":
        return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
    }
  };

  // Filter reminders based on status
  const getFilteredReminders = () => {
    let filtered = reminders;
    
    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((r) => r.status === statusFilter);
    }
    
    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(query) ||
          r.message.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  };

  const filteredReminders = getFilteredReminders();

  const upcomingReminders = filteredReminders
    .filter((r) => new Date(r.reminder_datetime) > new Date())
    .sort((a, b) => new Date(a.reminder_datetime).getTime() - new Date(b.reminder_datetime).getTime());

  // Get counts for each status
  const getStatusCounts = () => {
    return {
      all: reminders.length,
      pending: reminders.filter((r) => r.status === "pending").length,
      completed: reminders.filter((r) => r.status === "completed").length,
      failed: reminders.filter((r) => r.status === "failed").length,
    };
  };

  const statusCounts = getStatusCounts();

  // Calendar functions
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    return { daysInMonth, startingDayOfWeek };
  };

  const getRemindersForDate = (date: Date) => {
    return filteredReminders.filter((reminder) => {
      const reminderDate = new Date(reminder.reminder_datetime);
      return (
        reminderDate.getDate() === date.getDate() &&
        reminderDate.getMonth() === date.getMonth() &&
        reminderDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const changeMonth = (direction: number) => {
    setSelectedDate(
      new Date(selectedDate.getFullYear(), selectedDate.getMonth() + direction, 1)
    );
  };

  const renderCalendarView = () => {
    const { daysInMonth, startingDayOfWeek } = getDaysInMonth(selectedDate);
    const days = [];
    const monthName = selectedDate.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });

    // Empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(<div key={`empty-${i}`} className="p-2" />);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        day
      );
      const dayReminders = getRemindersForDate(date);
      const isToday =
        date.toDateString() === new Date().toDateString();

      days.push(
        <div
          key={day}
          className={`p-2 min-h-[100px] border border-slate-200 dark:border-slate-700 rounded-lg ${
            isToday ? "bg-indigo-50 dark:bg-indigo-900/20 border-indigo-300 dark:border-indigo-700" : "bg-white dark:bg-slate-800/50"
          }`}
        >
          <div className={`text-sm font-semibold mb-1 ${isToday ? "text-indigo-600 dark:text-indigo-400" : "text-slate-700 dark:text-slate-300"}`}>
            {day}
          </div>
          <div className="space-y-1">
            {dayReminders.map((reminder) => {
              const { time } = formatDateTime(reminder.reminder_datetime);
              return (
                <div
                  key={reminder.id}
                  className="text-xs p-1 bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 rounded truncate"
                  title={reminder.title}
                >
                  <div className="font-medium truncate">{reminder.title}</div>
                  <div className="text-[10px] opacity-75">{time}</div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div>
        {/* Calendar Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {monthName}
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => changeMonth(-1)}
              className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={() => setSelectedDate(new Date())}
              className="px-4 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-sm font-medium"
            >
              Today
            </button>
            <button
              onClick={() => changeMonth(1)}
              className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="bg-white dark:bg-slate-800/30 rounded-2xl p-4 border border-slate-200 dark:border-slate-700">
          {/* Day headers */}
          <div className="grid grid-cols-7 gap-2 mb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div
                key={day}
                className="text-center text-sm font-semibold text-slate-600 dark:text-slate-400 py-2"
              >
                {day}
              </div>
            ))}
          </div>
          {/* Calendar days */}
          <div className="grid grid-cols-7 gap-2">{days}</div>
        </div>
      </div>
    );
  };

  const renderCardView = () => {
    if (upcomingReminders.length === 0) {
      // Different empty states based on context
      if (searchQuery.trim()) {
        return (
          <div className="text-center py-20">
            <div className="relative inline-block mb-6">
              <div className="w-32 h-32 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 rounded-full flex items-center justify-center mx-auto">
                <svg className="w-16 h-16 text-indigo-400 dark:text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <div className="absolute -top-2 -right-2 w-12 h-12 bg-yellow-400 dark:bg-yellow-500 rounded-full flex items-center justify-center transform rotate-12">
                <span className="text-2xl">🔍</span>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
              No matches found
            </h3>
            <p className="text-lg text-slate-600 dark:text-slate-400 mb-6 max-w-md mx-auto">
              We couldn't find any reminders matching "<span className="font-semibold text-indigo-600 dark:text-indigo-400">{searchQuery}</span>"
            </p>
            <button
              onClick={() => setSearchQuery("")}
              className="px-6 py-3 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-full font-semibold border border-slate-300 dark:border-slate-600 transition-all hover:scale-105 shadow-lg"
            >
              Clear Search
            </button>
          </div>
        );
      }
      
      if (statusFilter !== "all") {
        return (
          <div className="text-center py-20">
            <div className="relative inline-block mb-6">
              <div className="w-32 h-32 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 rounded-full flex items-center justify-center mx-auto">
                <svg className="w-16 h-16 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
              No {statusFilter} reminders
            </h3>
            <p className="text-lg text-slate-600 dark:text-slate-400 mb-6 max-w-md mx-auto">
              You don't have any {statusFilter} reminders at the moment
            </p>
            <button
              onClick={() => setStatusFilter("all")}
              className="px-6 py-3 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-full font-semibold border border-slate-300 dark:border-slate-600 transition-all hover:scale-105 shadow-lg"
            >
              View All Reminders
            </button>
          </div>
        );
      }
      
      return (
        <div className="text-center py-20">
          <div className="relative inline-block mb-6">
            <div className="w-32 h-32 bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 rounded-full flex items-center justify-center mx-auto animate-pulse">
              <svg className="w-16 h-16 text-indigo-400 dark:text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </div>
            <div className="absolute -top-2 -right-2 w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-400 dark:from-yellow-500 dark:to-orange-500 rounded-full flex items-center justify-center animate-bounce shadow-lg">
              <span className="text-2xl">✨</span>
            </div>
          </div>
          <h3 className="text-3xl font-bold mb-3">
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
              No reminders yet
            </span>
          </h3>
          <p className="text-lg text-slate-600 dark:text-slate-400 mb-8 max-w-md mx-auto">
            Get started by creating your first reminder. We'll make sure you never miss what matters!
          </p>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-full font-semibold shadow-lg shadow-indigo-500/30 transition-all hover:scale-105 hover:shadow-xl"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Create Your First Reminder
          </Link>
        </div>
      );
    }

    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {upcomingReminders.map((reminder) => {
          const { date, time } = formatDateTime(reminder.reminder_datetime);
          const timeRemaining = getTimeRemaining(reminder.reminder_datetime);
          return (
            <div
              key={reminder.id}
              className="group bg-white dark:bg-slate-800/50 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              {/* Header with Status and Actions */}
              <div className="flex items-center justify-between mb-4">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                    reminder.status
                  )}`}
                >
                  {reminder.status}
                </span>
                <div className="flex gap-2">
                  <Link
                    href={`/edit/${reminder.id}`}
                    className="text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    title="Edit reminder"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </Link>
                  <button
                    onClick={() => deleteReminder(reminder.id)}
                    className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                    title="Delete reminder"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Title */}
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                {reminder.title}
              </h3>

              {/* Message */}
              <p className="text-slate-600 dark:text-slate-300 text-sm mb-4 line-clamp-2">
                {reminder.message}
              </p>

              {/* Countdown/Time Remaining */}
              <div className={`mb-4 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700`}>
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className={`text-sm font-semibold ${timeRemaining.color}`}>
                    {timeRemaining.text}
                  </span>
                </div>
              </div>

              {/* Date & Time */}
              <div className="flex items-center gap-4 text-sm mb-3">
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>{date}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{time}</span>
                </div>
              </div>

              {/* Phone */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <span>{reminder.phone_number}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
      {/* Header */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-lg sticky top-0 z-50">
        <nav className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
              RemindMe
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/create"
              className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-full font-semibold shadow-lg transition-all hover:scale-105"
            >
              + New Reminder
            </Link>
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">
              <span className="bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
                Dashboard
              </span>
            </h1>
            <p className="text-slate-600 dark:text-slate-300">
              {upcomingReminders.length} upcoming reminder{upcomingReminders.length !== 1 ? "s" : ""}
            </p>
          </div>

          {/* View Mode Toggle */}
          <div className="flex gap-2 bg-white dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode("card")}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                viewMode === "card"
                  ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <svg className="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
              Cards
            </button>
            <button
              onClick={() => setViewMode("calendar")}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                viewMode === "calendar"
                  ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <svg className="w-5 h-5 inline-block mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Calendar
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative max-w-2xl">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search reminders by title or message..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Status Filter Badges */}
        <div className="flex flex-wrap gap-3 mb-8">
          <button
            onClick={() => setStatusFilter("all")}
            className={`px-5 py-2.5 rounded-full font-semibold text-sm transition-all ${
              statusFilter === "all"
                ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/30"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600 hover:border-indigo-300 dark:hover:border-indigo-700"
            }`}
          >
            All
            <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
              statusFilter === "all"
                ? "bg-white/20"
                : "bg-slate-100 dark:bg-slate-700"
            }`}>
              {statusCounts.all}
            </span>
          </button>
          
          <button
            onClick={() => setStatusFilter("pending")}
            className={`px-5 py-2.5 rounded-full font-semibold text-sm transition-all ${
              statusFilter === "pending"
                ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600 hover:border-blue-300 dark:hover:border-blue-700"
            }`}
          >
            Scheduled
            <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
              statusFilter === "pending"
                ? "bg-white/20"
                : "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400"
            }`}>
              {statusCounts.pending}
            </span>
          </button>
          
          <button
            onClick={() => setStatusFilter("completed")}
            className={`px-5 py-2.5 rounded-full font-semibold text-sm transition-all ${
              statusFilter === "completed"
                ? "bg-green-600 text-white shadow-lg shadow-green-500/30"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600 hover:border-green-300 dark:hover:border-green-700"
            }`}
          >
            Completed
            <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
              statusFilter === "completed"
                ? "bg-white/20"
                : "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400"
            }`}>
              {statusCounts.completed}
            </span>
          </button>
          
          <button
            onClick={() => setStatusFilter("failed")}
            className={`px-5 py-2.5 rounded-full font-semibold text-sm transition-all ${
              statusFilter === "failed"
                ? "bg-red-600 text-white shadow-lg shadow-red-500/30"
                : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-600 hover:border-red-300 dark:hover:border-red-700"
            }`}
          >
            Failed
            <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
              statusFilter === "failed"
                ? "bg-white/20"
                : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400"
            }`}>
              {statusCounts.failed}
            </span>
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-16">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            <p className="mt-4 text-slate-600 dark:text-slate-400">Loading reminders...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-6 text-center">
            <svg className="w-12 h-12 text-red-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-red-600 dark:text-red-400">{error}</p>
            <button
              onClick={fetchReminders}
              className="mt-4 px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-full font-semibold transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Content */}
        {!loading && !error && (
          <div>
            {viewMode === "card" ? renderCardView() : renderCalendarView()}
          </div>
        )}
      </main>
    </div>
  );
}
