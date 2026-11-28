"use client";
import { useEffect, useState, FormEvent } from "react";
import { api, OfficerAdmin, Department, ApiError } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { formatDate } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { useRouter } from "next/navigation";

type AdminTab = "officers" | "departments";

function CreateOfficerModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("officer");
  const [deptId, setDeptId] = useState("");
  const [depts, setDepts] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { api.admin.departments().then(setDepts); }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.admin.createOfficer({ name, email, password, role, departmentId: deptId || undefined });
      toast("Officer created", "success");
      onSuccess();
      onClose();
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to create officer", "error");
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">Create Officer</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <Input label="Full Name" value={name} onChange={e => setName(e.target.value)} required placeholder="Riya Sharma" />
          <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="officer@gov.in" />
          <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Minimum 8 characters" />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700">Role</label>
            <select
              value={role}
              onChange={e => setRole(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
            >
              <option value="officer">Officer</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {depts.length > 0 && (
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-slate-700">Department</label>
              <select
                value={deptId}
                onChange={e => setDeptId(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all"
              >
                <option value="">None</option>
                {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={onClose} className="flex-1">Cancel</Button>
            <Button type="submit" loading={loading} className="flex-1">Create Officer</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const { officer } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = useState<AdminTab>("officers");
  const [officers, setOfficers] = useState<OfficerAdmin[]>([]);
  const [depts, setDepts] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newDeptName, setNewDeptName] = useState("");
  const [creatingDept, setCreatingDept] = useState(false);

  useEffect(() => {
    if (officer && officer.role !== "admin") { router.replace("/dashboard"); return; }
    Promise.all([api.admin.officers(), api.admin.departments()])
      .then(([o, d]) => { setOfficers(o); setDepts(d); })
      .finally(() => setLoading(false));
  }, [officer]);

  const reload = () => {
    Promise.all([api.admin.officers(), api.admin.departments()])
      .then(([o, d]) => { setOfficers(o); setDepts(d); });
  };

  const toggleActive = async (o: OfficerAdmin) => {
    try {
      await api.admin.updateOfficer(o.id, { isActive: !o.isActive });
      // Invalidate all existing sessions immediately when deactivating
      if (o.isActive) {
        await api.admin.invalidateSessions(o.id).catch(() => {});
      }
      setOfficers(prev => prev.map(x => x.id === o.id ? { ...x, isActive: !x.isActive } : x));
      toast(o.isActive ? "Officer deactivated & sessions revoked" : "Officer activated", "success");
    } catch { toast("Failed to update officer", "error"); }
  };

  const createDept = async (e: FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    setCreatingDept(true);
    try {
      await api.admin.createDepartment({ name: newDeptName.trim(), state: "" });
      setNewDeptName("");
      reload();
      toast("Department created", "success");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to create department", "error");
    } finally { setCreatingDept(false); }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Administration</h1>
        <p className="text-slate-500 text-sm mt-1">Manage officers and departments</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-slate-100 rounded-xl w-fit">
        {(["officers", "departments"] as AdminTab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={[
              "text-sm font-medium px-5 py-2 rounded-lg capitalize transition-all duration-100",
              tab === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700",
            ].join(" ")}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Officers tab */}
      {tab === "officers" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setShowCreate(true)}>+ New Officer</Button>
          </div>
          <Card padding="none">
            {loading ? (
              <div className="divide-y divide-slate-50">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="px-6 py-4 flex items-center gap-4">
                    <Skeleton className="w-9 h-9 rounded-full" />
                    <Skeleton className="h-4 flex-1" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
              </div>
            ) : officers.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-sm">No officers found</div>
            ) : (
              <>
                <div className="grid grid-cols-12 gap-4 px-6 py-3 border-b border-slate-100 bg-slate-50 rounded-t-2xl">
                  <span className="col-span-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">Officer</span>
                  <span className="col-span-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Department</span>
                  <span className="col-span-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">Role</span>
                  <span className="col-span-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">Joined</span>
                  <span className="col-span-1 text-xs font-semibold text-slate-500 uppercase tracking-wide text-right">Active</span>
                </div>
                <div className="divide-y divide-slate-50">
                  {officers.map(o => (
                    <div key={o.id} className="grid grid-cols-12 gap-4 px-6 py-3.5 items-center">
                      <div className="col-span-4 flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 bg-blue-50 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-blue-700 text-xs font-semibold">{o.name.charAt(0)}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-800 truncate">{o.name}</p>
                          <p className="text-xs text-slate-400 truncate">{o.email}</p>
                        </div>
                      </div>
                      <p className="col-span-3 text-sm text-slate-500 truncate">{o.departmentName || "—"}</p>
                      <div className="col-span-2">
                        <Badge variant={o.role === "admin" ? "info" : "neutral"}>{o.role}</Badge>
                      </div>
                      <p className="col-span-2 text-sm text-slate-500">{formatDate(o.createdAt)}</p>
                      <div className="col-span-1 flex justify-end">
                        <button
                          onClick={() => toggleActive(o)}
                          className={[
                            "w-10 h-5 rounded-full transition-colors duration-200 relative focus:outline-none focus:ring-2 focus:ring-offset-1",
                            o.isActive ? "bg-green-500 focus:ring-green-500" : "bg-slate-200 focus:ring-slate-400",
                          ].join(" ")}
                        >
                          <span className={[
                            "absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200",
                            o.isActive ? "translate-x-5" : "translate-x-0.5",
                          ].join(" ")} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {/* Departments tab */}
      {tab === "departments" && (
        <div className="grid grid-cols-5 gap-6">
          <Card className="col-span-3">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">Departments ({depts.length})</h3>
            {loading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10" />)}
              </div>
            ) : depts.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">No departments yet</p>
            ) : (
              <div className="space-y-2">
                {depts.map(d => (
                  <div key={d.id} className="flex items-center justify-between px-4 py-3 rounded-xl border border-slate-100 bg-slate-50">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{d.name}</p>
                      {d.state && <p className="text-xs text-slate-400">{d.state}</p>}
                    </div>
                    <span className="text-xs text-slate-400">{d.officerCount ?? 0} officers</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="col-span-2">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">New Department</h3>
            <form onSubmit={createDept} className="space-y-4">
              <Input
                label="Department Name"
                value={newDeptName}
                onChange={e => setNewDeptName(e.target.value)}
                placeholder="e.g. Maharashtra Region"
                required
              />
              <Button type="submit" loading={creatingDept} className="w-full">Create Department</Button>
            </form>
          </Card>
        </div>
      )}

      {showCreate && (
        <CreateOfficerModal onClose={() => setShowCreate(false)} onSuccess={reload} />
      )}
    </div>
  );
}
