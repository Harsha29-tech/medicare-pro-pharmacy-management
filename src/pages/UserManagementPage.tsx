import React, { useState } from 'react';
import { Plus, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { usePharmacy } from '../context/PharmacyContext';
import { UserRole } from '../types/pharmacy';
import { formatDisplayDate } from '../utils/inventoryLogic';

export const UserManagementPage: React.FC = () => {
  const { users, addUser, updateUser, authSession, demoSignIn } = usePharmacy();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('STAFF');
  const [title, setTitle] = useState('Dispensing Pharmacist');
  const [department, setDepartment] = useState('Outpatient Dispensary');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    addUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
      title: title.trim() || 'Pharmacy Staff',
      department: department.trim() || 'Operations',
      active: true,
    });
    setName('');
    setEmail('');
    setShowForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#243447] dark:text-white">
            User Management &amp; Role Access
          </h1>
          <p className="text-xs text-[#8190A5]">
            Manage Administrator and Pharmacy Staff accounts, permissions, and active login status
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => demoSignIn(authSession?.role === 'ADMIN' ? 'STAFF' : 'ADMIN')}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#10243A] px-3.5 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200 hover:border-[var(--mp-primary)]"
          >
            Preview as {authSession?.role === 'ADMIN' ? 'Staff' : 'Admin'}
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--mp-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add User
          </button>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g., Dr. Kavya Nair"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
              Email *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="kavya@medicarepro.in"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
              Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
            >
              <option value="ADMIN">Administrator</option>
              <option value="STAFF">Pharmacy Staff</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#243447] dark:text-slate-200 mb-1">
              Job Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F9FC] dark:bg-[#0B1523] px-3 py-2 text-xs text-[#243447] dark:text-white"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--mp-primary)' }}
            >
              Create User
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-[#243447] dark:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {users.map((u) => (
          <div
            key={u.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--mp-soft)] text-[var(--mp-primary)]">
                    {u.role === 'ADMIN' ? (
                      <ShieldCheck className="h-5 w-5" />
                    ) : (
                      <UserCheck className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#243447] dark:text-white">{u.name}</h3>
                    <p className="text-[11px] text-[#8190A5]">{u.email}</p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    u.active ? 'text-[#16A779]' : 'text-[#8190A5]'
                  }`}
                >
                  {u.active ? 'Active' : 'Suspended'}
                </span>
              </div>

              <div className="mt-4 space-y-1 text-xs text-[#8190A5]">
                <div>
                  Role:{' '}
                  <span className="font-bold text-[#243447] dark:text-slate-200">
                    {u.role === 'ADMIN' ? 'Administrator (Full Access)' : 'Pharmacy Staff (Operations)'}
                  </span>
                </div>
                <div>Title: {u.title}</div>
                <div>Department: {u.department}</div>
                <div>Last Login: {formatDisplayDate(u.lastLogin)}</div>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 dark:border-slate-800 pt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => updateUser(u.id, { role: u.role === 'ADMIN' ? 'STAFF' : 'ADMIN' })}
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--mp-primary)' }}
              >
                Switch to {u.role === 'ADMIN' ? 'Staff' : 'Admin'}
              </button>
              <button
                type="button"
                onClick={() => updateUser(u.id, { active: !u.active })}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-[#243447] dark:text-slate-200"
              >
                {u.active ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Role Permissions Matrix */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10243A] p-5">
        <div className="flex items-center gap-2 mb-3">
          <Users className="h-4 w-4 text-[var(--mp-primary)]" />
          <h2 className="text-sm font-bold text-[#243447] dark:text-white">
            Role-Based Access Control Summary
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl bg-[#E6F7F3]/60 dark:bg-[#0B1523] p-4">
            <div className="font-bold text-[#087F78] dark:text-[#14B8A6]">
              Administrator Role
            </div>
            <p className="mt-1 text-[#243447] dark:text-slate-300">
              Full access to Medicine CRUD, Batch quarantine/edit, Supplier management, Purchase Orders, User Management, and System/Theme Settings.
            </p>
          </div>
          <div className="rounded-xl bg-[#EAF4FF]/60 dark:bg-[#0B1523] p-4">
            <div className="font-bold text-[#0284C7]">Pharmacy Staff Role</div>
            <p className="mt-1 text-[#243447] dark:text-slate-300">
              Access to Dashboard, Medicine Explorer, Expiry Intelligence, FEFO dispatch, Stock Inward/Outward, Reports, and Alerts (User Management restricted).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
