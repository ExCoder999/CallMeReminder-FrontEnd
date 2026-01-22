"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface FormErrors {
  title?: string;
  message?: string;
  phoneNumber?: string;
  dateTime?: string;
  api?: string;
}

export default function EditReminder({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [reminderId, setReminderId] = useState<string>("");
  const [formData, setFormData] = useState({
    title: "",
    message: "",
    phoneNumber: "",
    date: "",
    time: "",
    timezone: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadParams = async () => {
      const resolvedParams = await params;
      setReminderId(resolvedParams.id);
    };
    loadParams();
  }, [params]);

  useEffect(() => {
    if (reminderId) {
      fetchReminder();
    }
  }, [reminderId]);

  const fetchReminder = async () => {
    try {
      const response = await fetch(`http://localhost:8000/api/v1/reminders/${reminderId}`);
      if (!response.ok) {
        throw new Error("Reminder not found");
      }
      const data = await response.json();
      
      // Parse the datetime
      const reminderDate = new Date(data.reminder_datetime);
      const date = reminderDate.toISOString().split("T")[0];
      const time = reminderDate.toTimeString().slice(0, 5);
      
      setFormData({
        title: data.title,
        message: data.message,
        phoneNumber: data.phone_number,
        date: date,
        time: time,
        timezone: data.timezone,
      });
    } catch (error) {
      setErrors({ api: error instanceof Error ? error.message : "Failed to load reminder" });
    } finally {
      setIsLoading(false);
    }
  };

  const validatePhoneNumber = (phone: string): boolean => {
    const phoneRegex = /^\+?[1-9]\d{0,3}[\s.-]?\(?\d{1,4}\)?[\s.-]?\d{1,4}[\s.-]?\d{1,9}$/;
    return phoneRegex.test(phone.trim());
  };

  const validateDateTime = (date: string, time: string): boolean => {
    if (!date || !time) return false;
    
    const selectedDateTime = new Date(`${date}T${time}`);
    const now = new Date();
    
    return selectedDateTime > now;
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    }

    if (!formData.message.trim()) {
      newErrors.message = "Message is required";
    }

    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = "Phone number is required";
    } else if (!validatePhoneNumber(formData.phoneNumber)) {
      newErrors.phoneNumber = "Please enter a valid phone number with country code (e.g., +1 555 123 4567)";
    }

    if (!formData.date || !formData.time) {
      newErrors.dateTime = "Date and time are required";
    } else if (!validateDateTime(formData.date, formData.time)) {
      newErrors.dateTime = "Reminder must be set for a future date and time";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setTouched({
      title: true,
      message: true,
      phoneNumber: true,
      date: true,
      time: true,
    });

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const response = await fetch(`http://localhost:8000/api/v1/reminders/${reminderId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: formData.title,
          message: formData.message,
          phone_number: formData.phoneNumber,
          date: formData.date,
          time: formData.time,
          timezone: formData.timezone,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to update reminder");
      }

      // Navigate back to dashboard
      router.push("/dashboard");
      
    } catch (error) {
      console.error("Error updating reminder:", error);
      setErrors({
        api: error instanceof Error ? error.message : "Failed to update reminder. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    
    if (field === "phoneNumber" && formData.phoneNumber && !validatePhoneNumber(formData.phoneNumber)) {
      setErrors((prev) => ({
        ...prev,
        phoneNumber: "Please enter a valid phone number with country code (e.g., +1 555 123 4567)",
      }));
    }

    if ((field === "date" || field === "time") && formData.date && formData.time) {
      if (!validateDateTime(formData.date, formData.time)) {
        setErrors((prev) => ({
          ...prev,
          dateTime: "Reminder must be set for a future date and time",
        }));
      } else {
        setErrors((prev) => ({ ...prev, dateTime: undefined }));
      }
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading reminder...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
      {/* Header */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-lg sticky top-0 z-50">
        <nav className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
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
          <Link
            href="/dashboard"
            className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            ← Back to Dashboard
          </Link>
        </nav>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-6 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent">
              Edit Reminder
            </span>
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-300">
            Update your reminder details
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-800/50 rounded-3xl shadow-2xl p-8 md:p-10 border border-slate-200 dark:border-slate-700"
        >
          {/* Title */}
          <div className="mb-6">
            <label
              htmlFor="title"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2"
            >
              Title
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              onBlur={() => handleBlur("title")}
              placeholder="e.g., Doctor's Appointment"
              className={`w-full px-4 py-3 rounded-xl border ${
                touched.title && errors.title
                  ? "border-red-500 dark:border-red-500 ring-2 ring-red-200 dark:ring-red-900/30"
                  : "border-slate-300 dark:border-slate-600"
              } bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all`}
              required
            />
            {touched.title && errors.title && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.title}
              </p>
            )}
          </div>

          {/* Message */}
          <div className="mb-6">
            <label
              htmlFor="message"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2"
            >
              Message
            </label>
            <textarea
              id="message"
              name="message"
              value={formData.message}
              onChange={handleChange}
              onBlur={() => handleBlur("message")}
              placeholder="What should we remind you about?"
              rows={4}
              className={`w-full px-4 py-3 rounded-xl border ${
                touched.message && errors.message
                  ? "border-red-500 dark:border-red-500 ring-2 ring-red-200 dark:ring-red-900/30"
                  : "border-slate-300 dark:border-slate-600"
              } bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none`}
              required
            />
            {touched.message && errors.message && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.message}
              </p>
            )}
          </div>

          {/* Phone Number */}
          <div className="mb-6">
            <label
              htmlFor="phoneNumber"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2"
            >
              Phone Number
            </label>
            <input
              type="tel"
              id="phoneNumber"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              onBlur={() => handleBlur("phoneNumber")}
              placeholder="+1 (555) 123-4567"
              className={`w-full px-4 py-3 rounded-xl border ${
                touched.phoneNumber && errors.phoneNumber
                  ? "border-red-500 dark:border-red-500 ring-2 ring-red-200 dark:ring-red-900/30"
                  : "border-slate-300 dark:border-slate-600"
              } bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all`}
              required
            />
            {touched.phoneNumber && errors.phoneNumber ? (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.phoneNumber}
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Include country code (e.g., +1 for US)
              </p>
            )}
          </div>

          {/* Date & Time */}
          <div className="mb-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="date"
                  className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2"
                >
                  Date
                </label>
                <input
                  type="date"
                  id="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  onBlur={() => handleBlur("date")}
                  min={new Date().toISOString().split("T")[0]}
                  className={`w-full px-4 py-3 rounded-xl border ${
                    (touched.date || touched.time) && errors.dateTime
                      ? "border-red-500 dark:border-red-500 ring-2 ring-red-200 dark:ring-red-900/30"
                      : "border-slate-300 dark:border-slate-600"
                  } bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all`}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="time"
                  className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2"
                >
                  Time
                </label>
                <input
                  type="time"
                  id="time"
                  name="time"
                  value={formData.time}
                  onChange={handleChange}
                  onBlur={() => handleBlur("time")}
                  className={`w-full px-4 py-3 rounded-xl border ${
                    (touched.date || touched.time) && errors.dateTime
                      ? "border-red-500 dark:border-red-500 ring-2 ring-red-200 dark:ring-red-900/30"
                      : "border-slate-300 dark:border-slate-600"
                  } bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all`}
                  required
                />
              </div>
            </div>
            {(touched.date || touched.time) && errors.dateTime && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {errors.dateTime}
              </p>
            )}
          </div>

          {/* Timezone */}
          <div className="mb-8">
            <label
              htmlFor="timezone"
              className="block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-2"
            >
              Timezone
            </label>
            <div className="relative">
              <input
                type="text"
                id="timezone"
                name="timezone"
                value={formData.timezone}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900/50 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                readOnly
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <svg
                  className="w-5 h-5 text-green-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Timezone from original reminder
            </p>
          </div>

          {/* API Error Message */}
          {errors.api && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
              <p className="text-sm text-red-600 dark:text-red-400 flex items-center">
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {errors.api}
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-4">
            <Link
              href="/dashboard"
              className="flex-1 py-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-900 dark:text-white rounded-xl font-semibold text-lg text-center transition-all"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex-1 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl font-semibold text-lg shadow-lg shadow-indigo-500/30 transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/40 hover:scale-[1.02] ${
                isSubmitting ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Updating...
                </span>
              ) : (
                "Update Reminder"
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
