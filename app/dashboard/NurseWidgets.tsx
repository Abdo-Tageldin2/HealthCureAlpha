// --- File: app/dashboard/NurseWidgets.tsx (WITH LOCAL FILE LOGGING) ---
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
import { toast } from 'sonner';
import type { User } from '@supabase/supabase-js';
import AppointmentList from './AppointmentList';
import { logSecurityEvent } from '../../lib/logger'; // <-- NEW IMPORT

type PatientProfile = {
  id: string;
  full_name: string;
  email: string;
  phone_number: string;
  date_of_birth: string;
};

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

  // --- SILENT AUDIT LOG (DB + LOCAL FILE) ---
  useEffect(() => {
    const logAccess = async () => {
      // 1. Log to Database
      await supabase.from('access_logs').insert({
        staff_id: staffUser.id,
        action: 'Accessed Patient Record',
        details: `Patient: ${patient.full_name} (${patient.email})`
      });

      // 2. Log to Local File <-- NEW
      await logSecurityEvent(
        'Accessed Patient Record', 
        `Patient: ${patient.full_name} (${patient.email})`, 
        staffUser.id
      );
    };
    logAccess();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagnosis) {
      toast.error("Error", { description: "Visit Reason required." });
      return;
    }
    setLoading(true);

    try {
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
      
      if (recordsToInsert.length > 0) {
        const { error: recordError } = await supabase
          .from('health_records')
          .insert(recordsToInsert);
        if (recordError) throw recordError;
      }

      toast.success("Success!", { description: `Records added for ${patient.full_name}.` });
      onClose();

    } catch (error: any) {
      console.error('Error creating record:', error);
      toast.error("Security Check Failed", { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-6">
      <div className="space-y-2">
        <Label htmlFor="diagnosis">Reason for Visit</Label>
        <Input id="diagnosis" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="e.g. Vitals check" required />
      </div>
      <p className="text-sm text-gray-500">Add optional records:</p>
      <fieldset className="space-y-4 border-t pt-4">
        <legend className="font-semibold">Lab Result</legend>
        <Input placeholder="Test Name" value={labTest} onChange={(e) => setLabTest(e.target.value)} />
        <div className="grid grid-cols-3 gap-2">
          <Input placeholder="Value" value={labValue} onChange={(e) => setLabValue(e.target.value)} />
          <Input placeholder="Unit" value={labUnit} onChange={(e) => setLabUnit(e.target.value)} />
          <Input placeholder="Range" value={labRange} onChange={(e) => setLabRange(e.target.value)} />
        </div>
      </fieldset>
      <fieldset className="space-y-4 border-t pt-4">
        <legend className="font-semibold">Medication</legend>
        <Input placeholder="Med Name" value={medName} onChange={(e) => setMedName(e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          <Input placeholder="Dosage" value={medDosage} onChange={(e) => setMedDosage(e.target.value)} />
          <Input placeholder="Frequency" value={medFreq} onChange={(e) => setMedFreq(e.target.value)} />
        </div>
      </fieldset>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} type="button">Cancel</Button>
        <Button type="submit" disabled={loading}>{loading ? 'Saving...' : 'Save Records'}</Button>
      </DialogFooter>
    </form>
  );
}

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

        const { data: patientData, error: patientError } = await supabase.rpc('get_my_assigned_patients');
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

  if (loading || !currentUser) return <div>Loading...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;

  return (
    <>
      <AppointmentList />
      <Card className="col-span-1 md:col-span-2 lg:col-span-3">
        <CardHeader>
          <CardTitle>My Assigned Patients (Nurse)</CardTitle>
          <CardDescription>View patients and add lab/medication records.</CardDescription>
        </CardHeader>
        <CardContent>
          {patients.length === 0 ? <p>No patients assigned.</p> : (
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
                    <TableCell className="flex items-center gap-3">
                      <Avatar><AvatarFallback>{patient.full_name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                      <span className="font-medium">{patient.full_name}</span>
                    </TableCell>
                    <TableCell>{patient.email}</TableCell>
                    <TableCell>{new Date(patient.date_of_birth).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Dialog open={openDialogId === patient.id} onOpenChange={(isOpen) => setOpenDialogId(isOpen ? patient.id : null)}>
                        <DialogTrigger asChild><Button variant="outline">Add Med/Lab Record</Button></DialogTrigger>
                        <DialogContent className="sm:max-w-[600px]">
                          <DialogHeader><DialogTitle>Add New Visit</DialogTitle></DialogHeader>
                          <AddRecordForm patient={patient} staffUser={currentUser} onClose={() => setOpenDialogId(null)} />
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