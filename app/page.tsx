// --- File: app/page.tsx (WITH CONFIRMATION MODAL) ---
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabaseClient'; 

// --- Import our shadcn/ui components ---
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
// NEW imports for the modal
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';

// --- This is the policy text, moved from the terms page ---
function PolicyText() {
  return (
    <div className="space-y-4 text-sm text-gray-700 dark:text-gray-300">
      <p>
        By creating an account, you ("User") agree to these Terms of Service and
        our mandatory Security Policy. You are accessing a system containing
        highly sensitive Patient Health Information (PHI) and Personally
        Identifiable Information (PII). You are legally and ethically
        bound to protect this data in accordance with HIPAA and other
        applicable laws.
      </p>
      <section className="space-y-1">
        <h3 className="font-semibold">Data We Collect</h3>
        <p>
          We collect the minimum data necessary to perform your role,
          including: Full Name, Email, National ID Number, Gender, Date of
          Birth, Phone Number, and (if applicable) Medical License Number.
          Your agreement to this policy is timestamped and audited.
        </p>
      </section>
      <section className="space-y-1">
        <h3 className="font-semibold">Security & Access Control (HIPAA)</h3>
        <p>
          Our system is built on a "Zero Trust" model with Role-Based
          Access Control (RBAC) at the database level.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Patients:</strong> You can only read *your own* records and
            *your assigned* care team's contact info.
          </li>
          <li>
            <strong>Staff:</strong> You can only read/write records for
            patients *you are assigned to*.
          </li>
          <li>
            <strong>Admins:</strong> You can manage users but have *no access*
            to any patient health data.
          </li>
        </ul>
      </section>
      <section className="space-y-1">
        <h3 className="font-semibold">Your Responsibilities</h3>
        <p>
          You agree to use a strong password, never share your account, and
          log out after every session. All actions are logged.
        </p>
      </section>
    </div>
  );
}


export default function Home() {
  const router = useRouter();

  // --- Form Fields State ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('patient');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [gender, setGender] = useState('');
  const [nationalId, setNationalId] = useState('');
  
  // --- NEW: State for the confirmation modal ---
  const [isModalOpen, setIsModalOpen] = useState(false);

  // --- UI State ---
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // --- Handle Login (unchanged) ---
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });
      if (error) throw error;
      router.push('/dashboard');
    } catch (error: any) {
      setErrorMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // --- Handle Sign Up (CHANGED) ---
  // This is no longer triggered by 'onSubmit', but by the modal button
  const handleSignUp = async () => {
    setLoading(true);
    setErrorMessage(null);

    try {
      // 1. Check for universal fields
      if (!gender || !nationalId || !fullName || !email || !password) {
        throw new Error('All fields are required to sign up.');
      }
      
      // 2. Build the metadata
      const metadata: { [key: string]: any } = { 
        full_name: fullName, 
        role: role,
        gender: gender,
        national_id_number: nationalId
      };
      if (role === 'patient') {
        if (!phone || !dob) throw new Error('Phone and Date of Birth are required.');
        metadata.phone_number = phone;
        metadata.date_of_birth = dob;
      } else if (role === 'doctor' || role === 'nurse') {
        if (!licenseNumber) throw new Error('Medical License Number is required.');
        metadata.medical_license_number = licenseNumber;
      }

      // 4. Call Supabase auth.signUp
      const { data, error } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: { data: metadata },
      });
      if (error) throw error;

      // Success!
      setIsModalOpen(false); // Close the modal
      alert('Sign up successful! You can now log in.');
      
    } catch (error: any) {
      setErrorMessage(error.message);
      // Don't close the modal, let them see the error
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 md:p-24 bg-gray-100 dark:bg-gray-900">
      <Tabs defaultValue="login" className="w-full max-w-md">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="login">Log In</TabsTrigger>
          <TabsTrigger value="signup">Sign Up</TabsTrigger>
        </TabsList>
        
        {/* --- LOGIN TAB --- */}
        <TabsContent value="login">
          <Card>
            <form onSubmit={handleLogin}>
              <CardHeader>
                <CardTitle>HealthCureAlpha Portal</CardTitle>
                <CardDescription>
                  Welcome back. Log in to access your dashboard.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input id="login-email" type="email" placeholder="you@example.com" required
                    value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <Input id="login-password" type="password" placeholder="••••••••" required
                    value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
              </CardContent>
              <CardFooter className="flex-col items-start">
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? 'Logging In...' : 'Log In'}
                </Button>
                {errorMessage && (
                  <p className="mt-4 text-center text-sm font-medium text-red-500">
                    {errorMessage}
                  </p>
                )}
              </CardFooter>
            </form>
          </Card>
        </TabsContent>

        {/* --- SIGN UP TAB --- */}
        <TabsContent value="signup">
          <Card>
            {/* This form no longer submits. It just holds the data. */}
            <form onSubmit={(e) => e.preventDefault()}>
              <CardHeader>
                <CardTitle>Create an Account</CardTitle>
                <CardDescription>
                  Enter your details to get started. All fields are required.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                
                {/* --- All the existing form fields... --- */}
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" type="text" placeholder="Dr. John Doe" required
                    value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input id="signup-email" type="email" placeholder="you@example.com" required
                    value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password (min. 6 characters)</Label>
                  <Input id="signup-password" type="password" placeholder="••••••••" required minLength={6}
                    value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select onValueChange={setGender} value={gender}>
                    <SelectTrigger id="gender" className="w-full">
                      <SelectValue placeholder="Select your gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                      <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="national-id">National ID Number</Label>
                  <Input id="national-id" type="text" placeholder="e.g., 123-45-678" required
                    value={nationalId} onChange={(e) => setNationalId(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">I am a...</Label>
                  <Select onValueChange={setRole} defaultValue="patient">
                    <SelectTrigger id="role" className="w-full">
                      <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="patient">Patient</SelectItem>
                      <SelectItem value="doctor">Doctor</SelectItem>
                      <SelectItem value="nurse">Nurse</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {role === 'patient' && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="dob">Date of Birth</Label>
                      <Input id="dob" type="date" required
                        value={dob} onChange={(e) => setDob(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input id="phone" type="tel" placeholder="(555) 123-4567" required
                        value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                  </>
                )}
                {(role === 'doctor' || role === 'nurse') && (
                  <div className="space-y-2">
                    <Label htmlFor="license">Medical License Number</Label>
                    <Input id="license" type="text" placeholder="G-123456" required
                      value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} />
                  </div>
                )}
                {/* --- Checkbox is GONE from here --- */}
              </CardContent>
              <CardFooter className="flex-col items-start">
                <Button 
                  type="button" // <-- CHANGED
                  onClick={() => setIsModalOpen(true)} // <-- CHANGED
                  disabled={loading} 
                  className="w-full"
                >
                  Create Account
                </Button>
                {/* Form-level errors (like 'All fields required') 
                    will now appear inside the modal. */}
              </CardFooter>
            </form>
          </Card>
        </TabsContent>
      </Tabs>

      {/* --- NEW: The Confirmation Modal --- */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="text-2xl">Terms of Service & Security Policy</DialogTitle>
            <DialogDescription>
              Please read and agree to the following terms before creating
              your account.
            </DialogDescription>
          </DialogHeader>
          
          {/* Scrollable policy text */}
          <div className="max-h-[400px] overflow-y-auto space-y-4 p-4 border rounded-md">
            <PolicyText />
          </div>

          {/* Show errors (like "All fields required") inside the modal */}
          {errorMessage && (
            <p className="text-center text-sm font-medium text-red-500">
              {errorMessage}
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSignUp} // <-- The REAL submit button
              disabled={loading}
            >
              {loading ? 'Creating...' : 'I Agree & Create Account'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}