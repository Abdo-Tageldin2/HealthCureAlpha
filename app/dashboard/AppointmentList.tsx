// --- File: app/dashboard/AppointmentList.tsx ---
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

// Type for an Appointment
type Appointment = {
  id: number;
  appointment_datetime: string;
  reason: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  patient: {
    full_name: string;
  };
};

export default function AppointmentList() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchAppointments() {
    setLoading(true);
    setError(null);
    try {
      // RLS Policy "Staff can see appointments for their assigned patients"
      // will be checked by Supabase here.
      const { data, error: apptError } = await supabase
        .from('appointments')
        .select('*, patient:patient_id (full_name)')
        .order('appointment_datetime', { ascending: true });
      
      if (apptError) throw apptError;
      setAppointments(data as Appointment[] || []);

    } catch (err: any) {
      console.error('Error fetching appointments:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAppointments();
  }, []);

  const handleUpdateStatus = async (id: number, status: 'confirmed' | 'cancelled') => {
    try {
      // RLS Policy "Staff can update appointments..."
      // will be checked by Supabase here.
      const { error } = await supabase
        .from('appointments')
        .update({ status: status })
        .eq('id', id);

      if (error) throw error;
      
      toast.success(`Appointment ${status}.`);
      fetchAppointments(); // Refresh the list

    } catch (error: any) {
      console.error('Error updating status:', error);
      toast.error("Update Failed", { description: error.message });
    }
  };

  if (loading) return <div>Loading appointments...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;

  return (
    <Card className="col-span-1 md:col-span-2 lg:col-span-3">
      <CardHeader>
        <CardTitle>Upcoming Appointments</CardTitle>
        <CardDescription>
          A list of pending and confirmed appointments from your patients.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {appointments.length === 0 ? (
          <p>You have no upcoming appointments.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Time</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments.map((appt) => (
                <TableRow key={appt.id}>
                  <TableCell>{appt.patient.full_name}</TableCell>
                  <TableCell>{new Date(appt.appointment_datetime).toLocaleString()}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{appt.reason}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      appt.status === 'pending' ? 'bg-yellow-200 text-yellow-800' :
                      appt.status === 'confirmed' ? 'bg-green-200 text-green-800' :
                      'bg-red-200 text-red-800'
                    }`}>
                      {appt.status}
                    </span>
                  </TableCell>
                  <TableCell className="flex gap-2">
                    {appt.status === 'pending' && (
                      <Button size="sm" onClick={() => handleUpdateStatus(appt.id, 'confirmed')}>
                        Confirm
                      </Button>
                    )}
                    {appt.status !== 'cancelled' && (
                      <Button size="sm" variant="outline" onClick={() => handleUpdateStatus(appt.id, 'cancelled')}>
                        Cancel
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}