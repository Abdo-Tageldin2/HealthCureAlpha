'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../lib/supabaseClient'; 

// UI Imports
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import TermsContent from '@/components/ui/TermsContent';

export default function Home() {
  const router = useRouter();

  // --- Form State ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Registration specific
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

  // --- MFA & Lockout Logic ---
  const [needsMfa, setNeedsMfa] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const [factors, setFactors] = useState<any[]>([]);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState<Date | null>(null);

  // 1. Check Lockout on Page Load
  useEffect(() => {
    const storedLockout = localStorage.getItem('login_lockout_until');
    const storedAttempts = localStorage.getItem('login_failed_attempts');

    if (storedLockout) {
      const lockoutDate = new Date(storedLockout);
      if (new Date() < lockoutDate) {
        setLockoutUntil(lockoutDate);
      } else {
        // Lockout expired, clear it
        localStorage.removeItem('login_lockout_until');
        localStorage.removeItem('login_failed_attempts');
        setFailedAttempts(0);
      }
    } else if (storedAttempts) {
      setFailedAttempts(parseInt(storedAttempts, 10));
    }
  }, []);

  // --- 2. SIGN UP VALIDATION ---
  const validateSignUp = () => {
    setErrorMessage(null);

    // Empty Checks
    if (!fullName.trim()) { setErrorMessage("Full Name is required."); return false; }
    if (!nationalId.trim()) { setErrorMessage("National ID is required."); return false; }
    if (!gender) { setErrorMessage("Gender is required."); return false; }
    if (!email.trim()) { setErrorMessage("Email is required."); return false; }
    if (!password) { setErrorMessage("Password is required."); return false; }
    
    // Role specific checks
    if (role === 'patient') {
        if (!dob) { setErrorMessage("Date of Birth is required."); return false; }
        if (!phone.trim()) { setErrorMessage("Phone number is required."); return false; }
    } else {
        if (!licenseNumber.trim()) { setErrorMessage("Medical License Number is required."); return false; }
    }

    // Format checks
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) { setErrorMessage("Invalid email format."); return false; }
    if (password.length < 6) { setErrorMessage("Password must be at least 6 characters."); return false; }

    return true;
  };

  const handleOpenTerms = () => {
    if (validateSignUp()) setIsPolicyOpen(true);
  };

  // --- 3. LOGIN LOGIC (RESTORED) ---
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    // Block if Locked Out
    if (lockoutUntil) {
      const now = new Date();
      if (now < lockoutUntil) {
        const remainingSeconds = Math.ceil((lockoutUntil.getTime() - now.getTime()) / 1000);
        toast.error(`Account locked. Try again in ${remainingSeconds} seconds.`);
        return;
      } else {
        setLockoutUntil(null);
        setFailedAttempts(0);
        localStorage.removeItem('login_lockout_until');
      }
    }

    setLoading(true);

    if (needsMfa) {
      // --- MFA VERIFICATION ---
      if (!mfaCode) { setErrorMessage("Please enter your 2FA code."); setLoading(false); return; }
      const factorId = factors[0]?.id;
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: factorId,
        code: mfaCode,
      });

      if (error) {
        setErrorMessage("Invalid Code. Please try again.");
        setLoading(false);
      } else {
        setFailedAttempts(0);
        localStorage.removeItem('login_failed_attempts');
        router.push('/dashboard');
      }

    } else {
      // --- STANDARD LOGIN ---
      const { error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (error) {
        const newFailCount = failedAttempts + 1;
        setFailedAttempts(newFailCount);
        localStorage.setItem('login_failed_attempts', newFailCount.toString());

        if (newFailCount >= 3) {
          const lockoutTime = new Date(Date.now() + 2 * 60 * 1000); // 2 mins
          setLockoutUntil(lockoutTime);
          localStorage.setItem('login_lockout_until', lockoutTime.toISOString());
          toast.error("Too many failed attempts. Locked for 2 minutes.");
          setErrorMessage("Account locked due to failed attempts.");
        } else {
          const trialsLeft = 3 - newFailCount;
          setErrorMessage(`Invalid credentials. ${trialsLeft} attempts remaining.`);
        }
        
        setLoading(false);
        return;
      }

      // Success - Clear failures
      setFailedAttempts(0);
      localStorage.removeItem('login_failed_attempts');

      // Check for MFA Factors
      const { data: factorsData, error: factorsError } = await supabase.auth.mfa.listFactors();
      if (factorsError) { router.push('/dashboard'); return; }

      const totpFactor = factorsData.totp.find(x => x.status === 'verified');
      if (totpFactor) {
        setFactors([totpFactor]);
        setNeedsMfa(true);
        setLoading(false);
        setErrorMessage(null);
        toast.info("Enter 2FA Code");
      } else {
        router.push('/dashboard');
      }
    }
  };

  // --- 4. SIGN UP LOGIC ---
  const handleSignUp = async () => {
    if (!validateSignUp()) return;

    setLoading(true);
    setErrorMessage(null);

    try {
      // Prepare metadata
      const metadata: { [key: string]: any } = { 
        full_name: fullName, 
        role: role, 
        gender: gender, 
        national_id_number: nationalId 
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
      toast.success("Account created! Please check your email.");
      // Optional: switch to login tab or clear form
      
    } catch (error: any) {
      console.error("Signup Error:", error);
      const msg = error.message?.toLowerCase() || "";

      // Duplicate Handling
      if (msg.includes("unique constraint") || msg.includes("duplicate key")) {
         setErrorMessage("Account creation failed. The Email or National ID is already registered.");
      } else if (msg.includes("already registered")) {
         setErrorMessage("This email is already in use.");
      } else {
         setErrorMessage(error.message || "An unexpected error occurred.");
      }
    } finally {
      setLoading(false);
    }
  };

  // --- 5. FORGOT PASSWORD LOGIC ---
  const handleForgotPassword = async () => {
    if (!resetEmail) { toast.error("Enter email."); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
      redirectTo: 'http://localhost:3000/dashboard/update-password',
    });
    if (error) toast.error(error.message);
    else { setIsForgotPassOpen(false); toast.success("Link sent!"); }
  };

  const isLocked = lockoutUntil && new Date() < lockoutUntil;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-gray-100 dark:bg-gray-900">
      <Tabs defaultValue="login" className="w-full max-w-md">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="login">Log In</TabsTrigger>
          <TabsTrigger value="signup">Sign Up</TabsTrigger>
        </TabsList>

        {/* --- LOGIN TAB (FULLY IMPLEMENTED) --- */}
        <TabsContent value="login">
          <Card>
            <form onSubmit={handleLogin}>
              <CardHeader>
                <CardTitle>HealthCureAlpha</CardTitle>
                <CardDescription>Welcome back. Log in to access your dashboard.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                
                {!needsMfa ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="login-email">Email</Label>
                      <Input 
                        id="login-email" type="email" placeholder="you@example.com" required
                        value={email} onChange={(e) => setEmail(e.target.value)} 
                        disabled={!!isLocked} 
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="login-password">Password</Label>
                        <button type="button" onClick={() => setIsForgotPassOpen(true)} className="text-xs text-blue-500 hover:underline">
                          Forgot Password?
                        </button>
                      </div>
                      <Input 
                        id="login-password" type="password" placeholder="••••••••" required
                        value={password} onChange={(e) => setPassword(e.target.value)} 
                        disabled={!!isLocked} 
                      />
                    </div>
                  </>
                ) : (
                  <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
                    <div className="p-3 bg-blue-50 text-blue-700 text-sm rounded-md border border-blue-100">
                      <strong>🔒 2FA Security Check</strong><br/>
                      Enter the 6-digit code from your app.
                    </div>
                    <Input 
                      value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} 
                      className="text-center tracking-widest text-lg" 
                      maxLength={6} autoFocus placeholder="000000"
                    />
                  </div>
                )}

                {isLocked && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded text-red-600 text-sm font-bold text-center animate-pulse">
                    ⛔ Account Temporarily Locked<br/>Please wait 2 minutes.
                  </div>
                )}

              </CardContent>
              <CardFooter className="flex-col">
                <Button type="submit" disabled={loading || !!isLocked} className="w-full">
                  {loading ? 'Verifying...' : (needsMfa ? 'Verify Code' : isLocked ? 'Locked' : 'Log In')}
                </Button>
                {errorMessage && (
                  <p className="mt-4 text-center text-sm font-medium text-red-500">{errorMessage}</p>
                )}
              </CardFooter>
            </form>
          </Card>
        </TabsContent>

        {/* --- SIGNUP TAB (WITH LATEST ADDITIONS) --- */}
        <TabsContent value="signup">
          <Card>
            <form onSubmit={(e) => e.preventDefault()}>
              <CardHeader>
                <CardTitle>Create Account</CardTitle>
                <CardDescription>Enter your details to get started.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
                
                {/* 1. Full Name */}
                <div className="space-y-2">
                  <Label>Full Name <span className="text-red-500">*</span></Label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="John Doe" />
                </div>

                {/* 2. National ID */}
                <div className="space-y-2">
                  <Label>National ID Number <span className="text-red-500">*</span></Label>
                  <Input 
                    value={nationalId} 
                    onChange={(e) => setNationalId(e.target.value)} 
                    placeholder="Enter National ID" 
                  />
                </div>

                {/* 3. Gender */}
                <div className="space-y-2">
                  <Label>Gender <span className="text-red-500">*</span></Label>
                  <Select onValueChange={setGender}>
                    <SelectTrigger><SelectValue placeholder="Select Gender" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {/* 4. Email */}
                <div className="space-y-2">
                  <Label>Email <span className="text-red-500">*</span></Label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="john@example.com" />
                </div>
                
                {/* 5. Password */}
                <div className="space-y-2">
                  <Label>Password <span className="text-red-500">*</span></Label>
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 characters" />
                </div>
                
                {/* 6. Role Selection */}
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select onValueChange={setRole} defaultValue="patient">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="patient">Patient</SelectItem>
                      <SelectItem value="doctor">Doctor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {role === 'patient' ? (
                   <>
                     <div className="space-y-2">
                        <Label>Date of Birth <span className="text-red-500">*</span></Label>
                        <Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} />
                     </div>
                     <div className="space-y-2">
                        <Label>Phone Number <span className="text-red-500">*</span></Label>
                        <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+123..." />
                     </div>
                   </>
                ) : (
                   <div className="space-y-2">
                      <Label>Medical License Number <span className="text-red-500">*</span></Label>
                      <Input value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} />
                   </div>
                )}
              </CardContent>
              <CardFooter className="flex-col">
                <Button type="button" onClick={handleOpenTerms} className="w-full">
                  Create Account
                </Button>
                {errorMessage && (
                  <p className="text-red-600 font-semibold text-sm mt-3 text-center border border-red-200 bg-red-50 p-2 rounded">
                    ⚠️ {errorMessage}
                  </p>
                )}
              </CardFooter>
            </form>
          </Card>
        </TabsContent>
      </Tabs>
      
      {/* Forgot Password Modal */}
      <Dialog open={isForgotPassOpen} onOpenChange={setIsForgotPassOpen}>
        <DialogContent>
           <DialogHeader><DialogTitle>Reset Password</DialogTitle></DialogHeader>
           <Input placeholder="Enter your email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />
           <DialogFooter><Button onClick={handleForgotPassword}>Send Reset Link</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Terms Modal */}
      <Dialog open={isPolicyOpen} onOpenChange={setIsPolicyOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Terms</DialogTitle></DialogHeader>
          <TermsContent />
          <DialogFooter><Button onClick={handleSignUp} disabled={loading}>Agree</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}