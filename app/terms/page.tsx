// --- File: app/terms/page.tsx ---

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';

// This is a Server Component, so no 'use client' is needed.
export default function TermsPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 md:p-24 bg-gray-100 dark:bg-gray-900">
      <Card className="w-full max-w-3xl">
        <CardHeader>
          <CardTitle className="text-3xl">
            HealthCureAlpha Terms of Service & Security Policy
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 text-gray-700 dark:text-gray-300">
          
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg dark:bg-blue-900/20 dark:border-blue-700">
            <p className="font-bold text-blue-800 dark:text-blue-300">CISO Project Note:</p>
            <p className="text-sm text-blue-700 dark:text-blue-400">
              This is a template. For your university project, you should
              expand on these sections, explaining *how* our app
              enforces these rules (e.g., RLS, role-based access, audit trails).
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-xl font-semibold">1. Introduction</h2>
            <p>
              Welcome to HealthCureAlpha. By creating an account, you
              ("User") agree to these Terms of Service and our mandatory
              Security Policy. You are accessing a system containing highly
              sensitive Patient Health Information (PHI) and Personally
              Identifiable Information (PII). You are legally and ethically
              bound to protect this data in accordance with HIPAA and other
              applicable laws.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-semibold">2. Data We Collect</h2>
            <p>
              We collect the minimum data necessary to perform your role:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>All Users:</strong> Full Name, Email, National ID Number,
                Gender. Your agreement to this policy is timestamped and
                audited.
              </li>
              <li>
                <strong>Patients:</strong> Date of Birth, Phone Number, and your
                complete health history as created by our staff.
              </li>
              <li>
                <strong>Staff (Doctors/Nurses):</strong> Your Medical License
                Number for verification.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-semibold">3. Security & Access Control (HIPAA)</h2>
            <p>
              Our system is built on a "Zero Trust" model. All permissions
              are enforced by **Role-Based Access Control (RBAC)** at the
              database level.
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>Principle of Least Privilege:</strong> You can only
                see and modify the data you are explicitly authorized to access.
              </li>
              <li>
                <strong>Patients:</strong> You are granted read-access to
                *your own* health records and the contact information of
                *your assigned* care team. You cannot see any other patient's
                data.
              </li>
              <li>
                <strong>Staff:</strong> You are granted read/write-access
                *only* to the patients you are directly assigned to by an
                Admin. You cannot see records for any other patient.
              </li>
              <li>
                <strong>Admins:</strong> You are granted permission to manage
                user accounts and provision access (assign staff to patients).
                You have **no access** to any patient health data.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-semibold">4. Your Responsibilities as a User</h2>
            <p>
              You are the first and most important line of defense.
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                You agree to use a strong, unique password.
              </li>
              <li>
                You agree to *never* share your account credentials.
              </li>
              <li>
                You agree to log out after every session.
              </li>
              <li>
                All actions that create or modify health data are logged
                with your user ID and a timestamp. You are accountable for all
                actions taken with your account.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-xl font-semibold">5. Acceptance of Terms</h2>
            <p>
              By checking the "I agree" box on the sign-up page, you
              confirm that you have read, understood, and agree to be bound by
              this policy. Your consent is electronically signed and
              timestamped in our database.
            </p>
          </section>
        </CardContent>
        <CardFooter className="flex justify-center">
          <Button asChild>
            <Link href="/">Back to Login Page</Link>
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}