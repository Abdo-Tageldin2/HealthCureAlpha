// --- File: app/dashboard/PatientWidgets.tsx (FINAL POLISHED) ---
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

// --- Import our formatter component ---
import FormatRecord from './FormatRecord';

// --- Define Types for our Data ---
type HospitalStay = {
  id: number;
  admission_date: string;
  discharge_date: string | null; // Can be null if still admitted
  primary_diagnosis: string;
  
  // --- THIS IS THE UPGRADE ---
  // We're telling TypeScript our query will now include
  // a 'profiles' object (or null) for the attending staff.
  attending_staff: {
    full_name: string;
    role: string;
  } | null;
};

type HealthRecord = {
  id: number;
  stay_id: number;
  record_type: string;
  content: any;
};

type CareTeamMember = {
  id: string;
  full_name: string;
  role: 'doctor' | 'nurse';
  email: string;
};

export default function PatientWidgets() {
  const [stays, setStays] = useState<HospitalStay[]>([]);
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [careTeam, setCareTeam] = useState<CareTeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPatientData() {
      setLoading(true);
      setError(null);

      try {
        // --- 1. Fetch Stays (with a JOIN!) ---
        // This query now fetches the stay AND the linked doctor's profile.
        const { data: staysData, error: staysError } = await supabase
          .from('hospital_stays')
          // --- THIS IS THE UPGRADE ---
          // "Get everything from stays, and for the 'attending_staff_id' column,
          // also fetch the 'full_name' and 'role' from the 'profiles' table
          // and name this new object 'attending_staff'"
          .select(
            '*, attending_staff:attending_staff_id (full_name, role)'
          )
          .order('admission_date', { ascending: false });
          
        if (staysError) throw staysError;
        setStays(staysData as HospitalStay[] || []);

        // --- 2. Fetch Records (unchanged) ---
        const { data: recordsData, error: recordsError } = await supabase
          .from('health_records')
          .select('*');
        if (recordsError) throw recordsError;
        setRecords(recordsData || []);

        // --- 3. Fetch Care Team (unchanged) ---
        const { data: assignments, error: assignError } = await supabase
          .from('staff_patient_assignments')
          .select('staff_id');
        if (assignError) throw assignError;
        
        if (assignments && assignments.length > 0) {
          const staffIds = assignments.map((a) => a.staff_id);
          const { data: staffData, error: staffError } = await supabase
            .from('profiles')
            .select('id, full_name, role, email')
            .in('id', staffIds);
            
          if (staffError) throw staffError;
          setCareTeam(staffData as CareTeamMember[] || []);
        }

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

  return (
    <>
      <Card className="col-span-1 md:col-span-2 lg:col-span-3">
        <CardHeader>
          <CardTitle>My Hospital Stays</CardTitle>
          <CardDescription>
            View your past hospital admissions and associated records.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {stays.length === 0 ? (
            <p>You have no hospital stays on record.</p>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {stays.map((stay) => (
                <AccordionItem value={`stay-${stay.id}`} key={stay.id}>
                  <AccordionTrigger className="text-lg">
                    {new Date(stay.admission_date).toLocaleDateString()} - {stay.primary_diagnosis}
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4 pl-4">
                    <div className="grid grid-cols-2 gap-2">
                      <p><strong>Diagnosis:</strong> {stay.primary_diagnosis}</p>
                      
                      {/* --- THIS IS THE UPGRADE --- */}
                      {stay.attending_staff ? (
                        <p>
                          <strong>Attending Doctor:</strong> {stay.attending_staff.full_name}
                        </p>
                      ) : (
                        <p><strong>Attending Doctor:</strong> N/A</p>
                      )}
                      
                      <p>
                        <strong>Admitted:</strong> {new Date(stay.admission_date).toLocaleString()}
                      </p>
                      {stay.discharge_date && (
                        <p>
                          <strong>Discharged:</strong> {new Date(stay.discharge_date).toLocaleString()}
                        </p>
                      )}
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
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>
      
      {/* --- Care Team Card (Unchanged) --- */}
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
                  <Avatar>
                    <AvatarFallback>
                      {staff.full_name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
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
    </>
  );
}