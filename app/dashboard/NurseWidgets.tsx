// --- File: app/dashboard/NurseWidgets.tsx (FINAL, NO-LOOP) ---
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

// --- "Add Record" Form (CUSTOMIZED FOR NURSE) ---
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
  
  const [labTest, setLabTest] = useState('');
  const [labValue, setLabValue] = useState('');
  const [labUnit, setLabUnit] = useState('');
  const [labRange, setLabRange] = useState('');

  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medFreq, setMedFreq] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagnosis) {
      toast.error("Error", { description: "A 'Visit Reason' (Diagnosis) is required." });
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

      // 2. Build array of records (Labs and Meds)
      const recordsToInsert = [];
      const created_by_staff_id = staffUser.id;

      if (labTest && labValue) {
        recordsToInsert.push({
          stay_id: newStay.id,
          patient_id: patient.id,
          record_type: 'lab_result',
          content: { test: labTest, value: labValue, unit: labUnit, range: labRange },
          created_by_staff_id: created_by_staff_id,
        });
      }
      if (medName && medDosage) {
        recordsToInsert.push({
          stay_id: newStay.id,
          patient_id: patient.id,
          record_type: 'medication_list',
          content: { medication: medName, dosage: medDosage, frequency: medFreq },
          created_by_staff_id: created_by_staff_id,
        });
      }
      
      if (recordsToInsert.length === 0) {
        toast.info("No records added", { description: "Stay was created, but no lab or med records were added." });
        onClose();
        return;
      }

      // 3. Insert the array
      if (recordsToInsert.length > 0) {
        const { error: recordError } = await supabase
          .from('health_records')
          .insert(recordsToInsert);
        if (recordError) throw recordError;
      }

      toast.success("Success!", {
        description: `New visit created for ${patient.full_name} with ${recordsToInsert.length} record(s).`,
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
        <Label htmlFor="diagnosis" className="text-lg">Reason for Visit</Label>
        <Input
          id="diagnosis"
          value={diagnosis}
          onChange={(e) => setDiagnosis(e.target.value)}
          placeholder="e.g., Vitals check"
          required
        />
      </div>

      <p className="text-sm text-gray-500">Add any of the following optional records:</p>

      <fieldset className="space-y-4 border-t pt-4">
        <legend className="font-semibold">Lab Result</legend>
        <div className="space-y-2">
          <Label htmlFor="labTest">Test Name</Label>
          <Input id="labTest" value={labTest} onChange={(e) => setLabTest(e.target.value)} placeholder="e.g., Blood Pressure" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="space-y-2">
            <Label htmlFor="labValue">Value</Label>
            <Input id="labValue" value={labValue} onChange={(e) => setLabValue(e.target.value)} placeholder="120/80" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="labUnit">Unit</Label>
            <Input id="labUnit" value={labUnit} onChange={(e) => setLabUnit(e.target.value)} placeholder="mmHg" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="labRange">Range</Label>
            <Input id="labRange" value={labRange} onChange={(e) => setLabRange(e.target.value)} placeholder="< 120/80" />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t pt-4">
        <legend className="font-semibold">Medication Administered</legend>
        <div className="space-y-2">
          <Label htmlFor="medName">Medication Name</Label>
          <Input id="medName" value={medName} onChange={(e) => setMedName(e.target.value)} placeholder="e.g., Flu Vaccine" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-2">
            <Label htmlFor="medDosage">Dosage</Label>
            <Input id="medDosage" value={medDosage} onChange={(e) => setMedDosage(e.target.value)} placeholder="0.5 mL" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="medFreq">Frequency</Label>
            <Input id="medFreq" value={medFreq} onChange={(e) => setMedFreq(e.target.value)} placeholder="1 dose" />
          </div>
        </div>
      </fieldset>

      <DialogFooter className="sticky bottom-0 bg-white dark:bg-gray-800 pt-4">
        <Button variant="outline" onClick={onClose} type="button">Cancel</Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Save Visit & Records'}
        </Button>
      </DialogFooter>
    </form>
  );
}


// --- Main Nurse Widget Component ---
export default function NurseWidgets() {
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
          <CardTitle>My Assigned Patients (Nurse)</CardTitle>
          <CardDescription>
            View patients and add lab/medication records.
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
                          <Button variant="outline">Add Med/Lab Record</Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[600px]">
                          <DialogHeader>
                            <DialogTitle>Add New Visit for {patient.full_name}</DialogTitle>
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