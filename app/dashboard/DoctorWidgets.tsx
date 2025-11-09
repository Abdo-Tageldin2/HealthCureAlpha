// --- File: app/dashboard/DoctorWidgets.tsx (FINAL, NO-LOOP) ---
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import type { User } from '@supabase/supabase-js';
import AppointmentList from './AppointmentList'; // <-- This should be here

// --- Type for a Patient's profile (unchanged) ---
type PatientProfile = {
  id: string;
  full_name: string;
  email: string;
  phone_number: string;
  date_of_birth: string;
};

// --- "Add Record" Form (SIMPLIFIED FOR DOCTOR) ---
function AddRecordForm({
  patient,
  staffUser,
  onClose,
}: {
  patient: PatientProfile;
  staffUser: User;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [diagnosis, setDiagnosis] = useState('');
  const [summary, setSummary] = useState(''); // Only summary

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagnosis) {
      toast.error("Error", { description: "Primary Diagnosis is required." });
      return;
    }
    setLoading(true);

    try {
      // 1. Create the Hospital Stay
      const { data: newStay, error: stayError } = await supabase
        .from('hospital_stays')
        .insert({
          patient_id: patient.id,
          admission_date: new Date().toISOString(),
          primary_diagnosis: diagnosis,
          attending_staff_id: staffUser.id,
        })
        .select('id')
        .single();
      if (stayError) throw stayError;

      // 2. Build array of records (summary only)
      const recordsToInsert = [];
      const created_by_staff_id = staffUser.id;

      if (summary) {
        recordsToInsert.push({
          stay_id: newStay.id,
          patient_id: patient.id,
          record_type: 'discharge_summary',
          content: { summary: summary },
          created_by_staff_id: created_by_staff_id,
        });
      }

      // 3. Insert the array
      if (recordsToInsert.length > 0) {
        const { error: recordError } = await supabase
          .from('health_records')
          .insert(recordsToInsert);
        if (recordError) throw recordError;
      }

      toast.success("Success!", {
        description: `New stay created for ${patient.full_name} with ${recordsToInsert.length} record(s).`,
      });
      onClose();

    } catch (error: any) {
      console.error('Error creating record:', error);
      toast.error("Security Check Failed", {
        description: `Could not create record: ${error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-6">
      <div className="space-y-2">
        <Label htmlFor="diagnosis" className="text-lg">Primary Diagnosis (for the visit)</Label>
        <Input
          id="diagnosis"
          value={diagnosis}
          onChange={(e) => setDiagnosis(e.target.value)}
          placeholder="e.g., Routine Checkup"
          required
        />
      </div>

      <p className="text-sm text-gray-500">Add an optional summary:</p>

      <fieldset className="space-y-2 border-t pt-4">
        <legend className="font-semibold">Discharge Summary</legend>
        <Textarea
          id="summary"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Patient was admitted..."
        />
      </fieldset>

      <DialogFooter className="sticky bottom-0 bg-white dark:bg-gray-800 pt-4">
        <Button variant="outline" onClick={onClose} type="button">Cancel</Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Save Stay & Summary'}
        </Button>
      </DialogFooter>
    </form>
  );
}


// --- Main Doctor Widget Component ---
export default function DoctorWidgets() {
  const [patients, setPatients] = useState<PatientProfile[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openDialogId, setOpenDialogId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchAssignedPatients() {
      setLoading(true);
      setError(null);
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) throw new Error('User not found');
        setCurrentUser(user);

        // --- THIS IS THE UPGRADE ---
        // We now call our new, safe function
        const { data: patientData, error: patientError } = await supabase
          .rpc('get_my_assigned_patients');
            
        if (patientError) throw patientError;
        setPatients(patientData as PatientProfile[] || []);
        
      } catch (err: any) {
        console.error('Error fetching patient data:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchAssignedPatients();
  }, []);

  if (loading || !currentUser) return <div>Loading assigned patient list...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;

  return (
    <>
      <AppointmentList />
    
      <Card className="col-span-1 md:col-span-2 lg:col-span-3">
        <CardHeader>
          <CardTitle>My Assigned Patients (Doctor)</CardTitle>
          <CardDescription>
            View patients and create new stays with a diagnosis.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {patients.length === 0 ? (
            <p>You have no patients currently assigned to you.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Date of Birth</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.map((patient) => (
                  <TableRow key={patient.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback>
                            {patient.full_name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{patient.full_name}</span>
                      </div>
                    </TableCell>
                    <TableCell>{patient.email}</TableCell>
                    <TableCell>
                      {new Date(patient.date_of_birth).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Dialog
                        open={openDialogId === patient.id}
                        onOpenChange={(isOpen) => setOpenDialogId(isOpen ? patient.id : null)}
                      >
                        <DialogTrigger asChild>
                          <Button variant="outline">Add New Stay</Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[600px]">
                          <DialogHeader>
                            <DialogTitle>Add New Stay for {patient.full_name}</DialogTitle>
                          </DialogHeader>
                          <AddRecordForm
                            patient={patient}
                            staffUser={currentUser}
                            onClose={() => setOpenDialogId(null)}
                          />
                        </DialogContent>
                      </Dialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}