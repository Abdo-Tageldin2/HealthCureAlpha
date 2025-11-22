// --- File: components/ui/AutoLogout.tsx ---
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
// FIX 1: Use relative path to get to lib folder (up two levels)
import { supabase } from '../../lib/supabaseClient';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
// FIX 2: Use relative path for the alert dialog (it's in the same folder)
} from './alert-dialog';

// SETTINGS:
// Change this to 15 * 60 * 1000 (15 mins) for real life.
const TIMEOUT_MS = 60 * 1000; // 1 Minute (For Demo)
const WARNING_MS = 10 * 1000; // Show warning 10 seconds before logout.

export default function AutoLogout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [lastActivity, setLastActivity] = useState(Date.now());
  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    // 1. Define events that count as "activity"
    const handleActivity = () => {
      setLastActivity(Date.now());
      setShowWarning(false);
    };

    // 2. Listen for these events
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('click', handleActivity);
    window.addEventListener('scroll', handleActivity);

    // 3. The "Ticker" - Checks every second
    const intervalId = setInterval(() => {
      const now = Date.now();
      const timeSinceLastActivity = now - lastActivity;

      // Case A: Time to Logout
      if (timeSinceLastActivity > TIMEOUT_MS) {
        handleLogout();
      }
      // Case B: Time to Show Warning
      else if (timeSinceLastActivity > (TIMEOUT_MS - WARNING_MS)) {
        setShowWarning(true);
      }
    }, 1000);

    // Cleanup when component unmounts
    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      clearInterval(intervalId);
    };
  }, [lastActivity]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/'); // Send back to login
  };

  return (
    <>
      {children}

      {/* The Warning Modal */}
      <AlertDialog open={showWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Session Timeout Imminent</AlertDialogTitle>
            <AlertDialogDescription>
              You have been inactive for a while. To protect patient data, 
              you will be logged out in a few seconds. 
              Move your mouse or click to stay logged in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setLastActivity(Date.now())}>
              I'm still here
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}