// --- File: app/dashboard/AdminWidgets.tsx (UPGRADED) ---
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient'; // Note the path
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

// --- Types ---
type Profile = {
  id: string;
  full_name: string;
  email: string;
  role: 'patient' | 'doctor' | 'nurse' | 'admin';
  [key: string]: any;
};

type Staff = {
  id: string;
  full_name: string;
};

export default function AdminWidgets() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [allStaff, setAllStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [pendingRoles, setPendingRoles] = useState<{ [userId: string]: string }>({});
  
  // --- NEW State for the Dialog ---
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);


  // --- Fetch all users AND all staff ---
  async function fetchData() {
    setLoading(true);
    setError(null);
    
    try {
      // 1. Fetch all user profiles
      const { data: usersData, error: usersError } = await supabase
        .from('profiles')
        .select('*');
      if (usersError) throw usersError;
      setUsers(usersData as Profile[]);

      // 2. Fetch all staff (doctors and nurses)
      const { data: staffData, error: staffError } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('role', ['doctor', 'nurse']);
      if (staffError) throw staffError;
      setAllStaff(staffData as Staff[]);

    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // --- Run fetchData when the component loads ---
  useEffect(() => {
    fetchData();
  }, []);

  // --- Handle Role Update (existing function) ---
  const handleRoleUpdate = async (userId: string) => {
    const newRole = pendingRoles[userId];
    if (!newRole) return;

    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId);

    if (error) {
      alert('Error updating role: ' + error.message);
    } else {
      alert('Role updated successfully!');
      fetchData(); // Refresh list
    }
  };

  // --- NEW: Handle Assign Staff ---
  const handleAssignStaff = async () => {
    if (!selectedPatientId || !selectedStaffId) {
      alert('Please select a patient and a staff member.');
      return;
    }

    // RLS: Admin can insert into this table
    const { error } = await supabase
      .from('staff_patient_assignments')
      .insert({
        patient_id: selectedPatientId,
        staff_id: selectedStaffId
      });

    if (error) {
      // This will fail if the assignment already exists (thanks to our 'unique' constraint)
      alert('Error assigning staff: ' + error.message);
    } else {
      alert('Staff assigned successfully!');
      setIsDialogOpen(false); // Close the dialog
      setSelectedPatientId(null);
      setSelectedStaffId(null);
      // We don't need to refresh data, the assignment is just done
    }
  };

  if (loading) return <div>Loading user data...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;

  return (
    <Card className="col-span-1 md:col-span-2 lg:col-span-3">
      <CardHeader>
        <CardTitle>User Management & Access Provisioning</CardTitle>
        <CardDescription>
          Assign roles and manage staff-patient assignments.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Full Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Current Role</TableHead>
              <TableHead>Change Role</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>{user.full_name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell className="font-medium">{user.role}</TableCell>
                <TableCell>
                  {/* --- Role Update --- */}
                  <div className="flex gap-2">
                    <Select
                      onValueChange={(newRole) => {
                        setPendingRoles((prev) => ({ ...prev, [user.id]: newRole }));
                      }}
                    >
                      <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Select new role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="patient">Patient</SelectItem>
                        <SelectItem value="doctor">Doctor</SelectItem>
                        <SelectItem value="nurse">Nurse</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      onClick={() => handleRoleUpdate(user.id)}
                      disabled={!pendingRoles[user.id]}
                    >
                      Update Role
                    </Button>
                  </div>
                </TableCell>
                <TableCell>
                  {/* --- NEW: Assign Staff Button --- */}
                  {/* We only show this button if the user is a 'patient' */}
                  {user.role === 'patient' && (
                    <Dialog open={isDialogOpen && selectedPatientId === user.id} onOpenChange={setIsDialogOpen}>
                      <DialogTrigger asChild>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setSelectedPatientId(user.id);
                            setIsDialogOpen(true);
                          }}
                        >
                          Assign Staff
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Assign Staff to {user.full_name}</DialogTitle>
                          <DialogDescription>
                            Select a doctor or nurse to assign to this patient.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <Select onValueChange={setSelectedStaffId}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a staff member..." />
                            </SelectTrigger>
                            <SelectContent>
                              {allStaff.map((staff) => (
                                <SelectItem key={staff.id} value={staff.id}>
                                  {staff.full_name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                          <Button onClick={handleAssignStaff}>Assign</Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}