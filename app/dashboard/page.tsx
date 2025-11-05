// --- File: app/dashboard/page.tsx (CLEANED) ---
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient'; 
import type { User } from '@supabase/supabase-js'; 

// --- Import our shadcn/ui components ---
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

// --- Import our NEW Role-Based Widgets ---
import AdminWidgets from './AdminWidgets';   // <-- NEW
import PatientWidgets from './PatientWidgets'; // <-- NEW
import StaffWidgets from './StaffWidgets';   // <-- NEW

// --- Define a type for our Profile data ---
type Profile = {
  id: string;
  full_name: string;
  role: 'patient' | 'doctor' | 'nurse' | 'admin';
};

export default function DashboardPage() {
  const router = useRouter();
  
  // --- State Hooks ---
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // --- Data Fetching Effect ---
  useEffect(() => {
    async function getUserData() {
      // 1. Get the current logged-in user
      const { data: { user }, error: authError } = await supabase.auth.getUser();

      if (authError || !user) {
        router.push('/');
        return;
      }
      
      // 2. If user is found, get their profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError) {
        console.error('Error fetching profile:', profileError);
        setLoading(false);
        router.push('/'); 
      } else if (profileData) {
        // 3. We have a user AND a profile!
        setUser(user);
        setProfile(profileData as Profile);
        setLoading(false);
      }
    }

    getUserData();
  }, [router]);

  // --- Handle Log Out ---
  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/'); 
  };

  // --- Show Loading State ---
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="text-lg">Loading your secure dashboard...</div>
      </main>
    );
  }

  // --- Main Dashboard View ---
  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      
      {/* --- Header --- */}
      <header className="flex items-center justify-between p-4 border-b bg-white dark:bg-gray-800">
        <h1 className="text-xl font-bold">HealthCureAlpha</h1>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="font-semibold">{profile?.full_name}</div>
            <div className="text-sm text-gray-500">{user?.email}</div>
          </div>
          <Avatar>
            {/* <AvatarImage src="URL_TO_PROFILE_PIC_IF_YOU_HAD_ONE" /> */}
            <AvatarFallback>
              {profile?.full_name.slice(0, 2).toUpperCase() || '??'}
            </AvatarFallback>
          </Avatar>
          <Button variant="outline" onClick={handleLogout}>Log Out</Button>
        </div>
      </header>

      {/* --- Main Content --- */}
      <main className="p-8">
        <h2 className="text-3xl font-bold mb-6">
          {/* Capitalize the first letter of the role */}
          Welcome to your {profile ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : 'User'} Dashboard
        </h2>
        
        {/* --- Role-Based Conditional Rendering --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* This is now much cleaner. 
            We just show the component that matches the user's role.
          */}
          {profile?.role === 'patient' && <PatientWidgets />}
          {(profile?.role === 'doctor' || profile?.role === 'nurse') && <StaffWidgets />}
          {profile?.role === 'admin' && <AdminWidgets />}
        </div>
      </main>
    </div>
  );
}