// --- File: app/dashboard/page.tsx ---
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient'; 
import type { User } from '@supabase/supabase-js'; 
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import AdminWidgets from './AdminWidgets';   
import PatientWidgets from './PatientWidgets'; 
import DoctorWidgets from './DoctorWidgets';
import NurseWidgets from './NurseWidgets';   
import MFAEnrollment from './MFAEnrollment'; // <-- NEW IMPORT

type Profile = {
  id: string;
  full_name: string;
  role: 'patient' | 'doctor' | 'nurse' | 'admin';
  is_verified: boolean;
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getUserData() {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        router.push('/');
        return;
      }
      
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError) {
        console.error('Error fetching profile:', profileError);
        await supabase.auth.signOut(); 
        router.push('/'); 
        return;
      }

      if (profileData.role !== 'patient' && profileData.role !== 'admin' && profileData.is_verified === false) {
        await supabase.auth.signOut(); 
        router.push('/pending-approval'); 
        return;
      }
      
      setUser(user);
      setProfile(profileData as Profile);
      setLoading(false);
    }
    getUserData();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/'); 
  };

  const handleChangePassword = async () => {
    const newPassword = prompt("Enter your new password (min 6 chars):");
    if (!newPassword) return;
    if (newPassword.length < 6) {
      alert("Password must be at least 6 characters.");
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      alert("Error changing password: " + error.message);
    } else {
      alert("Password updated successfully!");
    }
  };

  if (loading || !profile) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="text-lg">Loading your secure dashboard...</div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <header className="flex items-center justify-between p-4 border-b bg-white dark:bg-gray-800">
        <h1 className="text-xl font-bold">HealthCureAlpha</h1>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="font-semibold">{profile?.full_name}</div>
            <div className="text-sm text-gray-500">{user?.email}</div>
          </div>
          <Avatar>
            <AvatarFallback>
              {profile?.full_name.slice(0, 2).toUpperCase() || '??'}
            </AvatarFallback>
          </Avatar>
          
          {/* --- NEW: MFA Button --- */}
          <MFAEnrollment />

          <Button variant="outline" size="sm" onClick={handleChangePassword}>
            Change Pass
          </Button>
          <Button variant="destructive" size="sm" onClick={handleLogout}>
            Log Out
          </Button>
        </div>
      </header>

      <main className="p-8">
        <h2 className="text-3xl font-bold mb-6">
          Welcome to your {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)} Dashboard
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:col-span-3 gap-6">
          {profile.role === 'patient' && <PatientWidgets />}
          {profile.role === 'doctor' && <DoctorWidgets />}
          {profile.role === 'nurse' && <NurseWidgets />}
          {profile.role === 'admin' && <AdminWidgets />}
        </div>
      </main>
    </div>
  );
}