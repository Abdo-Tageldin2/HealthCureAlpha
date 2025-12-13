// --- File: app/terms/page.tsx ---
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import TermsContent from '@/components/ui/TermsContent'; // <-- Import the new component

export default function TermsPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 md:p-24 bg-gray-100 dark:bg-gray-900">
      <Card className="w-full max-w-3xl">
        <CardHeader>
          <CardTitle className="text-3xl">
            HealthCureAlpha Terms of Service & Security Policy
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Reuse the content here */}
          <TermsContent />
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