# Green Hero - Clean & Green Challenge

A project for the Clean & Green hackathon.

## Tech Stack
- **Frontend**: React + TypeScript + Vite
- **Backend**: Supabase (Auth, Database)
- **Styling**: Vanilla CSS

## Setup

1. **Clone the repository**
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure Supabase**:
   The project is pre-configured with the Supabase URL and Anon Key in `src/supabase.ts`.
4. **Run development server**:
   ```bash
   npm run dev
   ```

## Supabase Schema
The project uses a `users` table for storing student profiles:
- `id`: UUID (references auth.users)
- `name`: Text
- `class`: Text
- `points`: Integer (default 0)
- `created_at`: Timestamp

## Key Features
- Anonymous sign-in for students.
- Simple dashboard for tracking green activities (coming soon).
- Points system for participants.
