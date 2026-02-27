import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://gwxvbvvxicbfsqultjqh.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd3eHZidnZ4aWNiZnNxdWx0anFoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIyMDIzMjYsImV4cCI6MjA4Nzc3ODMyNn0.tUI8_E4Z6ba-OqqR6v8_zw69gk68tOI3oOfaC6pHsoc';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
