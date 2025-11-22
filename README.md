# HealthCureAlpha: Secure Healthcare Portal (CISO Project)

> **⚠️ Educational Prototype**
> This project is a demonstration of secure software architecture, HIPAA compliance controls, and Role-Based Access Control (RBAC). It is designed to simulate a secure environment for handling Patient Health Information (PHI).

## 🛡️ Executive Security Summary

This application implements a **Zero Trust** architecture. Unlike traditional apps that rely on frontend logic for security, HealthCureAlpha enforces all security policies at the **Database Level** using Row Level Security (RLS). This ensures that even if the application layer is compromised, the data remains segregated and secure.

### Key Security Controls Implemented

#### 1. Identity & Access Management (IAM)
* **Role-Based Access Control (RBAC):** Distinct, hard-separated dashboards for **Admins**, **Doctors**, **Nurses**, and **Patients**.
* **Multi-Factor Authentication (MFA):** Integrated Time-based One-Time Password (TOTP) support (Google Authenticator) for privileged accounts.
* **Privileged Account Verification:** "Deny-by-default" workflow. New staff accounts are created in a "Pending" state with zero access until explicitly verified by an Admin.
* **Session Management:** `AutoLogout` system detects user inactivity (mouse/keyboard idle) and terminates the session to prevent unauthorized physical access (HIPAA Physical Safeguard).

#### 2. Data Privacy & Integrity
* **Row Level Security (RLS):** PostgreSQL policies physically prevent data leakage.
    * *Patients* can only `SELECT` their own records.
    * *Staff* can only `SELECT` or `INSERT` records for patients securely assigned to them via the `staff_patient_assignments` table.
* **Immutable Audit Trails:** Every medical record (`health_records`) is automatically stamped with the `created_by_staff_id`. This field is populated by the backend and cannot be spoofed by the frontend client.
* **Read-Access Logging:** A "Silent Alarm" system (`access_logs`) records every time a staff member views a patient's file, detecting potential insider snooping.

#### 3. Availability & Resilience
* **Rate Limiting:** Custom SQL logic prevents Appointment Denial of Service (DoS) attacks. Patients are restricted to one appointment booking per day at the database transaction level.
* **Data Preservation:** The Admin "Ban" function uses a soft-delete approach (revoking verification) rather than data deletion, preserving the historical audit trail of actions taken by the banned user.

## 🚀 Functional Overview

| Role | Capabilities |
| :--- | :--- |
| **Admin** | • User Management (Verify/Ban Staff)<br>• Centralized Provisioning (Assign Doctors to Patients)<br>• System Audit Log Dashboard |
| **Doctor** | • View assigned patient list<br>• Create new Hospital Stays<br>• Write Diagnoses and Discharge Summaries<br>• Confirm Appointments |
| **Nurse** | • View assigned patient list<br>• Administer Medications & Lab Tests<br>• Confirm Appointments |
| **Patient** | • View full medical history & attending staff<br>• Request Appointments (Rate Limited)<br>• Manage Security (Password/MFA) |

## 🛠️ Technical Architecture

* **Frontend:** Next.js 14 (React) with TypeScript
* **UI Framework:** Tailwind CSS + Shadcn/UI
* **Backend / Database:** Supabase (PostgreSQL)
* **Security Engine:** Supabase Auth (GoTrue) + PostgreSQL RLS Policies
* **Protection:** HTTP Security Headers (HSTS, X-Frame-Options, XSS-Protection)


---

##
