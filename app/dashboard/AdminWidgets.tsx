// --- File: app/dashboard/AdminWidgets.tsx (FINAL, WORKING) ---
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

// --- Types ---
type Profile = {
  id: string;
  full_name: string;
  email: string;
  role: 'patient' | 'doctor' | 'nurse' | 'admin';
  is_verified: boolean;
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
  
  // State for UI controls
  const [pendingRoles, setPendingRoles] = useState<{ [userId: string]: string }>({});
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);

  // --- Fetch all users AND all staff ---
  async function fetchData() {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch all users by calling our new, secure function
      const { data: usersData, error: usersError } = await supabase
        .rpc('get_all_users_as_admin');
        
      if (usersError) throw usersError;
      setUsers(usersData as Profile[]);

      // 2. Filter the user list to get all staff
      const staffList = (usersData as Profile[]).filter(
        (user) => user.role === 'doctor' || user.role === 'nurse'
      );
      setAllStaff(staffList);

    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.message);
      if (String(err.message).includes('403: Not authorized')) {
        setError("Security Error: You do not have permission to view all users. This has been logged.");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  // --- Handle Role Update ---
  const handleRoleUpdate = async (userId: string) => {
    const newRole = pendingRoles[userId];
    if (!newRole) return;

    // Call our new secure SQL function
    const { error } = await supabase
      .rpc('admin_update_user_role', {
        user_id_to_update: userId,
        new_role: newRole
      });

    if (error) {
      console.error("Error updating role:", error);
      toast.error('Error updating role: ' + error.message);
    } else {
      toast.success('Role updated successfully!');
      fetchData(); // Refresh list
    }
  };

  // --- Handle Assign Staff ---
  const handleAssignStaff = async () => {
    if (!selectedPatientId || !selectedStaffId) {
      toast.error("Please select a patient and a staff member.");
      return;
    }

    // Call our new secure SQL function
    const { error } = await supabase
      .rpc('admin_assign_staff', {
        staff_id_to_assign: selectedStaffId,
        patient_id_to_assign: selectedPatientId
      });

    if (error) {
      if (String(error.message).includes('23505')) { 
        toast.error("This staff member is already assigned to this patient.");
      } else {
        console.error("Error assigning staff:", error);
        toast.error('Error assigning staff: ' + error.message);
      }
    } else {
      toast.success('Staff assigned successfully!');
      setIsDialogOpen(false);
      setSelectedPatientId(null);
      setSelectedStaffId(null);
      // No need to refresh, the assignment is just done
    }
  };
  
  // --- Handle Verify User ---
  const handleVerifyUser = async (userId: string) => {
    // Call our new secure SQL function
    const { error } = await supabase
      .rpc('admin_verify_user', {
        user_id_to_verify: userId
      });
    
    if (error) {
      console.error("Error verifying user:", error);
      toast.error("Error verifying user: " + error.message);
    } else {
      toast.success("User has been verified and is now active!");
      fetchData(); // Refresh the table
    }
  };

  if (loading) return <div>Loading user data...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;

  return (
    <Card className="col-span-1 md:col-span-2 lg:col-span-3">
      <CardHeader>
        <CardTitle>User Management & Verification</CardTitle>
        <CardDescription>
          Verify staff, assign roles, and manage staff-patient assignments.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Full Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Current Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Change Role</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>{user.full_name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell className="font-medium capitalize">{user.role}</TableCell>
                
                {/* --- Status Column --- */}
                <TableCell>
                  {user.role === 'patient' ? (
                    <Badge variant="outline">N/A</Badge>
                  ) : user.is_verified ? (
                    <Badge variant="default" className="bg-green-600">Verified</Badge>
                  ) : (
                    <Badge variant="destructive">Pending</Badge>
                  )}
                </TableCell>
                
                {/* --- Role Update --- */}
                <TableCell>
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
                      Update
                    </Button>
                  </div>
                </TableCell>
                
                {/* --- Actions (Assign/Verify) --- */}
                <TableCell className="flex gap-2">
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
                  
                  {/* --- Verify Button --- */}
                  {user.role !== 'patient' && !user.is_verified && (
                    <Button
                      variant="default"
                      className="bg-green-600 hover:bg-green-700"
                      onClick={() => handleVerifyUser(user.id)}
                    >
                      Verify
                    </Button>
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