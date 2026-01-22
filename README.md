# RemindMe - Frontend

A modern, beautiful reminder application built with Next.js 14+ that delivers smart reminders via phone calls.

## Features

✨ **Beautiful UI/UX**
- Modern gradient design with light/dark theme support
- Responsive layout for all screen sizes
- Smooth animations and transitions
- Live countdown timers that update every second

📱 **Reminder Management**
- Create reminders with title, message, phone number, date/time, and timezone
- View reminders in card or calendar mode
- Edit and delete existing reminders
- Search reminders by title or message
- Filter by status (All/Pending/Completed/Failed)

🌍 **Timezone Support**
- Automatic timezone detection
- Store reminders in local timezone
- Accurate countdown calculations

🎨 **Theme Customization**
- Light and dark mode support
- Persisted theme preference
- Smooth theme transitions

## Tech Stack

- **Framework:** Next.js 14+ (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI:** Custom components with dark mode support
- **State Management:** React Hooks (useState, useEffect)
- **Routing:** Next.js App Router with dynamic routes

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Backend server running on `http://localhost:8000`

### Installation

1. Install dependencies:

```bash
npm install
```

2. Run the development server:

```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

### Build for Production

```bash
npm run build
npm start
```

## Project Structure

```
frontend/
├── src/
│   └── app/
│       ├── page.tsx              # Landing page
│       ├── layout.tsx            # Root layout
│       ├── globals.css           # Global styles
│       ├── icon.tsx              # Dynamic favicon
│       ├── apple-icon.tsx        # Apple touch icon
│       ├── favicon.ico           # Favicon file
│       ├── create/
│       │   └── page.tsx          # Create reminder page
│       ├── dashboard/
│       │   └── page.tsx          # Dashboard with card/calendar views
│       └── edit/
│           └── [id]/
│               └── page.tsx      # Edit reminder page
├── public/                       # Static assets
├── tailwind.config.ts            # Tailwind configuration with dark mode
├── next.config.ts                # Next.js configuration
├── package.json                  # Dependencies
└── tsconfig.json                 # TypeScript configuration
```

## Available Pages

- `/` - Landing page with features and CTAs
- `/create` - Create new reminder with form validation
- `/dashboard` - View and manage reminders (card/calendar mode)
- `/edit/[id]` - Edit existing reminder

## Key Features

### Form Validation
- Required field validation
- Phone number format validation (with country code)
- Future date/time validation
- Real-time error messages

### Dashboard Views
- **Card View:** Grid layout with status badges and action buttons
- **Calendar View:** Monthly calendar with reminders displayed on dates
- **Status Filters:** All, Pending, Completed, Failed
- **Search:** Filter by title or message

### Live Countdown
- Updates every second
- Shows days, hours, minutes, seconds
- Color-coded by urgency (gray → indigo → orange → red)
- Shows "Past due" for expired reminders

### Theme System
- Light/dark mode toggle on all pages using Tailwind's dark mode
- Configured with `darkMode: "class"` in tailwind.config.ts
- Dark mode classes applied throughout the application

## Environment Variables

No environment variables needed for frontend. Backend API URL is hardcoded to `http://localhost:8000`.

For production, update API URLs in:
- `src/app/create/page.tsx`
- `src/app/dashboard/page.tsx`
- `src/app/edit/[id]/page.tsx`

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript](https://www.typescriptlang.org/docs/)

## Deploy on Vercel

The easiest way to deploy is using [Vercel](https://vercel.com):

1. Push your code to GitHub
2. Import the project in Vercel
3. Configure environment variables if needed
4. Deploy!

## License

MIT
