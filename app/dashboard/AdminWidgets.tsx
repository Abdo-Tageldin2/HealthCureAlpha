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
  is_banned: boolean; // <--- Critical: Added to track ban status
  [key: string]: any;
};

type Staff = {
  id: string;
  full_name: string;
};

type AuditLog = {
  id: number;
  staff_name: string;
  staff_role: string;
  action: string;
  details: string;
  created_at: string; 
};

export default function AdminWidgets() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [allStaff, setAllStaff] = useState<Staff[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Track Current Admin ID to prevent self-lockout
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);

  const [pendingRoles, setPendingRoles] = useState<{ [userId: string]: string }>({});
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);

  async function fetchData() {
    setLoading(true);
    setError(null);
    try {
      // 1. Get Current Admin ID
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setCurrentAdminId(user.id);

      // 2. Fetch Users (Now includes is_banned from your SQL function)
      const { data: usersData, error: usersError } = await supabase.rpc('get_all_users_as_admin');
      if (usersError) throw usersError;
      setUsers(usersData as Profile[]);

      const staffList = (usersData as Profile[]).filter(
        (user) => user.role === 'doctor' || user.role === 'nurse'
      );
      setAllStaff(staffList);

      // 3. Fetch Audit Logs
      const { data: logsData, error: logsError } = await supabase
        .rpc('get_audit_logs_as_admin');
      
      if (logsError) {
        console.error("Error fetching logs", logsError);
      } else if (logsData) {
        setAuditLogs(logsData as AuditLog[]);
      }

    } catch (err: any) {
      console.error('Error fetching data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  const handleRoleUpdate = async (userId: string) => {
    const newRole = pendingRoles[userId];
    if (!newRole) return;

    if (userId === currentAdminId) {
      toast.error("Security Alert", { description: "You cannot demote yourself." });
      return;
    }

    const { error } = await supabase.rpc('admin_update_user_role', { user_id_to_update: userId, new_role: newRole });
    if (error) {
      toast.error('Error updating role: ' + error.message);
    } else {
      toast.success('Role updated successfully!');
      fetchData();
    }
  };

  const handleAssignStaff = async () => {
    if (!selectedPatientId || !selectedStaffId) {
      toast.error("Please select a patient and a staff member.");
      return;
    }
    const { error } = await supabase.rpc('admin_assign_staff', { staff_id_to_assign: selectedStaffId, patient_id_to_assign: selectedPatientId });
    if (error) {
      if (String(error.message).includes('23505')) { 
        toast.error("This staff member is already assigned to this patient.");
      } else {
        toast.error('Error assigning staff: ' + error.message);
      }
    } else {
      toast.success('Staff assigned successfully!');
      setIsDialogOpen(false);
      setSelectedPatientId(null);
      setSelectedStaffId(null);
    }
  };
  
  const handleVerifyUser = async (userId: string) => {
    const { error } = await supabase.rpc('admin_verify_user', { user_id_to_verify: userId });
    if (error) {
      toast.error("Error verifying user: " + error.message);
    } else {
      toast.success("User verified!");
      fetchData();
    }
  };

  const handleBanUser = async (userId: string) => {
    // Prevent banning yourself
    if (userId === currentAdminId) {
       toast.error("You cannot ban yourself.");
       return;
    }

    const { error } = await supabase.rpc('admin_ban_user', { user_id_to_ban: userId });
    if (error) {
      toast.error("Error banning user: " + error.message);
    } else {
      toast.success("User has been banned.");
      fetchData(); // Refresh the table to show the new "Banned" status
    }
  };

  if (loading) return <div>Loading user data...</div>;
  if (error) return <div className="text-red-500">Error: {error}</div>;

  return (
    <>
      <Card className="col-span-1 md:col-span-2 lg:col-span-3">
        <CardHeader>
          <CardTitle>User Management & Verification</CardTitle>
          <CardDescription>Verify staff, assign roles, and manage system access.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Full Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Change Role</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => {
                const isCurrentUser = user.id === currentAdminId;
                const isBanned = user.is_banned === true;
                
                // If banned, show red background. If active user, show blue.
                const rowClass = isCurrentUser 
                  ? "bg-blue-50 dark:bg-blue-900/20" 
                  : (isBanned ? "bg-red-50 dark:bg-red-900/10 opacity-75" : "");

                return (
                  <TableRow key={user.id} className={rowClass}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className={isBanned ? "line-through text-gray-500" : ""}>{user.full_name}</span>
                        {isCurrentUser && <span className="text-xs font-bold text-blue-600">(You)</span>}
                      </div>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell className="font-medium capitalize">{user.role}</TableCell>
                    <TableCell>
                      {/* STATUS BADGES */}
                      {isBanned ? (
                         <Badge variant="destructive" className="font-bold">BANNED</Badge>
                      ) : user.role === 'patient' ? (
                         <Badge variant="outline">Patient</Badge>
                      ) : user.is_verified ? (
                         <Badge className="bg-green-600">Verified</Badge>
                      ) : (
                         <Badge variant="destructive" className="bg-yellow-600">Pending</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Select 
                          onValueChange={(newRole) => setPendingRoles((prev) => ({ ...prev, [user.id]: newRole }))}
                          disabled={isCurrentUser || isBanned} 
                        >
                          <SelectTrigger className="w-[120px]"><SelectValue placeholder="Role" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="patient">Patient</SelectItem>
                            <SelectItem value="doctor">Doctor</SelectItem>
                            <SelectItem value="nurse">Nurse</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleRoleUpdate(user.id)} 
                          disabled={!pendingRoles[user.id] || isCurrentUser || isBanned}
                        >
                          Update
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="flex gap-2">
                      
                      {/* 1. Assign Staff (Only if active patient) */}
                      {user.role === 'patient' && !isBanned && (
                        <Dialog open={isDialogOpen && selectedPatientId === user.id} onOpenChange={setIsDialogOpen}>
                          <DialogTrigger asChild>
                            <Button variant="secondary" size="sm" onClick={() => { setSelectedPatientId(user.id); setIsDialogOpen(true); }}>Assign Staff</Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader><DialogTitle>Assign Staff</DialogTitle></DialogHeader>
                            <div className="py-4">
                              <Select onValueChange={setSelectedStaffId}>
                                <SelectTrigger><SelectValue placeholder="Select staff..." /></SelectTrigger>
                                <SelectContent>
                                  {allStaff.map((staff) => <SelectItem key={staff.id} value={staff.id}>{staff.full_name}</SelectItem>)}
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

                      {/* 2. Verify Button (Only if unverified staff) */}
                      {!user.is_verified && user.role !== 'patient' && !isBanned && (
                        <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => handleVerifyUser(user.id)}>Verify</Button>
                      )}

                      {/* 3. Ban Button (Disabled if already banned or is admin) */}
                      {user.role !== 'admin' && !isCurrentUser && (
                        <Button 
                          size="sm" 
                          variant="destructive" 
                          onClick={() => handleBanUser(user.id)}
                          disabled={isBanned}
                        >
                          {isBanned ? "Banned" : "Ban User"}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Audit Logs Table (Unchanged) */}
      <Card className="col-span-1 md:col-span-2 lg:col-span-3 mt-6">
        <CardHeader>
          <CardTitle>System Access Logs (Audit Trail)</CardTitle>
          <CardDescription>Monitoring staff access events. (Read-Only)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="max-h-[300px] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-gray-500">No logs found.</TableCell>
                  </TableRow>
                ) : auditLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-gray-500">
                      {new Date(log.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{log.staff_name}</span>
                        <span className="text-xs text-gray-400 capitalize">{log.staff_role}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{log.action}</Badge>
                    </TableCell>
                    <TableCell className="text-sm truncate max-w-[300px]" title={log.details}>
                      {log.details}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}