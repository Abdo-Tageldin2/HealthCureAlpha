// --- File: app/dashboard/MFAEnrollment.tsx (State Aware) ---
'use client';

import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger, 
  DialogDescription 
} from '@/components/ui/dialog';
import { toast } from 'sonner';

export default function MFAEnrollment() {
  const [factorId, setFactorId] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState('start'); // 'start' | 'scan' | 'done'
  const [isOpen, setIsOpen] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false); // <-- NEW State to track status

  // --- Check Status on Load ---
  useEffect(() => {
    checkMfaStatus();
  }, []);

  const checkMfaStatus = async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) {
      console.error("Error checking MFA:", error);
      return;
    }
    
    // Check if any factor is 'verified'
    const verifiedFactor = data.totp.find(f => f.status === 'verified');
    if (verifiedFactor) {
      setIsEnabled(true);
      setFactorId(verifiedFactor.id);
    } else {
      setIsEnabled(false);
    }
  };

  // --- 1. Start Enrollment ---
  const onEnroll = async () => {
    setError('');
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
    });

    if (error) {
      setError(error.message);
    } else {
      setFactorId(data.id);
      setQrCode(data.totp.uri);
      setStep('scan');
    }
  };

  // --- 2. Verify the Code to Enable ---
  const onEnable = async () => {
    setError('');
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code: verifyCode,
    });

    if (error) {
      setError(error.message);
      toast.error("Invalid Code. Try again.");
    } else {
      setStep('done');
      toast.success("2FA Enabled Successfully!");
      setIsEnabled(true); // Update state immediately
      setTimeout(() => setIsOpen(false), 2000);
    }
  };

  // --- 3. Disable MFA (New Feature) ---
  const onDisable = async () => {
    if (!confirm("Are you sure? Disabling 2FA makes your account less secure.")) return;
    
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("2FA Disabled.");
      setIsEnabled(false);
      setFactorId('');
      setStep('start');
      setIsOpen(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {isEnabled ? (
          // Show Green "Active" Button if enabled
          <Button variant="outline" className="border-green-600 text-green-600 hover:bg-green-50">
            ✅ 2FA Active
          </Button>
        ) : (
          // Show Normal "Enable" Button if disabled
          <Button variant="outline" size="sm">Enable 2FA</Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>Two-Factor Authentication</DialogTitle>
          <DialogDescription>
            {isEnabled ? "Manage your security settings." : "Secure your account by adding a second layer of protection."}
          </DialogDescription>
        </DialogHeader>

        {/* --- VIEW: ALREADY ENABLED --- */}
        {isEnabled && (
           <div className="space-y-4 py-4 text-center">
             <div className="p-4 bg-green-50 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">🛡️</span>
             </div>
             <p className="text-green-700 font-semibold text-lg">Your account is secure.</p>
             <p className="text-sm text-gray-500">
               Two-factor authentication is currently active. You will be asked for a code when you log in.
             </p>
             <Button variant="destructive" onClick={onDisable} className="w-full mt-4">
               Disable 2FA
             </Button>
           </div>
        )}

        {/* --- VIEW: SETUP WIZARD (If not enabled) --- */}
        {!isEnabled && (
          <>
            {step === 'start' && (
              <div className="space-y-4 py-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  You will need an authenticator app (like Google Authenticator) on your phone.
                </p>
                <Button onClick={onEnroll} className="w-full">Start Setup</Button>
                {error && <p className="text-red-500 text-sm">{error}</p>}
              </div>
            )}

            {step === 'scan' && (
              <div className="space-y-4 flex flex-col items-center py-4">
                <p className="text-sm text-center mb-2">
                  Scan this QR code with your authenticator app:
                </p>
                <div className="p-4 bg-white rounded-lg border border-gray-200">
                  <QRCodeSVG value={qrCode} size={180} />
                </div>
                
                <div className="w-full space-y-2 mt-4">
                  <Label htmlFor="code">Enter the 6-digit code from the app:</Label>
                  <Input 
                    id="code" 
                    placeholder="123456" 
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    className="text-center text-lg tracking-widest"
                    maxLength={6}
                  />
                </div>
                {error && <p className="text-red-500 text-sm text-center">{error}</p>}
                
                <Button onClick={onEnable} className="w-full mt-2">Verify & Activate</Button>
              </div>
            )}

            {step === 'done' && (
              <div className="py-8 text-center text-green-600 font-bold text-lg">
                ✅ 2FA is now active.
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}