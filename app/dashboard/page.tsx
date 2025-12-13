// --- File: app/dashboard/page.tsx (PERSISTENT LOCKOUT FIX) ---
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabaseClient'; 
import type { User } from '@supabase/supabase-js'; 
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

import AdminWidgets from './AdminWidgets';   
import PatientWidgets from './PatientWidgets'; 
import DoctorWidgets from './DoctorWidgets';
import NurseWidgets from './NurseWidgets';   
import MFAEnrollment from './MFAEnrollment';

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

  // --- PASSWORD & LOCKOUT STATE ---
  const [isPassOpen, setIsPassOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passLoading, setPassLoading] = useState(false);
  
  // New Lockout State
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<Date | null>(null);

  useEffect(() => {
    async function getUserData() {
      // 1. Check Local Storage for Lockout (The Fix)
      const storedLockout = localStorage.getItem('auth_lockout_until');
      const storedAttempts = localStorage.getItem('auth_failed_attempts');

      if (storedLockout) {
        const lockoutDate = new Date(storedLockout);
        if (new Date() < lockoutDate) {
          setLockoutUntil(lockoutDate);
        } else {
          // Expired, clear it
          localStorage.removeItem('auth_lockout_until');
          localStorage.removeItem('auth_failed_attempts');
        }
      }
      if (storedAttempts) {
        setFailedAttempts(parseInt(storedAttempts, 10));
      }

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

  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;

    // 1. CHECK LOCKOUT STATUS
    if (lockoutUntil) {
      const now = new Date();
      if (now < lockoutUntil) {
        const remaining = Math.ceil((lockoutUntil.getTime() - now.getTime()) / 1000);
        toast.error(`Too many attempts. Try again in ${remaining} seconds.`);
        return;
      } else {
        // Lockout expired, reset
        setLockoutUntil(null);
        setFailedAttempts(0);
        localStorage.removeItem('auth_lockout_until');
        localStorage.removeItem('auth_failed_attempts');
      }
    }

    setPassLoading(true);

    if (newPassword.length < 8) {
      toast.error("Weak Password", { description: "Password must be at least 8 characters long." });
      setPassLoading(false);
      return;
    }

    try {
      // 2. ATTEMPT RE-AUTH
      const { error: reAuthError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword
      });

      if (reAuthError) {
        // --- FAILED ATTEMPT LOGIC (PERSISTENT) ---
        const newFailCount = failedAttempts + 1;
        setFailedAttempts(newFailCount);
        localStorage.setItem('auth_failed_attempts', newFailCount.toString());
        
        if (newFailCount >= 3) {
           // Set lockout for 2 minutes
           const lockoutTime = new Date(Date.now() + 2 * 60 * 1000);
           setLockoutUntil(lockoutTime);
           localStorage.setItem('auth_lockout_until', lockoutTime.toISOString());
           toast.error("Maximum attempts reached. Locked for 2 minutes.");
        } else {
           toast.error(`Incorrect current password. ${3 - newFailCount} attempts remaining.`);
        }
        setPassLoading(false);
        return;
      }

      // 3. SUCCESS - Update Password
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;

      toast.success("Success", { description: "Password updated successfully!" });
      setIsPassOpen(false);
      setNewPassword('');
      setCurrentPassword('');
      // Reset Lockout
      setFailedAttempts(0);
      setLockoutUntil(null);
      localStorage.removeItem('auth_lockout_until');
      localStorage.removeItem('auth_failed_attempts');

    } catch (error: any) {
      toast.error("Error", { description: error.message });
    } finally {
      setPassLoading(false);
    }
  };

  if (loading || !profile) return <div>Loading...</div>;

  const isLocked = lockoutUntil && new Date() < lockoutUntil;

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      <header className="flex items-center justify-between p-4 border-b bg-white dark:bg-gray-800">
        <h1 className="text-xl font-bold">HealthCureAlpha</h1>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="font-semibold">{profile?.full_name}</div>
            <div className="text-sm text-gray-500">{user?.email}</div>
          </div>
          <Avatar><AvatarFallback>{profile?.full_name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
          
          <MFAEnrollment />

          <Dialog open={isPassOpen} onOpenChange={setIsPassOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">Change Pass</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Change Password</DialogTitle>
                <DialogDescription>Verify current password to proceed.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmitPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current-pass">Current Password</Label>
                  <Input 
                    id="current-pass" type="password" 
                    value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}
                    required disabled={!!isLocked}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-pass">New Password</Label>
                  <Input 
                    id="new-pass" type="password" 
                    value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars" minLength={8} required disabled={!!isLocked}
                  />
                </div>
                {isLocked && <p className="text-red-500 text-sm font-bold">Account Locked. Please wait.</p>}
                <DialogFooter>
                  <Button type="submit" disabled={passLoading || !!isLocked}>
                    {isLocked ? 'Locked' : passLoading ? 'Verifying...' : 'Update Password'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Button variant="destructive" size="sm" onClick={handleLogout}>Log Out</Button>
        </div>
      </header>

      <main className="p-8">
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