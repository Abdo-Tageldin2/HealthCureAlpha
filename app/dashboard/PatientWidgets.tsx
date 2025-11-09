// --- File: app/dashboard/PatientWidgets.tsx (FINAL, NO-LOOP) ---
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import FormatRecord from './FormatRecord';
import type { User } from '@supabase/supabase-js';

// --- Types (Stays, Records, CareTeam) ---
type HospitalStay = {
  id: number;
  admission_date: string;
  discharge_date: string | null;
  primary_diagnosis: string;
  attending_staff: { full_name: string; role: string } | null;
};
type HealthRecord = {
  id: number;
  stay_id: number;
  record_type: string;
  content: any;
  created_by_staff: { full_name: string; role: string } | null;
};
type CareTeamMember = {
  id: string;
  full_name: string;
  role: 'doctor' | 'nurse';
  email: string;
};
type Appointment = {
  id: number;
  appointment_datetime: string;
  reason: string;
  status: string;
  staff: { full_name: string };
};

// --- Booking Form Component (Unchanged) ---
function BookingForm({ assignedDoctors, patientUser, onClose }: { assignedDoctors: CareTeamMember[], patientUser: User, onClose: () => void }) {
  const [staffId, setStaffId] = useState('');
  const [dateTime, setDateTime] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffId || !dateTime || !reason) {
      toast.error("Error", { description: "Please select a doctor, date/time, and reason." });
      return;
    }
    setLoading(true);

    try {
      const { error } = await supabase
        .from('appointments')
        .insert({
          patient_id: patientUser.id,
          staff_id: staffId,
          appointment_datetime: new Date(dateTime).toISOString(),
          reason: reason,
          status: 'pending'
        });

      if (error) throw error;

      toast.success("Appointment Requested!", {
        description: "Your doctor will review and confirm your request.",
      });
      onClose();
      
    } catch (error: any) {
      console.error('Error booking appointment:', error);
      toast.error("Booking Failed", {
        description: `Could not book appointment: ${error.message}`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="staff">Select Doctor</Label>
        <Select onValueChange={setStaffId} value={staffId}>
          <SelectTrigger id="staff">
            <SelectValue placeholder="Select an available doctor..." />
          </SelectTrigger>
          <SelectContent>
            {assignedDoctors.map((staff) => (
              <SelectItem key={staff.id} value={staff.id}>
                {staff.full_name} ({staff.role})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="datetime">Appointment Time</Label>
        <Input
          id="datetime"
          type="datetime-local"
          value={dateTime}
          onChange={(e) => setDateTime(e.target.value)}
          min={new Date().toISOString().slice(0, 16)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="reason">Reason for Visit</Label>
        <Textarea
          id="reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g., Follow-up for appendectomy, flu symptoms..."
        />
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} type="button">Cancel</Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Requesting...' : 'Request Appointment'}
        </Button>
      </DialogFooter>
    </form>
  );
}

// --- Main Patient Widget ---
export default function PatientWidgets() {
  const [stays, setStays] = useState<HospitalStay[]>([]);
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [careTeam, setCareTeam] = useState<CareTeamMember[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  useEffect(() => {
    async function fetchPatientData() {
      setLoading(true);
      setError(null);
      
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setLoading(false);
        return;
      }
      setCurrentUser(user);

      try {
        // --- 1. Fetch Stays (This is RLS-safe) ---
        const { data: staysData, error: staysError } = await supabase
          .from('hospital_stays')
          .select('*, attending_staff:attending_staff_id (full_name, role)')
          .order('admission_date', { ascending: false });
        if (staysError) throw staysError;
        setStays(staysData as HospitalStay[] || []);

        // --- 2. Fetch Records (This is RLS-safe) ---
        const { data: recordsData, error: recordsError } = await supabase
          .from('health_records')
          .select('*, created_by_staff:created_by_staff_id (full_name, role)');
        if (recordsError) throw recordsError;
        setRecords(recordsData as HealthRecord[] || []);

        // --- 3. Fetch Care Team (THIS IS THE UPGRADE) ---
        // We now call our new, safe function instead of a .select()
        const { data: staffData, error: staffError } = await supabase
          .rpc('get_my_care_team');
        if (staffError) throw staffError;
        setCareTeam(staffData as CareTeamMember[] || []);
        
        // --- 4. Fetch Appointments (This is RLS-safe) ---
        const { data: apptData, error: apptError } = await supabase
          .from('appointments')
          .select('*, staff:staff_id (full_name)')
          .order('appointment_datetime', { ascending: true });
        if (apptError) throw apptError;
        setAppointments(apptData as Appointment[] || []);

      } catch (err: any) {
        console.error('Error fetching patient data:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchPatientData();
  }, []);

  if (loading) return <div>Loading your health records...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;
  if (!currentUser) return null;

  const assignedDoctors = careTeam.filter((staff) => staff.role === 'doctor');

  return (
    <>
      {/* --- Hospital Stays Card --- */}
      <Card className="col-span-1 md:col-span-2">
        <CardHeader>
          <CardTitle>My Hospital Stays</CardTitle>
          <CardDescription>View your past hospital admissions and records.</CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
            {stays.map((stay) => (
              <AccordionItem value={`stay-${stay.id}`} key={stay.id}>
                <AccordionTrigger>
                  {new Date(stay.admission_date).toLocaleDateString()} - {stay.primary_diagnosis}
                </AccordionTrigger>
                <AccordionContent className="space-y-4 pl-4">
                  <div className="grid grid-cols-2 gap-2">
                    <p><strong>Diagnosis:</strong> {stay.primary_diagnosis}</p>
                    {stay.attending_staff ? (
                      <p><strong>Attending:</strong> {stay.attending_staff.full_name}</p>
                    ) : ( <p><strong>Attending:</strong> N/A</p> )}
                    <p><strong>Admitted:</strong> {new Date(stay.admission_date).toLocaleString()}</p>
                    {stay.discharge_date && ( <p><strong>Discharged:</strong> {new Date(stay.discharge_date).toLocaleString()}</p> )}
                  </div>
                  <h4 className="font-semibold text-md mt-4 border-t pt-4">Associated Records:</h4>
                  <ul className="space-y-3">
                    {records
                      .filter((record) => record.stay_id === stay.id)
                      .map((record) => (
                        <li key={record.id} className="border-b pb-2">
                          <FormatRecord record={record} />
                        </li>
                      ))}
                    {records.filter((record) => record.stay_id === stay.id).length === 0 && (
                      <li className="text-sm text-gray-500">No records for this stay.</li>
                    )}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
      
      {/* --- Care Team & Booking Column --- */}
      <div className="col-span-1 space-y-6">
        {/* --- Care Team Card --- */}
        <Card>
          <CardHeader>
            <CardTitle>My Care Team</CardTitle>
            <CardDescription>Contact your assigned doctors and nurses.</CardDescription>
          </CardHeader>
          <CardContent>
            {careTeam.length === 0 ? (
              <p>No care team members are currently assigned to you.</p>
            ) : (
              <ul className="space-y-4">
                {careTeam.map((staff) => (
                  <li key={staff.id} className="flex items-center gap-3">
                    <Avatar><AvatarFallback>{staff.full_name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                    <div>
                      <p className="font-semibold">{staff.full_name}</p>
                      <p className="text-sm text-gray-500 capitalize">{staff.role}</p>
                      <p className="text-sm text-gray-400">{staff.email}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* --- Book Appointment Card --- */}
        <Dialog open={isBookingOpen} onOpenChange={setIsBookingOpen}>
          <Card>
            <CardHeader>
              <CardTitle>My Appointments</CardTitle>
              <CardDescription>Request a new appointment.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2 max-h-40 overflow-y-auto">
                {appointments.filter(a => a.status === 'pending').length > 0 ? 
                  appointments.filter(a => a.status === 'pending').map(appt => (
                    <li key={appt.id} className="text-sm p-2 bg-yellow-100 dark:bg-yellow-900 rounded-md">
                      <strong>Pending:</strong> {new Date(appt.appointment_datetime).toLocaleString()} with {appt.staff.full_name}
                    </li>
                  )) : <p className="text-sm text-gray-500">You have no pending appointments.</p>
                }
                {appointments.filter(a => a.status === 'confirmed').length > 0 && 
                  appointments.filter(a => a.status === 'confirmed').map(appt => (
                    <li key={appt.id} className="text-sm p-2 bg-green-100 dark:bg-green-900 rounded-md">
                      <strong>Confirmed:</strong> {new Date(appt.appointment_datetime).toLocaleString()} with {appt.staff.full_name}
                    </li>
                  ))
                }
              </ul>
              <DialogTrigger asChild>
                <Button className="w-full" disabled={assignedDoctors.length === 0}>
                  {assignedDoctors.length === 0 ? "No Doctors Assigned" : "Request New Appointment"}
                </Button>
              </DialogTrigger>
            </CardContent>
          </Card>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Request an Appointment</DialogTitle>
              <DialogDescription>
                Select a doctor and a time.
              </DialogDescription>
            </DialogHeader>
            <BookingForm 
              assignedDoctors={assignedDoctors} 
              patientUser={currentUser} 
              onClose={() => setIsBookingOpen(false)} 
            />
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}