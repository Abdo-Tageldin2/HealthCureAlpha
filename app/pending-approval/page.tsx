// --- File: app/pending-approval/page.tsx ---
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export default function PendingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-gray-100 dark:bg-gray-900">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Account Pending Approval</CardTitle>
          <CardDescription>
            Thank you for registering.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p>
            Your account as a <strong>Doctor/Nurse</strong> requires manual verification
            by an administrator to ensure security and compliance.
          </p>
          <p className="mt-4">
            An administrator has been notified. You will be able to log in
            once your account has been approved.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}