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

  useEffect(() => { api.admin.departments().then(setDepts).catch(() => {}); }, []);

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

  const selectStyle = {
    height: "44px",
    padding: "0 12px",
    fontSize: "14px",
    borderRadius: "var(--radius-md)",
    background: "var(--color-fill)",
    border: "1px solid var(--color-border)",
    color: "var(--color-text)",
    outline: "none",
    width: "100%",
    transition: "all var(--dur-fast)",
  } as React.CSSProperties;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ background: "rgba(0,0,0,0.3)", backdropFilter: "blur(4px)" }}
    >
      <div
        className="bg-white w-full max-w-md"
        style={{ borderRadius: "var(--radius-xl)", boxShadow: "var(--shadow-xl)" }}
      >
        <div
          className="px-6 py-4 flex items-center justify-between"
          style={{ borderBottom: "1px solid var(--color-separator)" }}
        >
          <h3 className="text-headline">Create Officer</h3>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-[var(--color-fill)] transition-colors"
          >
            <svg className="w-4 h-4 text-[var(--color-text-tertiary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <Input label="Full Name" value={name} onChange={e => setName(e.target.value)} required placeholder="Riya Sharma" />
          <Input label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="officer@gov.in" />
          <Input label="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Minimum 8 characters" />
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--color-text-secondary)]">Role</label>
            <select value={role} onChange={e => setRole(e.target.value)} style={selectStyle}>
              <option value="officer">Officer</option>
              <option value="supervisor">Supervisor</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {depts.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">Department</label>
              <select value={deptId} onChange={e => setDeptId(e.target.value)} style={selectStyle}>
                <option value="">None</option>
                {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} className="flex-1">Cancel</Button>
            <Button type="submit" loading={loading} className="flex-1">Create Officer</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const { officer, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = useState<AdminTab>("officers");
  const [officers, setOfficers] = useState<OfficerAdmin[]>([]);
  const [depts, setDepts] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newDeptName, setNewDeptName] = useState("");
  const [newDeptState, setNewDeptState] = useState("");
  const [creatingDept, setCreatingDept] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!officer || officer.role !== "admin") { router.replace("/dashboard"); return; }
    Promise.all([api.admin.officers(), api.admin.departments()])
      .then(([o, d]) => { setOfficers(o); setDepts(d); })
      .catch(() => toast("Failed to load admin data", "error"))
      .finally(() => setLoading(false));
  }, [officer, authLoading]);

  const reload = () => {
    Promise.all([api.admin.officers(), api.admin.departments()])
      .then(([o, d]) => { setOfficers(o); setDepts(d); })
      .catch(() => toast("Failed to reload", "error"));
  };

  const toggleActive = async (o: OfficerAdmin) => {
    try {
      await api.admin.updateOfficer(o.id, { isActive: !o.isActive });
      if (o.isActive) await api.admin.invalidateSessions(o.id).catch(() => {});
      setOfficers(prev => prev.map(x => x.id === o.id ? { ...x, isActive: !x.isActive } : x));
      toast(o.isActive ? "Officer deactivated & sessions revoked" : "Officer activated", "success");
    } catch { toast("Failed to update officer", "error"); }
  };

  const createDept = async (e: FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    setCreatingDept(true);
    try {
      await api.admin.createDepartment({ name: newDeptName.trim(), state: newDeptState.trim() || undefined });
      setNewDeptName("");
      setNewDeptState("");
      reload();
      toast("Department created", "success");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Failed to create department", "error");
    } finally { setCreatingDept(false); }
  };

  if (authLoading) return (
    <div className="flex items-center justify-center py-24">
      <div className="w-7 h-7 rounded-full border-2 border-[var(--color-brand)] border-t-transparent animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-title text-[var(--color-text)]">Administration</h1>
        <p className="text-footnote mt-1">Manage officers and departments</p>
      </div>

      {/* Segmented tab control */}
      <div
        className="inline-flex gap-0.5 p-0.5 rounded-[var(--radius-pill)]"
        style={{ background: "var(--color-fill-hover)" }}
      >
        {(["officers", "departments"] as AdminTab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="text-sm font-medium px-5 py-1.5 rounded-[var(--radius-pill)] capitalize transition-all duration-[var(--dur-fast)]"
            style={
              tab === t
                ? { background: "var(--color-brand)", color: "#fff" }
                : { color: "var(--color-text-secondary)" }
            }
          >
            {t}
          </button>
        ))}
      </div>

      {/* Officers */}
      {tab === "officers" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setShowCreate(true)}>+ New Officer</Button>
          </div>
          <Card padding="none">
            {loading ? (
              <div>
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="px-5 py-4 flex items-center gap-4" style={i > 0 ? { borderTop: "1px solid var(--color-separator)" } : {}}>
                    <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />
                    <Skeleton className="h-3.5 flex-1" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                ))}
              </div>
            ) : officers.length === 0 ? (
              <div className="py-16 text-center text-footnote">No officers found</div>
            ) : (
              <>
                <div
                  className="grid grid-cols-12 gap-4 px-5 py-2.5 rounded-t-[var(--radius-lg)]"
                  style={{ background: "var(--color-fill)", borderBottom: "1px solid var(--color-separator)" }}
                >
                  <span className="col-span-4 text-caption">Officer</span>
                  <span className="col-span-3 text-caption">Department</span>
                  <span className="col-span-2 text-caption">Role</span>
                  <span className="col-span-2 text-caption">Joined</span>
                  <span className="col-span-1 text-caption text-right">Active</span>
                </div>
                <div>
                  {officers.map((o, i) => (
                    <div
                      key={o.id}
                      className="grid grid-cols-12 gap-4 px-5 py-3.5 items-center"
                      style={i > 0 ? { borderTop: "1px solid var(--color-separator)" } : {}}
                    >
                      <div className="col-span-4 flex items-center gap-3 min-w-0">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-[var(--color-brand)]"
                          style={{ background: "var(--color-brand-tint)" }}
                        >
                          <span className="text-xs font-semibold">{o.name.charAt(0)}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-[var(--color-text)] truncate">{o.name}</p>
                          <p className="text-footnote truncate">{o.email}</p>
                        </div>
                      </div>
                      <p className="col-span-3 text-footnote truncate">{o.departmentName || "—"}</p>
                      <div className="col-span-2">
                        <Badge
                          variant={o.role === "admin" ? "info" : o.role === "supervisor" ? "warning" : "neutral"}
                        >
                          {o.role}
                        </Badge>
                      </div>
                      <p className="col-span-2 text-footnote">{formatDate(o.createdAt)}</p>
                      <div className="col-span-1 flex justify-end">
                        <button
                          onClick={() => toggleActive(o)}
                          className="relative w-10 h-6 rounded-full transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand)] focus-visible:ring-offset-1"
                          style={{ background: o.isActive ? "var(--color-brand)" : "var(--color-fill-hover)" }}
                        >
                          <span
                            className="absolute top-1 left-0 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200"
                            style={{ transform: o.isActive ? "translateX(22px)" : "translateX(2px)" }}
                          />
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

      {/* Departments */}
      {tab === "departments" && (
        <div className="grid grid-cols-5 gap-5">
          <Card className="col-span-3">
            <h3 className="text-headline mb-4">Departments ({depts.length})</h3>
            {loading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10" />)}
              </div>
            ) : depts.length === 0 ? (
              <p className="text-footnote text-center py-8">No departments yet</p>
            ) : (
              <div className="space-y-2">
                {depts.map(d => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between px-4 py-3 rounded-[var(--radius-md)]"
                    style={{ background: "var(--color-fill)", border: "1px solid var(--color-border)" }}
                  >
                    <div>
                      <p className="text-[13px] font-medium text-[var(--color-text)]">{d.name}</p>
                      {d.state && <p className="text-footnote">{d.state}</p>}
                    </div>
                    <span className="text-footnote">{d.officerCount ?? 0} officers</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="col-span-2">
            <h3 className="text-headline mb-4">New Department</h3>
            <form onSubmit={createDept} className="space-y-4">
              <Input
                label="Department Name"
                value={newDeptName}
                onChange={e => setNewDeptName(e.target.value)}
                placeholder="e.g. Maharashtra Region"
                required
              />
              <Input
                label="State / Region (optional)"
                value={newDeptState}
                onChange={e => setNewDeptState(e.target.value)}
                placeholder="e.g. Maharashtra"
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
