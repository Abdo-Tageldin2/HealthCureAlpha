// --- File: app/page.tsx ---
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabaseClient'; 

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';

function PolicyText() {
  return (
    <div className="space-y-4 text-sm text-gray-700 dark:text-gray-300">
      <p>By creating an account, you agree to our mandatory Security Policy...</p>
      {/* ... truncated for brevity, keep your full text here ... */}
    </div>
  );
}

export default function Home() {
  const router = useRouter();

  // --- Form State ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // ... Registration fields ...
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('patient');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [gender, setGender] = useState('');
  const [nationalId, setNationalId] = useState('');
  
  // --- UI State ---
  const [isPolicyOpen, setIsPolicyOpen] = useState(false);
  const [isForgotPassOpen, setIsForgotPassOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // --- NEW: MFA State ---
  const [needsMfa, setNeedsMfa] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [factors, setFactors] = useState<any[]>([]);

  // --- Handle Login (UPDATED FOR 2FA) ---
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    if (needsMfa) {
      // --- PHASE 2: VERIFY MFA CODE ---
      if (!mfaCode) {
        setErrorMessage("Please enter your 2FA code.");
        setLoading(false);
        return;
      }

      const factorId = factors[0]?.id;
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: factorId,
        code: mfaCode,
      });

      if (error) {
        setErrorMessage(error.message);
        setLoading(false);
      } else {
        // Success!
        router.push('/dashboard');
      }

    } else {
      // --- PHASE 1: EMAIL & PASSWORD ---
      const { error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (error) {
        setErrorMessage(error.message);
        setLoading(false);
        return;
      }

      // Check if the user has MFA enabled
      const { data: factorsData, error: factorsError } = await supabase.auth.mfa.listFactors();
      
      if (factorsError) {
        // Fallback if something goes wrong checking factors
        router.push('/dashboard'); 
        return;
      }

      const totpFactor = factorsData.totp.find(x => x.status === 'verified');

      if (totpFactor) {
        // MFA is enabled! Show code input.
        setFactors([totpFactor]);
        setNeedsMfa(true);
        setLoading(false);
        setErrorMessage(null);
      } else {
        // No MFA? Just go to dashboard.
        router.push('/dashboard');
      }
    }
  };

  const handleForgotPassword = async () => {
    if (!resetEmail) { toast.error("Enter email."); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
      redirectTo: 'http://localhost:3000/dashboard/update-password',
    });
    if (error) toast.error(error.message);
    else { setIsForgotPassOpen(false); toast.success("Link sent!"); }
  };

  const handleSignUp = async () => {
    // ... (Keep your existing signup logic here) ...
    setLoading(true);
    setErrorMessage(null);
    try {
      const metadata: { [key: string]: any } = { 
        full_name: fullName, role: role, gender: gender, national_id_number: nationalId
      };
      if (role === 'patient') {
        metadata.phone_number = phone;
        metadata.date_of_birth = dob;
      } else {
        metadata.medical_license_number = licenseNumber;
      }
      const { error } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: { data: metadata },
      });
      if (error) throw error;
      setIsPolicyOpen(false);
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
                <CardDescription>Welcome back. Log in to access your dashboard.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                
                {/* Show Email/Pass ONLY if MFA is NOT required yet */}
                {!needsMfa && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="login-email">Email</Label>
                      <Input id="login-email" type="email" placeholder="you@example.com" required
                        value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="login-password">Password</Label>
                        <button type="button" onClick={() => setIsForgotPassOpen(true)} className="text-xs text-blue-500 hover:underline">
                          Forgot Password?
                        </button>
                      </div>
                      <Input id="login-password" type="password" placeholder="••••••••" required
                        value={password} onChange={(e) => setPassword(e.target.value)} />
                    </div>
                  </>
                )}

                {/* Show MFA Code Input ONLY if MFA IS required */}
                {needsMfa && (
                  <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
                    <div className="p-3 bg-blue-50 text-blue-700 text-sm rounded-md border border-blue-100">
                      <strong>🔒 2FA Security Check</strong>
                      <br/>
                      Please enter the 6-digit code from your authenticator app.
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="mfa-code">Authentication Code</Label>
                      <Input 
                        id="mfa-code" 
                        type="text" 
                        placeholder="123456" 
                        className="text-center text-xl tracking-widest"
                        maxLength={6}
                        autoFocus
                        value={mfaCode} 
                        onChange={(e) => setMfaCode(e.target.value)} 
                      />
                    </div>
                  </div>
                )}

              </CardContent>
              <CardFooter className="flex-col items-start">
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? 'Verifying...' : (needsMfa ? 'Verify Code' : 'Log In')}
                </Button>
                {errorMessage && (
                  <p className="mt-4 text-center text-sm font-medium text-red-500">{errorMessage}</p>
                )}
              </CardFooter>
            </form>
          </Card>
        </TabsContent>

        {/* --- SIGN UP TAB (Unchanged, reusing your logic) --- */}
        <TabsContent value="signup">
          <Card>
            <form onSubmit={(e) => e.preventDefault()}>
              <CardHeader>
                <CardTitle>Create an Account</CardTitle>
                <CardDescription>Enter your details to get started.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* ... (Keep your existing sign-up fields here) ... */}
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input id="name" type="text" placeholder="Dr. John Doe" required
                    value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input id="signup-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <Input id="signup-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Select onValueChange={setRole} defaultValue="patient">
                    <SelectTrigger><SelectValue placeholder="Select Role" /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="patient">Patient</SelectItem>
                        <SelectItem value="doctor">Doctor</SelectItem>
                        <SelectItem value="nurse">Nurse</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {/* (Add other fields back if needed: gender, nationalId, phone, etc.) */}
                
              </CardContent>
              <CardFooter className="flex-col items-start">
                <Button type="button" onClick={() => setIsPolicyOpen(true)} disabled={loading} className="w-full">
                  Create Account
                </Button>
              </CardFooter>
            </form>
          </Card>
        </TabsContent>
      </Tabs>

      {/* --- Forgot Password Modal --- */}
      <Dialog open={isForgotPassOpen} onOpenChange={setIsForgotPassOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reset Password</DialogTitle></DialogHeader>
          <Input placeholder="Email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />
          <DialogFooter>
            <Button onClick={handleForgotPassword}>Send Link</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* --- Policy Modal --- */}
      <Dialog open={isPolicyOpen} onOpenChange={setIsPolicyOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Security Policy</DialogTitle></DialogHeader>
          <div className="h-40 overflow-y-auto"><PolicyText /></div>
          <DialogFooter>
            <Button onClick={handleSignUp}>Agree & Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}