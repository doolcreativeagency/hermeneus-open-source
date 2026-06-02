"use client";

import { FormEvent, startTransition, useEffect, useState } from "react";
import { Alert, Button, Card, Input, Label, Select } from "@/components/ui";
import { t } from "@/lib/i18n";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  status: "active" | "disabled";
  createdAt: string;
  lastLoginAt: string | null;
  totalSessions: number;
  totalActiveMinutes: number;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "user" as "admin" | "user",
    status: "active" as "active" | "disabled",
  });

  async function loadUsers() {
    const response = await fetch("/api/admin/users");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.error ?? t.admin.users.loadFailed);
      return;
    }
    setUsers(payload.users);
  }

  useEffect(() => {
    startTransition(() => {
      void loadUsers();
    });
  }, []);

  function resetForm() {
    setEditingId(null);
    setForm({
      name: "",
      email: "",
      password: "",
      role: "user",
      status: "active",
    });
  }

  function startEdit(user: AdminUser) {
    setEditingId(user.id);
    setForm({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role,
      status: user.status,
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");

    const url = editingId ? `/api/admin/users/${editingId}` : "/api/admin/users";
    const method = editingId ? "PATCH" : "POST";
    const body = editingId
      ? {
          name: form.name,
          email: form.email,
          role: form.role,
          status: form.status,
          ...(form.password ? { password: form.password } : {}),
        }
      : form;

    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(payload.error ?? t.admin.users.saveFailed);
      return;
    }

    setMessage(editingId ? t.admin.users.updated : t.admin.users.created);
    resetForm();
    await loadUsers();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <Card>
        <h2 className="text-lg font-semibold tracking-tight">
          {editingId ? t.admin.users.edit : t.admin.users.create}
        </h2>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div>
            <Label>{t.common.name}</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <Label>{t.common.email}</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>{editingId ? t.admin.users.newPassword : t.common.password}</Label>
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required={!editingId}
              minLength={8}
            />
          </div>
          <div>
            <Label>{t.admin.users.role}</Label>
            <Select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as "admin" | "user" })}
            >
              <option value="user">{t.common.user}</option>
              <option value="admin">{t.common.admin}</option>
            </Select>
          </div>
          {editingId ? (
            <div>
              <Label>{t.admin.users.status}</Label>
              <Select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as "active" | "disabled" })
                }
              >
                <option value="active">{t.common.active}</option>
                <option value="disabled">{t.common.disabled}</option>
              </Select>
            </div>
          ) : null}
          <div className="flex gap-2 pt-2">
            <Button type="submit">
              {editingId ? t.admin.users.saveChanges : t.admin.users.createUser}
            </Button>
            {editingId ? (
              <Button type="button" variant="ghost" onClick={resetForm}>
                {t.common.cancel}
              </Button>
            ) : null}
          </div>
        </form>
        {message ? <Alert variant="success">{message}</Alert> : null}
        {error ? <Alert variant="error">{error}</Alert> : null}
      </Card>

      <Card>
        <h2 className="text-lg font-semibold tracking-tight">{t.admin.users.list}</h2>
        <div className="mt-6 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-4 font-medium">{t.common.name}</th>
                <th className="py-2 pr-4 font-medium">{t.common.email}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.users.role}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.users.status}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.users.sessions}</th>
                <th className="py-2 pr-4 font-medium">{t.admin.users.minutes}</th>
                <th className="py-2 pr-4 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-border/60">
                  <td className="py-3 pr-4">{user.name}</td>
                  <td className="py-3 pr-4 text-muted">{user.email}</td>
                  <td className="py-3 pr-4">
                    {user.role === "admin" ? t.common.admin : t.common.user}
                  </td>
                  <td className="py-3 pr-4">
                    {user.status === "active" ? t.common.active : t.common.disabled}
                  </td>
                  <td className="py-3 pr-4 tabular-nums">{user.totalSessions}</td>
                  <td className="py-3 pr-4 tabular-nums">{user.totalActiveMinutes}</td>
                  <td className="py-3 pr-4">
                    <Button variant="secondary" onClick={() => startEdit(user)}>
                      {t.admin.users.editBtn}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
