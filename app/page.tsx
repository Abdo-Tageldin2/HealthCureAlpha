// --- File: app/page.tsx (WITH CONSENT) ---
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link'; // Import Link for the policy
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
import { Checkbox } from '@/components/ui/checkbox'; // <-- NEW IMPORT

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
  
  // --- NEW: State for the checkbox ---
  const [agreed, setAgreed] = useState(false);

  // --- UI State ---
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // --- Handle Login ---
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

  // --- Handle Sign Up ---
  const handleSignUp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    // Frontend validation. We already know 'agreed' is true 
    // because the button wouldn't be clickable otherwise.

    try {
      // 1. Check for universal fields
      if (!gender || !nationalId || !fullName) {
        throw new Error('Full Name, Gender, and National ID are required.');
      }
      // ... (rest of the metadata building) ...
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
      alert('Sign up successful! You can now log in.');
      
    } catch (error: any) {
      setErrorMessage(error.message);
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
            <form onSubmit={handleSignUp}>
              <CardHeader>
                <CardTitle>Create an Account</CardTitle>
                <CardDescription>
                  Enter your details to get started. All fields are required.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                
                {/* --- All the existing fields (name, email, etc) --- */}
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

                {/* --- NEW: The Checkbox --- */}
                <div className="flex items-center space-x-2 border-t pt-4">
                  <Checkbox 
                    id="terms" 
                    checked={agreed}
                    onCheckedChange={(checked) => setAgreed(checked as boolean)}
                  />
                  <Label
                    htmlFor="terms"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    I agree to the 
                    <Link href="/terms" className="underline text-blue-500 hover:text-blue-600">
                      Terms & Security Policy
                    </Link>
                  </Label>
                </div>

              </CardContent>
              <CardFooter className="flex-col items-start">
                <Button 
                  type="submit" 
                  // --- THIS IS THE NEW LOGIC ---
                  disabled={loading || !agreed} 
                  className="w-full"
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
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
      </Tabs>
    </main>
  );
}