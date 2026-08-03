import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Filter, Info, Star, Pause } from "lucide-react";
import { toast, Toaster } from "sonner";

// ─── Design tokens ────────────────────────────────────────────────────────────
const navy = "#123447";
const teal = "#0f6b78";
const teal2 = "#e7f5f7";
const ink = "#17212b";
const muted = "#667380";
const line = "#d7dee5";
const bg = "#f4f7f9";
const good = "#0f9f58";
const warn = "#d98b16";
const bad = "#d93025";

// ─── Shared UI primitives ─────────────────────────────────────────────────────

type StatusVariant = "good" | "warn" | "bad" | "neutral";

function Status({ v, children }: { v: StatusVariant; children: React.ReactNode }) {
  const styles: Record<StatusVariant, React.CSSProperties> = {
    good: { background: "#e4f5ec", color: "#0c7a42" },
    warn: { background: "#fff3df", color: "#8b570b" },
    bad: { background: "#fde8e6", color: "#a82218" },
    neutral: { background: "#edf2f7", color: "#465462" },
  };
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", borderRadius: 999,
      padding: "4px 9px", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap",
      ...styles[v],
    }}>{children}</span>
  );
}

function CapCreationCell({ value }: { value: string }) {
  if (!value || value === "—") return <>—</>;
  const color = value.startsWith("-") ? bad : value.startsWith("+") ? good : ink;
  return <span style={{ color, fontWeight: 700 }}>{value}</span>;
}

function exerciseHcDisplay(row: { officialScenario?: string; deliveryHC: string; rsHC: string; support: string; capacityCreation: string }, requireOfficial = false) {
  const blank = requireOfficial && (!row.officialScenario || row.officialScenario === "—");
  return {
    deliveryHC: blank ? "—" : row.deliveryHC,
    rsHC: blank ? "—" : row.rsHC,
    support: blank ? "—" : row.support,
    capacityCreation: blank ? "—" : row.capacityCreation,
  };
}

function Metric({ label, value, hint, valueStyle }: {
  label: string; value: React.ReactNode; hint?: string; valueStyle?: React.CSSProperties;
}) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${line}`, borderRadius: 8, padding: 14, minHeight: 98 }}>
      <div style={{ color: muted, fontSize: 12, marginBottom: 9 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800, ...valueStyle }}>{value}</div>
      {hint && <div style={{ color: muted, fontSize: 12, marginTop: 7 }}>{hint}</div>}
    </div>
  );
}

function Panel({ children, style, id }: { children: React.ReactNode; style?: React.CSSProperties; id?: string }) {
  return (
    <div id={id} style={{ background: "#fff", border: `1px solid ${line}`, borderRadius: 8, padding: 16, minWidth: 0, ...style }}>
      {children}
    </div>
  );
}

function PanelH3({ children }: { children: React.ReactNode }) {
  return <h3 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>{children}</h3>;
}

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      borderLeft: `4px solid ${teal}`, background: teal2,
      borderRadius: "0 8px 8px 0", padding: "12px 14px",
      color: "#23404a", lineHeight: 1.45, fontSize: 13,
    }}>{children}</div>
  );
}

function Btn({
  children, variant = "default", onClick, style,
}: {
  children: React.ReactNode;
  variant?: "default" | "primary" | "warn" | "danger" | "link";
  onClick?: () => void;
  style?: React.CSSProperties;
}) {
  const base: React.CSSProperties = {
    border: `1px solid ${line}`, borderRadius: 7, padding: "8px 11px",
    fontFamily: "inherit", fontSize: 13, cursor: "pointer", minHeight: 36,
    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
  };
  const variants: Record<string, React.CSSProperties> = {
    default: { background: "#fff", color: ink },
    primary: { background: teal, borderColor: teal, color: "#fff" },
    warn: { background: "#fff6e7", borderColor: "#f0c47d", color: "#946210" },
    danger: { background: bad, borderColor: bad, color: "#fff" },
    link: { background: "transparent", borderColor: "transparent", color: teal, padding: 0, minHeight: "auto", fontWeight: 600 },
  };
  return <button style={{ ...base, ...variants[variant], ...style }} onClick={onClick}>{children}</button>;
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label style={{ color: muted, display: "block", fontSize: 12, marginBottom: 5, fontWeight: 500 }}>{children}</label>;
}

function ReadOnlyText({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 13, color: ink, minHeight: 36, display: "flex", alignItems: "center", lineHeight: 1.4 }}>
      {children || "—"}
    </div>
  );
}

function Input({ value, defaultValue, readOnly, placeholder }: { value?: string; defaultValue?: string; readOnly?: boolean; placeholder?: string }) {
  const display = value ?? defaultValue ?? "";
  if (readOnly) return <ReadOnlyText>{display}</ReadOnlyText>;
  return (
    <input
      defaultValue={display}
      placeholder={placeholder}
      style={{
        width: "100%", border: `1px solid ${line}`, borderRadius: 6,
        minHeight: 36, boxSizing: "border-box", padding: "7px 9px", fontFamily: "inherit", fontSize: 13, color: ink,
        background: "#fff",
      }}
    />
  );
}

function Select({ options, defaultValue, disabled, readOnly }: { options: string[]; defaultValue?: string; disabled?: boolean; readOnly?: boolean }) {
  if (readOnly) return <ReadOnlyText>{defaultValue ?? options[0] ?? "—"}</ReadOnlyText>;
  return (
    <select defaultValue={defaultValue} disabled={disabled} style={{
      width: "100%", border: `1px solid ${line}`, borderRadius: 6,
      height: 36, boxSizing: "border-box", padding: "0 9px", fontFamily: "inherit", fontSize: 13, color: ink,
      background: disabled ? "#f0f3f5" : "#fff",
    }}>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
}

function Textarea({ placeholder, defaultValue }: { placeholder?: string; defaultValue?: string }) {
  return (
    <textarea
      placeholder={placeholder}
      defaultValue={defaultValue}
      style={{
        width: "100%", border: `1px solid ${line}`, borderRadius: 6,
        padding: "8px 9px", fontFamily: "inherit", fontSize: 13, color: ink,
        background: "#fff", minHeight: 82, resize: "vertical",
      }}
    />
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th style={{ background: "#eaf1f5", color: "#263542", fontWeight: 700, textAlign: "left", padding: 9, borderBottom: `1px solid ${line}`, fontSize: 12 }}>{children}</th>;
}

function Td({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <td style={{ padding: 9, borderBottom: `1px solid ${line}`, color: "#263542", verticalAlign: "middle", fontSize: 13, ...style }}>{children}</td>;
}

function Grid({ cols, children, style }: {
  cols?: "2" | "3" | "4" | "5" | "wide-left" | "wide-right";
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  const colMap: Record<string, string> = {
    "2": "repeat(2, minmax(0,1fr))",
    "3": "repeat(3, minmax(0,1fr))",
    "4": "repeat(4, minmax(0,1fr))",
    "5": "repeat(5, minmax(0,1fr))",
    "wide-left": "1.45fr .8fr",
    "wide-right": ".8fr 1.45fr",
  };
  return (
    <div style={{
      display: "grid", gap: 14,
      gridTemplateColumns: cols ? colMap[cols] : undefined,
      ...style,
    }}>{children}</div>
  );
}

function FieldGrid({ children, cols = 3, style }: { children: React.ReactNode; cols?: number; style?: React.CSSProperties }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, gap: 12, ...style }}>
      {children}
    </div>
  );
}

function CurrentToolkitPanel({ toolkit, subtaskSelect }: { toolkit: string; subtaskSelect?: boolean }) {
  const meta = toolkitMeta[toolkit] ?? null;
  const infoRows: [string, string][] = meta ? [
    ["Toolkit", toolkit],
    ["GBS Center", meta.gbsCenter],
    ["Domain", meta.domain],
    ["Process Level 1", meta.pl1],
    ["Process Level 2", meta.pl2],
    ["Process Level 3", meta.pl3],
    ["Customer Country", "Australia"],
  ] : [];
  return (
    <Panel style={{ marginBottom: 14 }}>
      <PanelH3>Current Toolkit</PanelH3>
      {!meta ? (
        <div style={{ color: muted, fontSize: 13, fontStyle: "italic" }}>No toolkit selected — open Manage Toolkits from the header settings.</div>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <tbody>
            {infoRows.map(([label, val]) => (
              <tr key={label}>
                <Td style={{ color: muted, width: "40%" }}>{label}</Td>
                <Td style={{ color: ink, fontWeight: label === "Toolkit" ? 600 : 400 }}>{val}</Td>
              </tr>
            ))}
            <tr>
              <Td style={{ color: muted, verticalAlign: "middle" }}>Subtasks</Td>
              <Td>
                {subtaskSelect && meta.subtasks.length ? (
                  <select style={{ border: `1px solid ${line}`, borderRadius: 5, padding: "4px 8px", fontSize: 13, fontFamily: "inherit", background: "#fff", cursor: "pointer" }}>
                    {meta.subtasks.map((s) => <option key={s}>{s}</option>)}
                  </select>
                ) : (
                  <span style={{ color: meta.subtasks.length ? ink : muted }}>
                    {meta.subtasks.length ? meta.subtasks.join("  ") : "—"}
                  </span>
                )}
              </Td>
            </tr>
          </tbody>
        </table>
      )}
    </Panel>
  );
}

function ToolkitInfoDialog({ open, onOpenChange, toolkit, zIndex = 200 }: { open: boolean; onOpenChange: (open: boolean) => void; toolkit: string; zIndex?: number }) {
  const meta = toolkitMeta[toolkit] ?? null;
  const customerCountries = meta ? ["Australia"] : [];
  const combineSubtasksTime = false;
  const selectedKPIs = meta ? (kpiByCountry["Australia"] ?? []).slice(0, 3) : [];
  const totalDeliveryHC = selectedKPIs.reduce((sum, item) => sum + parseFloat(item.deliveryHC), 0).toFixed(2);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.42)", zIndex }} />
        <Dialog.Content style={{ position: "fixed", top: "3vh", left: "50%", transform: "translateX(-50%)", background: bg, borderRadius: 10, boxShadow: "0 12px 48px rgba(0,0,0,.22)", width: 1080, maxWidth: "96vw", height: "94vh", zIndex: zIndex + 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ padding: "18px 24px 14px", borderBottom: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <div>
              <Dialog.Title style={{ margin: "0 0 3px", fontSize: 17, fontWeight: 700, color: ink }}>Toolkit Info</Dialog.Title>
              <Dialog.Description style={{ margin: 0, fontSize: 12, color: muted }}>
                {meta ? "Read-only toolkit configuration, including process mapping, subtasks, and Shared KPI scope." : "Toolkit details"}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 22, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
          </div>
          <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
            {!meta ? (
              <div style={{ color: muted, fontSize: 13, fontStyle: "italic" }}>No toolkit selected.</div>
            ) : (
              <div style={{ background: "#fff", border: `1px solid ${line}`, borderRadius: 8, padding: 18 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1.1fr .9fr", gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: muted, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>Toolkit details</div>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                      <tbody>
                        {([
                          ["Toolkit", toolkit],
                          ["GBS Center", meta.gbsCenter],
                          ["Domain", meta.domain],
                          ["Process Level 1", meta.pl1],
                          ["Process Level 2", meta.pl2],
                          ["Process Level 3", meta.pl3],
                          ["Customer Country", customerCountries.join(", ")],
                          ["Combine subtasks time", combineSubtasksTime ? "Yes" : "No"],
                        ] as [string, string][]).map(([label, value]) => (
                          <tr key={label}>
                            <Td style={{ color: muted, width: "42%", paddingLeft: 0 }}>{label}</Td>
                            <Td style={{ color: ink, fontWeight: label === "Toolkit" ? 600 : 400 }}>{value}</Td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: muted, textTransform: "uppercase", letterSpacing: ".06em" }}>Subtasks</div>
                      <span style={{ fontSize: 12, color: muted }}>{meta.subtasks.length} defined</span>
                    </div>
                    {meta.subtasks.length ? (
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                        <thead><tr><Th style={{ paddingLeft: 9 }}>#</Th><Th>Subtask</Th></tr></thead>
                        <tbody>
                          {meta.subtasks.map((name, index) => (
                            <tr key={name}>
                              <Td style={{ color: muted, width: 40 }}>{index + 1}</Td>
                              <Td>{name}</Td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div style={{ border: `1px dashed ${line}`, borderRadius: 8, padding: 14, color: muted, fontSize: 13 }}>
                        No subtasks defined.
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ marginTop: 18 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: muted, textTransform: "uppercase", letterSpacing: ".06em" }}>Shared KPI Scope Split</div>
                    <span style={{ fontSize: 12, color: muted }}>
                      {selectedKPIs.length ? `${selectedKPIs.length} lines · Delivery HC ${totalDeliveryHC}` : "Not configured"}
                    </span>
                  </div>
                  {!customerCountries.length ? (
                    <div style={{ border: `1px dashed ${line}`, borderRadius: 8, padding: 14, color: muted, fontSize: 13 }}>
                      Customer Country is not configured for this toolkit.
                    </div>
                  ) : selectedKPIs.length === 0 ? (
                    <div style={{ border: `1px dashed ${line}`, borderRadius: 8, padding: 14, color: muted, fontSize: 13 }}>
                      No KPI lines selected for this toolkit.
                    </div>
                  ) : (
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 720 }}>
                        <thead>
                          <tr>
                            <Th>Carrier</Th><Th>GBS Site</Th><Th>Shared KPI Line</Th><Th>Delivery HC</Th><Th>Distribution</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedKPIs.map((item) => (
                            <tr key={item.id}>
                              <Td>{item.carrier}</Td>
                              <Td>{item.site}</Td>
                              <Td>{item.kpiLine}</Td>
                              <Td>{item.deliveryHC}</Td>
                              <Td>{item.distribution}</Td>
                            </tr>
                          ))}
                          <tr style={{ fontWeight: 600, background: bg }}>
                            <Td>Total</Td><Td /><Td /><Td>{totalDeliveryHC}</Td><Td>100%</Td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          <div style={{ padding: "12px 20px", borderTop: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "flex-end" }}>
            <Dialog.Close asChild><Btn>Close</Btn></Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ToolkitManagementDialog({
  open,
  onOpenChange,
  currentToolkit,
  initialView = "list",
  onCurrentToolkitSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentToolkit: string;
  initialView?: "list" | "edit";
  onCurrentToolkitSaved: (name: string) => void;
}) {
  const [view, setView] = useState<"list" | "form">("list");
  const [formMode, setFormMode] = useState<"create" | "edit">("edit");
  const [editingToolkitName, setEditingToolkitName] = useState<string | null>(null);
  const [closeAfterSave, setCloseAfterSave] = useState(false);
  const [name, setName] = useState("");
  const [gbsCenter, setGbsCenter] = useState("GBS China");
  const [domain, setDomain] = useState("Finance");
  const [pl1, setPl1] = useState("Record to Report");
  const [pl2, setPl2] = useState("Bank Reconciliation");
  const [pl3, setPl3] = useState("BANK RECONCILIATION");
  const [selectedCountries, setSelectedCountries] = useState<string[]>(["Australia"]);
  const [combineSubtasksTime, setCombineSubtasksTime] = useState(false);
  const [subtasks, setSubtasks] = useState<{ id: number; name: string }[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editVal, setEditVal] = useState("");
  const [adding, setAdding] = useState(false);
  const [addVal, setAddVal] = useState("");
  const [kpiOpen, setKpiOpen] = useState(false);
  const [selectedKPIs, setSelectedKPIs] = useState<KPILine[]>([]);
  const [dialogChecked, setDialogChecked] = useState<Set<string>>(new Set());
  const [deletedToolkits, setDeletedToolkits] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const pl1Options = ["Accounts Payable", "Record to Report", "Procure to Pay", "Booking", "Documentation"];
  const pl2ByPl1: Record<string, string[]> = {
    "Accounts Payable": ["AP Classification", "Invoice Processing", "Vendor Payments"],
    "Record to Report": ["Bank Reconciliation", "Month-end Close", "Intercompany"],
    "Procure to Pay": ["Purchase Orders", "GR/IR Clearing"],
    "Booking": ["Booking Amendments", "Booking Confirmation"],
    "Documentation": ["Blank Forms", "BL Issuance"],
  };
  const pl3ByPl2: Record<string, string[]> = {
    "Bank Reconciliation": ["BANK RECONCILIATION", "BANK REC - MANUAL", "BANK REC - AUTO EXCEPTION"],
    "AP Classification": ["AP CLASSIFICATION", "AP BOOKING"],
    "Invoice Processing": ["INVOICE PROCESSING"],
    "Month-end Close": ["MONTH-END CLOSE"],
    "Intercompany": ["INTERCOMPANY RECONCILIATION"],
    "Purchase Orders": ["PURCHASE ORDERS"],
    "GR/IR Clearing": ["GR/IR CLEARING"],
    "Booking Amendments": ["BOOKING AMENDMENTS"],
    "Booking Confirmation": ["BOOKING CONFIRMATION"],
    "Blank Forms": ["BLANK FORMS"],
    "BL Issuance": ["BL ISSUANCE"],
    "Vendor Payments": ["VENDOR PAYMENTS"],
  };
  const pl2Options = pl2ByPl1[pl1] ?? [];
  const pl3Options = pl3ByPl2[pl2] ?? [];
  const availableKPIs = selectedCountries.flatMap((country) => kpiByCountry[country] ?? []);
  const totalHC = selectedKPIs.reduce((sum, item) => sum + parseFloat(item.deliveryHC), 0).toFixed(2);
  const controlStyle: React.CSSProperties = { width: "100%", height: 36, boxSizing: "border-box", border: `1px solid ${line}`, borderRadius: 6, padding: "0 9px", fontSize: 13, fontFamily: "inherit", color: ink, background: "#fff" };
  const inputStyle: React.CSSProperties = { width: "100%", border: `1px solid ${line}`, borderRadius: 5, padding: "5px 8px", fontSize: 13, fontFamily: "inherit", outline: "none" };

  const loadForm = (toolkitName: string | null, seedKpi = true) => {
    const meta = toolkitName ? toolkitMeta[toolkitName] : null;
    setName(toolkitName ?? "");
    setGbsCenter(meta?.gbsCenter ?? "GBS China");
    setDomain(meta?.domain ?? "Finance");
    setPl1(meta?.pl1 ?? "Record to Report");
    setPl2(meta?.pl2 ?? "Bank Reconciliation");
    setPl3(meta?.pl3 ?? "BANK RECONCILIATION");
    setSelectedCountries(toolkitName ? ["Australia"] : []);
    setCombineSubtasksTime(false);
    setSubtasks((meta?.subtasks ?? []).map((item, index) => ({ id: index + 1, name: item })));
    const seeded = seedKpi && toolkitName ? (kpiByCountry["Australia"] ?? []).slice(0, 3) : [];
    setSelectedKPIs(seeded);
    setDialogChecked(new Set(seeded.map((item) => item.id)));
    setEditingId(null);
    setAdding(false);
    setAddVal("");
    setKpiOpen(false);
  };

  const openCreate = () => {
    setFormMode("create");
    setEditingToolkitName(null);
    setCloseAfterSave(false);
    setView("form");
    loadForm(null, false);
  };
  const openEdit = (toolkitName: string, options?: { closeAfterSave?: boolean }) => {
    setFormMode("edit");
    setEditingToolkitName(toolkitName);
    setCloseAfterSave(Boolean(options?.closeAfterSave));
    setView("form");
    loadForm(toolkitName);
  };

  useEffect(() => {
    if (!open) return;
    setDeleteTarget(null);
    setKpiOpen(false);
    if (initialView === "edit") {
      if (currentToolkit && toolkitMeta[currentToolkit] && !deletedToolkits.includes(currentToolkit)) {
        openEdit(currentToolkit, { closeAfterSave: true });
      } else {
        setView("list");
        setFormMode("edit");
        setEditingToolkitName(null);
        setCloseAfterSave(false);
      }
    } else {
      setView("list");
      setFormMode("edit");
      setEditingToolkitName(null);
      setCloseAfterSave(false);
    }
  }, [open, initialView, currentToolkit]);

  const visibleToolkits = Object.entries(toolkitMeta).filter(([toolkitName]) => !deletedToolkits.includes(toolkitName));
  const confirmDeleteToolkit = () => {
    if (!deleteTarget) return;
    const removed = deleteTarget;
    setDeletedToolkits((prev) => [...prev, removed]);
    if (currentToolkit === removed) onCurrentToolkitSaved("");
    setDeleteTarget(null);
    setEditingToolkitName(null);
    setCloseAfterSave(false);
    setView("list");
    toast.success(`${removed} deleted.`);
  };

  const nextId = () => Math.max(0, ...subtasks.map((item) => item.id)) + 1;
  const saveEdit = () => {
    if (editVal.trim()) setSubtasks((prev) => prev.map((item) => item.id === editingId ? { ...item, name: editVal.trim() } : item));
    setEditingId(null);
  };
  const confirmAdd = () => {
    if (addVal.trim()) setSubtasks((prev) => [...prev, { id: nextId(), name: addVal.trim() }]);
    setAddVal("");
    setAdding(false);
  };
  const updateCountries = (countries: string[]) => {
    setSelectedCountries(countries);
    const allowed = new Set(countries.flatMap((country) => (kpiByCountry[country] ?? []).map((item) => item.id)));
    setSelectedKPIs((prev) => prev.filter((item) => allowed.has(item.id)));
    setDialogChecked((prev) => new Set([...prev].filter((id) => allowed.has(id))));
  };
  const toggleDialog = (id: string) =>
    setDialogChecked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const confirmKPISelection = () => {
    setSelectedKPIs(availableKPIs.filter((item) => dialogChecked.has(item.id)));
    setKpiOpen(false);
  };
  const removeKPI = (id: string) => {
    setSelectedKPIs((prev) => prev.filter((item) => item.id !== id));
    setDialogChecked((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };
  const selectToolkit = (toolkitName: string) => {
    if (!toolkitMeta[toolkitName]) return;
    onCurrentToolkitSaved(toolkitName);
    toast.success(`${toolkitName} set as current toolkit.`);
    onOpenChange(false);
  };
  const handleSave = () => {
    if (!name.trim()) {
      toast.warning("Toolkit name is required.");
      return;
    }
    const savedName = name.trim();
    if (formMode === "edit" && (closeAfterSave || editingToolkitName === currentToolkit)) {
      onCurrentToolkitSaved(savedName);
    }
    toast.success(formMode === "create" ? "Toolkit created." : "Toolkit updated.");
    if (closeAfterSave) {
      onOpenChange(false);
      return;
    }
    setView("list");
  };

  const title =
    view === "list" ? "Manage All Toolkits"
      : formMode === "create" ? "Add Toolkit"
        : "Edit Toolkit";
  const subtitle =
    view === "list"
      ? "Select a toolkit as the current workspace, or edit and add toolkits."
      : "Define toolkit process mapping, subtasks, and shared KPI scope.";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.42)", zIndex: 220 }} />
        <Dialog.Content style={{ position: "fixed", top: "2.5vh", left: "50%", transform: "translateX(-50%)", background: bg, borderRadius: 10, boxShadow: "0 12px 48px rgba(0,0,0,.22)", width: 1240, maxWidth: "97vw", height: "95vh", zIndex: 221, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ padding: "18px 24px 14px", borderBottom: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <div>
              <Dialog.Title style={{ margin: "0 0 3px", fontSize: 17, fontWeight: 700, color: ink }}>{title}</Dialog.Title>
              <Dialog.Description style={{ margin: 0, fontSize: 12, color: muted }}>{subtitle}</Dialog.Description>
            </div>
            <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 22, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
          </div>

          <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
            {view === "form" && (
              <div style={{ marginBottom: 14 }}>
                <Btn variant="link" onClick={() => { setCloseAfterSave(false); setView("list"); }}>← Back to toolkit list</Btn>
              </div>
            )}
            {view === "list" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <span style={{ color: muted, fontSize: 12 }}>{visibleToolkits.length} toolkits</span>
                  <Btn variant="primary" onClick={openCreate}>Add Toolkit</Btn>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 980 }}>
                    <thead>
                      <tr>
                        <Th>Toolkit Name</Th><Th>GBS Center</Th><Th>Domain</Th>
                        <Th>Process Level 1</Th><Th>Process Level 2</Th><Th>Process Level 3</Th>
                        <Th>Subtasks</Th><Th>Action</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleToolkits.map(([toolkitName, meta]) => {
                        const isCurrent = currentToolkit === toolkitName;
                        return (
                          <tr
                            key={toolkitName}
                            style={{ background: isCurrent ? teal2 : undefined }}
                          >
                            <Td style={{ fontWeight: 600, color: isCurrent ? teal : ink }}>
                              {toolkitName}
                              {isCurrent && <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 600, color: muted }}>Current</span>}
                            </Td>
                            <Td>{meta.gbsCenter}</Td>
                            <Td>{meta.domain}</Td>
                            <Td>{meta.pl1}</Td>
                            <Td>{meta.pl2}</Td>
                            <Td>{meta.pl3}</Td>
                            <Td>{meta.subtasks.length ? meta.subtasks.join("; ") : "—"}</Td>
                            <Td>
                              <div style={{ display: "flex", gap: 6 }}>
                                <Btn
                                  variant="primary"
                                  onClick={() => { if (!isCurrent) selectToolkit(toolkitName); }}
                                  style={isCurrent ? { opacity: 0.55, cursor: "not-allowed" } : undefined}
                                >
                                  {isCurrent ? "Selected" : "Select"}
                                </Btn>
                                <Btn onClick={() => openEdit(toolkitName)}>Edit</Btn>
                              </div>
                            </Td>
                          </tr>
                        );
                      })}
                      {visibleToolkits.length === 0 && (
                        <tr>
                          <td colSpan={8} style={{ padding: 18, textAlign: "center", color: muted, fontSize: 13 }}>No toolkits available.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {view === "form" && (
              <div style={{ display: "grid", gridTemplateColumns: "1.15fr .85fr", gap: 16, alignItems: "start" }}>
                <Panel style={{ marginBottom: 0 }}>
                  <PanelH3>Process Mapping</PanelH3>
                  <FieldGrid cols={2}>
                    <F label="Toolkit name"><input value={name} onChange={(e) => setName(e.target.value)} style={controlStyle} /></F>
                    <F label="GBS Center">
                      <select value={gbsCenter} onChange={(e) => setGbsCenter(e.target.value)} style={controlStyle}>
                        {["GBS China", "GBS India", "GBS Philippines", "GBS Americas", "GBS Lebanon", "GBS Estonia", "GBS Portugal"].map((option) => <option key={option}>{option}</option>)}
                      </select>
                    </F>
                    <F label="Domain">
                      <select value={domain} onChange={(e) => setDomain(e.target.value)} style={controlStyle}>
                        {["Finance", "HR", "Procurement", "Customer Care"].map((option) => <option key={option}>{option}</option>)}
                      </select>
                    </F>
                    <F label="Process Level 1">
                      <select value={pl1} onChange={(e) => { setPl1(e.target.value); setPl2(""); setPl3(""); }} style={{ ...controlStyle, cursor: "pointer" }}>
                        {pl1Options.map((option) => <option key={option}>{option}</option>)}
                      </select>
                    </F>
                    <F label="Process Level 2">
                      <select value={pl2} onChange={(e) => { setPl2(e.target.value); setPl3(""); }} style={{ ...controlStyle, background: pl2Options.length ? "#fff" : bg, cursor: pl2Options.length ? "pointer" : "not-allowed" }} disabled={!pl2Options.length}>
                        {pl2Options.length === 0 && <option value="">— select PL1 first —</option>}
                        {pl2Options.map((option) => <option key={option}>{option}</option>)}
                      </select>
                    </F>
                    <F label="Process Level 3">
                      <select value={pl3} onChange={(e) => setPl3(e.target.value)} style={{ ...controlStyle, background: pl3Options.length ? "#fff" : bg, cursor: pl3Options.length ? "pointer" : "not-allowed" }} disabled={!pl3Options.length}>
                        {pl3Options.length === 0 && <option value="">— select PL2 first —</option>}
                        {pl3Options.map((option) => <option key={option}>{option}</option>)}
                      </select>
                    </F>
                  </FieldGrid>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14, alignItems: "start" }}>
                    <div>
                      <FieldLabel>Customer Country</FieldLabel>
                      <CheckboxMultiSelect options={ALL_COUNTRIES} value={selectedCountries} onChange={updateCountries} placeholder="Select customer countries" width="100%" />
                    </div>
                    <F label="Combine subtasks time">
                      <div style={{ display: "flex", alignItems: "center", gap: 16, height: 36 }}>
                        {([
                          { value: false, label: "No" },
                          { value: true, label: "Yes" },
                        ] as const).map((option) => (
                          <label key={option.label} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: ink, cursor: "pointer", fontFamily: "inherit" }}>
                            <input
                              type="radio"
                              name="combine-subtasks-time"
                              checked={combineSubtasksTime === option.value}
                              onChange={() => setCombineSubtasksTime(option.value)}
                              style={{ accentColor: teal, cursor: "pointer" }}
                            />
                            {option.label}
                          </label>
                        ))}
                      </div>
                    </F>
                  </div>
                </Panel>
                <Panel style={{ marginBottom: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Subtasks</h3>
                    <Btn onClick={() => { setAdding(true); setAddVal(""); }}>+ Add Subtask</Btn>
                  </div>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <thead>
                      <tr style={{ background: bg }}>
                        <Th>#</Th><Th>Subtask name</Th><Th>Action</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {subtasks.map((item, index) => (
                        <tr key={item.id}>
                          <Td style={{ color: muted, width: 32 }}>{index + 1}</Td>
                          <Td>
                            {editingId === item.id ? (
                              <input autoFocus value={editVal} onChange={(e) => setEditVal(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); if (e.key === "Escape") setEditingId(null); }} style={inputStyle} />
                            ) : item.name}
                          </Td>
                          <Td>
                            {editingId === item.id ? (
                              <div style={{ display: "flex", gap: 6 }}>
                                <Btn onClick={saveEdit}>Save</Btn>
                                <Btn onClick={() => setEditingId(null)}>✕</Btn>
                              </div>
                            ) : (
                              <div style={{ display: "flex", gap: 6 }}>
                                <Btn onClick={() => { setEditingId(item.id); setEditVal(item.name); }}>Edit</Btn>
                                <Btn onClick={() => setSubtasks((prev) => prev.filter((row) => row.id !== item.id))}>Delete</Btn>
                              </div>
                            )}
                          </Td>
                        </tr>
                      ))}
                      {adding && (
                        <tr>
                          <Td style={{ color: muted }}>{subtasks.length + 1}</Td>
                          <Td><input autoFocus value={addVal} onChange={(e) => setAddVal(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") confirmAdd(); if (e.key === "Escape") setAdding(false); }} style={inputStyle} /></Td>
                          <Td>
                            <div style={{ display: "flex", gap: 6 }}>
                              <Btn onClick={confirmAdd}>Save</Btn>
                              <Btn onClick={() => setAdding(false)}>✕</Btn>
                            </div>
                          </Td>
                        </tr>
                      )}
                      {subtasks.length === 0 && !adding && (
                        <tr><td colSpan={3} style={{ padding: 14, textAlign: "center", color: muted, fontSize: 13 }}>No subtasks yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </Panel>
                <Panel style={{ gridColumn: "1 / -1", marginBottom: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Shared KPI Scope Split</h3>
                    <Btn onClick={() => setKpiOpen(true)} disabled={selectedCountries.length === 0}>Select KPI Lines</Btn>
                  </div>
                  {selectedCountries.length === 0 ? (
                    <div style={{ color: muted, fontSize: 13, fontStyle: "italic" }}>Select Customer Country above to enable KPI line selection.</div>
                  ) : selectedKPIs.length === 0 ? (
                    <div style={{ color: muted, fontSize: 13, fontStyle: "italic" }}>No KPI lines selected — click "Select KPI Lines" to add.</div>
                  ) : (
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                      <thead><tr><Th>Carrier</Th><Th>GBS Site</Th><Th>Shared KPI Line</Th><Th>Delivery HC</Th><Th>Distribution</Th><Th>Action</Th></tr></thead>
                      <tbody>
                        {selectedKPIs.map((item) => (
                          <tr key={item.id}>
                            <Td>{item.carrier}</Td><Td>{item.site}</Td><Td>{item.kpiLine}</Td><Td>{item.deliveryHC}</Td><Td>{item.distribution}</Td>
                            <Td><Btn onClick={() => removeKPI(item.id)}>Remove</Btn></Td>
                          </tr>
                        ))}
                        <tr style={{ fontWeight: 600, background: bg }}>
                          <Td>Total</Td><Td /><Td /><Td>{totalHC}</Td><Td>100%</Td><Td />
                        </tr>
                      </tbody>
                    </table>
                  )}
                </Panel>
              </div>
            )}
          </div>

          <div style={{ padding: "12px 20px", borderTop: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div>
              {formMode === "edit" && editingToolkitName && view === "form" && (
                <Btn variant="danger" onClick={() => setDeleteTarget(editingToolkitName)}>Delete Toolkit</Btn>
              )}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {view === "list" ? (
                <Dialog.Close asChild><Btn>Close</Btn></Dialog.Close>
              ) : (
                <>
                  <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
                  <Btn variant="primary" onClick={handleSave}>Save Toolkit</Btn>
                </>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>

      <Dialog.Root open={kpiOpen} onOpenChange={setKpiOpen}>
        <Dialog.Portal>
          <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", zIndex: 240 }} />
          <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 920, maxWidth: "94vw", maxHeight: "82vh", display: "flex", flexDirection: "column", zIndex: 241 }}>
            <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: ink }}>Select Shared KPI Lines</div>
                <div style={{ fontSize: 12, color: muted, marginTop: 2 }}>{dialogChecked.size} selected · filtered by: {selectedCountries.join(", ") || "—"}</div>
              </div>
              <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
            </div>
            <Dialog.Title style={{ display: "none" }}>Select Shared KPI Lines</Dialog.Title>
            <Dialog.Description style={{ display: "none" }}>Choose KPI lines filtered by the selected customer countries.</Dialog.Description>
            <div style={{ overflowY: "auto", flex: 1, padding: "0 24px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead style={{ position: "sticky", top: 0, background: "#fff", zIndex: 1 }}>
                  <tr><Th style={{ paddingLeft: 0, width: 36 }}></Th><Th>Carrier</Th><Th>GBS Site</Th><Th>Shared KPI Line</Th><Th>Delivery HC</Th><Th>Distribution</Th></tr>
                </thead>
                <tbody>
                  {availableKPIs.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: "20px", textAlign: "center", color: muted, fontSize: 13, fontStyle: "italic" }}>No KPI lines available for the selected countries.</td></tr>
                  ) : availableKPIs.map((item) => (
                    <tr key={item.id} onClick={() => toggleDialog(item.id)} style={{ cursor: "pointer", background: dialogChecked.has(item.id) ? teal2 : "transparent" }}>
                      <Td style={{ paddingLeft: 0 }}>
                        <input type="checkbox" checked={dialogChecked.has(item.id)} onChange={() => toggleDialog(item.id)} style={{ cursor: "pointer", accentColor: teal }} />
                      </Td>
                      <Td>{item.carrier}</Td><Td>{item.site}</Td><Td>{item.kpiLine}</Td><Td>{item.deliveryHC}</Td><Td>{item.distribution}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding: "16px 24px", borderTop: `1px solid ${line}`, display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
              <Btn variant="primary" onClick={confirmKPISelection}>Confirm Selection</Btn>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={Boolean(deleteTarget)} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", zIndex: 240 }} />
          <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 470, maxWidth: "90vw", zIndex: 241, overflow: "hidden" }}>
            <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Dialog.Title style={{ margin: 0, fontSize: 16, fontWeight: 700, color: ink }}>Delete Toolkit</Dialog.Title>
              <Dialog.Description style={{ display: "none" }}>Confirm permanent deletion of this toolkit.</Dialog.Description>
              <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
            </div>
            <div style={{ padding: "18px 24px 24px" }}>
              <p style={{ margin: "0 0 14px", color: bad, fontSize: 13, fontWeight: 600 }}>
                This action cannot be undone. Exercises and scenarios linked to this toolkit will no longer be available in the workspace.
              </p>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 18 }}>
                <tbody>
                  <tr><Td style={{ color: muted, width: "42%" }}>Toolkit</Td><Td style={{ fontWeight: 600 }}>{deleteTarget}</Td></tr>
                  {deleteTarget === currentToolkit && (
                    <tr><Td style={{ color: muted }}>Workspace</Td><Td>This is the current toolkit and will be cleared after delete.</Td></tr>
                  )}
                </tbody>
              </table>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
                <Btn variant="danger" onClick={confirmDeleteToolkit}>Delete Toolkit</Btn>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Dialog.Root>
  );
}


const derivedHintBoxStyle: React.CSSProperties = {
  marginTop: 12,
  padding: "10px 12px",
  background: bg,
  borderRadius: 6,
  border: `1px solid ${line}`,
  fontSize: 12,
  color: muted,
  lineHeight: 1.55,
};

function DerivedHintBox({ lines }: { lines: { label: string; note?: string; value: string }[] }) {
  return (
    <div style={derivedHintBoxStyle}>
      {lines.map((line) => (
        <div key={line.label}>
          <span style={{ color: ink, fontWeight: 600 }}>{line.label}</span>
          {line.note ? ` (${line.note})` : ""}: {line.value}
        </div>
      ))}
    </div>
  );
}

function CalcTable({ rows }: { rows: [string, string][] }) {
  return (
    <DerivedHintBox
      lines={rows.map(([label, value]) => ({ label, value }))}
    />
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><FieldLabel>{label}</FieldLabel>{children}</div>;
}

function CheckboxMultiSelect({ options, value, onChange, placeholder, width = 240, formatValue }: {
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder: string;
  width?: number | string;
  formatValue?: (value: string[]) => string;
}) {
  const [open, setOpen] = useState(false);
  const displayValue = value.length ? (formatValue ? formatValue(value) : value.join(", ")) : placeholder;
  return (
    <div style={{ position: "relative", width }}>
      <button onClick={() => setOpen((current) => !current)} style={{ width: "100%", minHeight: 36, border: `1px solid ${line}`, borderRadius: 6, padding: "7px 10px", fontFamily: "inherit", fontSize: 13, color: value.length ? ink : muted, background: "#fff", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left", gap: 10 }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{displayValue}</span>
        <span style={{ color: muted, flexShrink: 0 }}>▾</span>
      </button>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 20, maxHeight: 260, overflowY: "auto", background: "#fff", border: `1px solid ${line}`, borderRadius: 6, boxShadow: "0 8px 24px rgba(18,52,71,.14)", padding: 6 }}>
          {options.map((option) => {
            const selected = value.includes(option);
            return (
              <label key={option} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", borderRadius: 4, cursor: "pointer", background: selected ? teal2 : "#fff", color: ink, fontSize: 13 }}>
                <input type="checkbox" checked={selected} onChange={() => onChange(selected ? value.filter((item) => item !== option) : [...value, option])} style={{ accentColor: teal }} />
                {option}
              </label>
            );
          })}
          {value.length > 0 && <button onClick={() => onChange([])} style={{ width: "100%", border: "none", borderTop: `1px solid ${line}`, background: "#fff", color: teal, padding: "7px 8px 3px", marginTop: 4, cursor: "pointer", textAlign: "left", fontFamily: "inherit", fontSize: 13 }}>Clear selection</button>}
        </div>
      )}
    </div>
  );
}

// ─── Roles & unified navigation ───────────────────────────────────────────────

type Role = "agent" | "approver" | "ho" | "supervisor";

function readPrototypeQuery() {
  if (typeof window === "undefined") return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

type NavItem = { id: string; label: string; num: string };
type RoleNavGroup = {
  role: Role;
  label: string;
  description: string;
  statusLabel: string;
  items: NavItem[];
};

const ROLE_NAV_GROUPS: RoleNavGroup[] = [
  {
    role: "agent",
    label: "Agent / TMS Participant",
    description: "TMS-only: start, pause, and end timing sessions. No simulation or governance.",
    statusLabel: "Ravi Kumar · Agent",
    items: [
      { id: "session", label: "TMS Session", num: "01" },
      { id: "list", label: "TMS List", num: "02" },
    ],
  },
  {
    role: "supervisor",
    label: "Supervisor / Team Lead",
    description: "Full RST workspace: toolkits, exercises, Associated Data, scenarios, and submit for validation.",
    statusLabel: "Chen Wei · Supervisor",
    items: [
      { id: "config", label: "Toolkit", num: "01" },
      { id: "exercise", label: "Exercise", num: "02" },
    ],
  },
  {
    role: "approver",
    label: "Approver",
    description: "Review submitted packages and approve or return. Also access Global Dashboard and Benchmarking. Cannot edit inputs or run simulations.",
    statusLabel: "Allen HE · Local Transformation Head",
    items: [
      { id: "queue", label: "Approval Queue", num: "01" },
      { id: "repository", label: "RST Repository", num: "02" },
      { id: "supportrepo", label: "Support Repository", num: "03" },
      { id: "approvals", label: "Validation Workflow", num: "04" },
      { id: "dashboard", label: "Global Dashboard", num: "05" },
      { id: "benchmark", label: "Benchmarking", num: "06" },
    ],
  },
  {
    role: "ho",
    label: "HO Governance",
    description: "Global cockpit: completion, aging, capacity creation, repositories, and PL3 benchmarks.",
    statusLabel: "Central governance",
    items: [
      { id: "dashboard", label: "Global Dashboard", num: "01" },
      { id: "repository", label: "RST Repository", num: "02" },
      { id: "supportrepo", label: "Support Repository", num: "03" },
      { id: "benchmark", label: "Benchmarking", num: "04" },
    ],
  },
];

function navPath(role: Role, itemId: string) {
  return `${role}:${itemId}`;
}

function parseNavPath(path: string): { role: Role; itemId: string } | null {
  const [role, itemId] = path.split(":");
  if (role !== "agent" && role !== "supervisor" && role !== "approver" && role !== "ho") return null;
  if (!itemId) return null;
  return { role, itemId };
}

function menuHighlightFor(role: Role, screen: string): string {
  if (role === "agent") return screen === "list" ? "list" : "session";
  if (role === "supervisor") {
    if (screen === "config" || screen === "toolkit-form") return "config";
    return "exercise";
  }
  if (role === "approver") return screen === "review" ? "queue" : screen;
  if (role === "ho") return screen;
  return screen;
}

function resolveBootstrapNav(): { path: string; initialScreen: string } {
  const q = readPrototypeQuery();
  const roleParam = q.get("role");
  const screenParam = q.get("screen");
  const role: Role =
    roleParam === "agent" || roleParam === "supervisor" || roleParam === "approver" || roleParam === "ho"
      ? roleParam
      : "supervisor";
  const defaults: Record<Role, string> = {
    agent: "session",
    supervisor: "exercise",
    approver: "queue",
    ho: "dashboard",
  };
  let screen = screenParam || defaults[role];
  if (role === "supervisor" && (screen === "access" || screen === "setup" || screen === "tms" || screen === "support" || screen === "calendar" || screen === "volume")) {
    screen = "exercise";
  }
  const itemId = menuHighlightFor(role, screen);
  return { path: navPath(role, itemId), initialScreen: screen };
}

// ─── Shared Sidebar ────────────────────────────────────────────────────────────

function GroupedSidebar({
  groups, activePath, onNav,
}: {
  groups: RoleNavGroup[];
  activePath: string;
  onNav: (path: string) => void;
}) {
  return (
    <aside style={{ background: navy, color: "#fff", padding: "16px 12px", minWidth: 0, overflowY: "auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 8px 16px", borderBottom: "1px solid rgba(255,255,255,.16)", marginBottom: 14 }}>
        <div style={{ width: 36, height: 36, borderRadius: 7, background: "#fff", color: teal, display: "grid", placeItems: "center", fontWeight: 800, flexShrink: 0 }}>RST</div>
        <div>
          <strong style={{ display: "block", fontSize: 15 }}>Right Sizing Tool</strong>
          <span style={{ color: "#b9c8d2", fontSize: 12 }}>Prototype · all roles</span>
        </div>
      </div>
      <nav style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {groups.map((group) => (
          <div key={group.role}>
            <div style={{ padding: "0 8px 8px" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#fff", letterSpacing: 0.2 }}>{group.label}</div>
              <div style={{ marginTop: 4, fontSize: 11, color: "#9bb0bc", lineHeight: 1.4 }}>{group.description}</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {group.items.map((item) => {
                const path = navPath(group.role, item.id);
                const active = activePath === path;
                return (
                  <button
                    key={path}
                    onClick={() => onNav(path)}
                    style={{
                      width: "100%", border: 0, borderRadius: 7,
                      background: active ? "rgba(255,255,255,.18)" : "transparent",
                      color: active ? "#fff" : "#d9e5ec",
                      display: "flex", alignItems: "center", gap: 10,
                      padding: "9px 10px", textAlign: "left", cursor: "pointer",
                      fontFamily: "inherit", fontSize: 13,
                    }}
                  >
                    <span style={{ width: 22, textAlign: "center", color: "#9bd1d9", fontWeight: 700, fontSize: 11 }}>{item.num}</span>
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}

function AppShell({
  sidebar, header, children, sidebarWidth = 240,
}: { sidebar: React.ReactNode; header: React.ReactNode; children: React.ReactNode; sidebarWidth?: number }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `${sidebarWidth}px 1fr`, minHeight: "100vh", fontFamily: "Inter, Arial, sans-serif", fontSize: 14, color: ink, background: bg }}>
      {sidebar}
      <main style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
        {header}
        <div style={{ padding: "22px 24px 40px" }}>{children}</div>
      </main>
    </div>
  );
}

function Header({ left, right }: { left: React.ReactNode; right?: React.ReactNode }) {
  return (
    <header style={{
      background: "#fff", borderBottom: `1px solid ${line}`, padding: "14px 24px",
      display: "flex", justifyContent: "space-between", alignItems: "center", gap: 18,
      position: "sticky", top: 0, zIndex: 10,
    }}>
      <div>{left}</div>
      {right && <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>{right}</div>}
    </header>
  );
}

function PageHead({ left, right, status }: { left?: React.ReactNode; right?: React.ReactNode; status?: React.ReactNode }) {
  if (!left && !right && !status) return null;
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>{left}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto", flexShrink: 0 }}>
        {status}
        {right}
      </div>
    </div>
  );
}

// ─── AGENT VIEW ───────────────────────────────────────────────────────────────

type AgentScreen = "session" | "list";

const PAUSED_SESSIONS = [
  { id: "TMS-1041-20250723-001", pauseTime: "2025 Jul 23 09:14", ref: "INV-8841" },
  { id: "TMS-1041-20250723-002", pauseTime: "2025 Jul 23 10:52", ref: "INV-8842" },
  { id: "TMS-1041-20250722-003", pauseTime: "2025 Jul 22 16:30", ref: "INV-8801" },
  { id: "TMS-1041-20250722-004", pauseTime: "2025 Jul 22 14:05", ref: "INV-8799" },
  { id: "TMS-1041-20250721-005", pauseTime: "2025 Jul 21 11:18", ref: "INV-8765" },
  { id: "TMS-1041-20250721-006", pauseTime: "2025 Jul 21 09:44", ref: "INV-8761" },
  { id: "TMS-1041-20250718-007", pauseTime: "2025 Jul 18 15:22", ref: "INV-8720" },
];

const RECENT_SESSIONS = [
  { id: "TMS-1042-20250723-001", toolkit: "Bank Rec Manual Check", pl4: "Manual match",  start: "23 Jul 09:10", end: "23 Jul 10:08", dur: "58m", ref: "INV-8841", vol: "25", ct: "139s", remarks: "" },
  { id: "TMS-1038-20250722-001", toolkit: "Bank Rec Manual Check", pl4: "RFI follow-up", start: "22 Jul 14:05", end: "22 Jul 14:49", dur: "44m", ref: "INV-8836", vol: "19", ct: "139s", remarks: "2 cases pending RFI" },
  { id: "TMS-1029-20250721-001", toolkit: "Bank Rec Manual Check", pl4: "Posting check", start: "21 Jul 11:30", end: "21 Jul 12:52", dur: "82m", ref: "INV-8818", vol: "18", ct: "273s", remarks: "System slow in afternoon" },
  { id: "TMS-1025-20250718-001", toolkit: "Bank Rec Manual Check", pl4: "Manual match",  start: "18 Jul 10:42", end: "18 Jul 11:13", dur: "31m", ref: "INV-8792", vol: "27", ct: "69s",  remarks: "" },
  { id: "TMS-1020-20250717-001", toolkit: "Bank Rec Manual Check", pl4: "Manual match",  start: "17 Jul 08:55", end: "17 Jul 09:46", dur: "51m", ref: "INV-8779", vol: "22", ct: "139s", remarks: "" },
  { id: "TMS-1015-20250716-001", toolkit: "Bank Rec Manual Check", pl4: "RFI follow-up", start: "16 Jul 13:20", end: "16 Jul 13:57", dur: "37m", ref: "INV-8710", vol: "15", ct: "148s", remarks: "INV-8710 escalated" },
  { id: "TMS-1010-20250715-001", toolkit: "Bank Rec Manual Check", pl4: "Posting check", start: "15 Jul 10:00", end: "15 Jul 11:05", dur: "65m", ref: "INV-8698", vol: "20", ct: "195s", remarks: "" },
];

type TMSSessionRow = (typeof RECENT_SESSIONS)[number] & { agent?: string };

const SUPERVISOR_TMS_SESSIONS: TMSSessionRow[] = RECENT_SESSIONS.map((session, index) => ({
  ...session,
  agent: ["Ravi Kumar", "Mei Lin", "Arjun Patel"][index % 3],
}));

function TMSSessionsTable({ rows, showAgent = false, onDelete, readOnly = false }: {
  rows: TMSSessionRow[];
  showAgent?: boolean;
  onDelete?: (id: string) => void;
  readOnly?: boolean;
}) {
  const columnCount = (showAgent ? 11 : 10) + (readOnly ? 0 : 1);
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: showAgent ? 1180 : 1080 }}>
        <thead>
          <tr>
            <Th>Session No</Th>
            {showAgent && <Th>Agent</Th>}
            <Th>Toolkit</Th><Th>Subtask</Th><Th>Start</Th><Th>End</Th>
            <Th>Duration</Th><Th>Cycle Time</Th><Th>Reference</Th><Th>Volume</Th><Th>Remarks</Th>
            {!readOnly && <Th>Action</Th>}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={columnCount} style={{ padding: 16, textAlign: "center", color: muted, fontSize: 13 }}>No sessions found.</td></tr>
          ) : rows.map((row) => (
            <tr key={row.id}>
              <Td style={{ fontSize: 12 }}>{row.id}</Td>
              {showAgent && <Td>{row.agent}</Td>}
              <Td>{row.toolkit}</Td><Td>{row.pl4}</Td><Td>{row.start}</Td><Td>{row.end}</Td>
              <Td>{row.dur}</Td><Td>{row.ct}</Td><Td>{row.ref}</Td><Td>{row.vol}</Td>
              <Td style={{ color: row.remarks ? ink : muted }}>{row.remarks || "—"}</Td>
              {!readOnly && <Td><Btn onClick={() => onDelete?.(row.id)}>Delete</Btn></Td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const agentMeta: Record<AgentScreen, { title: string; subtitle: string }> = {
  session: { title: "TMS Session", subtitle: "My Assigned Campaign" },
  list: { title: "TMS List", subtitle: "My recent timing sessions" },
};

function AgentView({
  navKey,
  initialScreen,
  onMeta,
}: {
  navKey: string;
  initialScreen?: string;
  onMeta: (meta: { title: string; subtitle: string }) => void;
}) {
  const [screen, setScreen] = useState<AgentScreen>(() => {
    const s = initialScreen ?? navKey;
    return s === "list" ? "list" : "session";
  });

  const prevNavKey = useRef<string | null>(null);
  useEffect(() => {
    if (prevNavKey.current === null) {
      prevNavKey.current = navKey;
      return;
    }
    if (prevNavKey.current !== navKey) {
      prevNavKey.current = navKey;
      setScreen(navKey === "list" ? "list" : "session");
    }
  }, [navKey]);

  useEffect(() => {
    onMeta(agentMeta[screen]);
  }, [screen, onMeta]);

  return (
    <>
      {screen === "session" && <AgentTMSSession />}
      {screen === "list" && <AgentTMSList />}
    </>
  );
}

function AgentTMSSession() {
  const toolkitOptions = Object.keys(toolkitMeta);
  const [selectedToolkit, setSelectedToolkit] = useState(toolkitOptions[0]);
  const meta = toolkitMeta[selectedToolkit];

  // Timer state
  type TimerState = "idle" | "running" | "paused";
  const [timerState, setTimerState] = useState<TimerState>("idle");
  const [elapsed, setElapsed] = useState(0); // seconds
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (timerState === "running") {
      intervalRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [timerState]);

  const fmt = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  const handleStart = () => {
    if (timerState === "running") return;
    // From paused: resume same session; from idle: start a new session
    setTimerState("running");
    if (timerState === "idle") {
      toast.success("New session started.");
    } else {
      toast.success("Session resumed.");
    }
  };

  const handlePause = () => {
    if (timerState !== "running") return;
    const now = new Date();
    const pauseTime = `${now.getFullYear()} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][now.getMonth()]} ${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const sessionId = `${(meta?.subtasks?.[0] ?? "Session").replace(/\s+/g, "-")}-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}-${String(pausedRows.length + 1).padStart(3, "0")}`;
    setPausedRows((prev) => [
      { id: sessionId, pauseTime, ref: "—" },
      ...prev,
    ]);
    // Park current session, clear timer so Agent can start a new one immediately
    setTimerState("idle");
    setElapsed(0);
    toast.success("Session paused and parked. You can start a new session now.");
  };

  const handleEnd = () => {
    if (timerState === "idle") return;
    setTimerState("idle");
    setElapsed(0);
    toast.success("Session ended and saved to TMS list (prototype).");
  };

  const resumePaused = (row: { id: string; pauseTime: string; ref: string }) => {
    if (timerState === "running") {
      toast.warning("Pause or end the current session before resuming another.");
      return;
    }
    setPausedRows((prev) => prev.filter((r) => r.id !== row.id));
    setPausedDialogOpen(false);
    setElapsed(180);
    setTimerState("running");
    toast.success(`Resumed ${row.id}`);
  };

  // Paused sessions dialog
  const [pausedDialogOpen, setPausedDialogOpen] = useState(false);
  const [pausedRows, setPausedRows] = useState(PAUSED_SESSIONS);
  const [pauseFilter, setPauseFilter] = useState("");
  const [pausePage, setPausePage] = useState(1);
  const pausePageSize = 5;

  const filteredPaused = pausedRows.filter(
    (r) => r.id.toLowerCase().includes(pauseFilter.toLowerCase()) || r.ref.toLowerCase().includes(pauseFilter.toLowerCase())
  );
  const pauseTotalPages = Math.max(1, Math.ceil(filteredPaused.length / pausePageSize));
  const pausedVisible = filteredPaused.slice((pausePage - 1) * pausePageSize, pausePage * pausePageSize);
  const deletepaused = (id: string) => setPausedRows((prev) => prev.filter((r) => r.id !== id));

  const stateColor: Record<TimerState, string> = { idle: muted, running: good, paused: warn };
  const stateLabel: Record<TimerState, string> = { idle: "Ready", running: "Running", paused: "Paused" };

  return (
    <>
      {/* Row 1: Toolkit | Today's Summary */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>

        {/* Toolkit Panel — vertical table style */}
        <Panel>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Current Toolkit</h3>
            <select
              value={selectedToolkit}
              onChange={(e) => setSelectedToolkit(e.target.value)}
              style={{ border: `1px solid ${line}`, borderRadius: 6, padding: "6px 10px", fontFamily: "inherit", fontSize: 13, color: ink, background: "#fff", minWidth: 190 }}
            >
              {toolkitOptions.map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
          {meta ? (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <tbody>
                {([
                  ["Toolkit",          selectedToolkit],
                  ["GBS Center",       meta.gbsCenter],
                  ["Domain",           meta.domain],
                  ["Process Level 1",  meta.pl1],
                  ["Process Level 2",  meta.pl2],
                  ["Process Level 3",  meta.pl3],
                  ["Customer Country", "Australia"],
                ] as [string, string][]).map(([label, val]) => (
                  <tr key={label}>
                    <Td style={{ color: muted, width: "44%" }}>{label}</Td>
                    <Td style={{ color: ink, fontWeight: label === "Toolkit" ? 600 : 400 }}>{val}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ color: muted, fontSize: 13, fontStyle: "italic" }}>No toolkit selected.</div>
          )}
        </Panel>

        {/* Today's Summary Panel */}
        <Panel>
          <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>{"Today's Summary"}</h3>
          <Grid cols="3">
            <Metric label="Sessions today"  value="4"     hint="Completed timing entries" />
            <Metric label="Total volume"    value="89"    hint="Across all sessions" />
            <Metric label="Paused Sessions" value={String(pausedRows.length)} hint="Currently paused by you, as of now" />
          </Grid>
        </Panel>
      </div>

      {/* Row 2: Session (primary) | Timer (compact controls) */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.45fr) minmax(260px, 0.9fr)", gap: 14, alignItems: "start" }}>

        {/* Session Panel */}
        <Panel>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Session</h3>
            <button
              onClick={() => setPausedDialogOpen(true)}
              style={{ display: "inline-flex", alignItems: "center", gap: 6, border: `1px solid ${line}`, borderRadius: 7, padding: "6px 11px", background: "#fff", color: ink, cursor: "pointer", fontFamily: "inherit", fontSize: 13 }}
            >
              <Pause size={13} />
              Paused Sessions
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <F label="Subtask">
              <select style={{ width: "100%", height: 36, boxSizing: "border-box", border: `1px solid ${line}`, borderRadius: 6, padding: "0 9px", fontFamily: "inherit", fontSize: 13, color: ink, background: "#fff" }}>
                {(meta?.subtasks ?? []).map((s) => <option key={s}>{s}</option>)}
                {(!meta?.subtasks?.length) && <option value="">—</option>}
              </select>
            </F>
            <F label="Volume">
              <input type="number" defaultValue={25} style={{ width: "100%", height: 36, boxSizing: "border-box", border: `1px solid ${line}`, borderRadius: 6, padding: "0 9px", fontFamily: "inherit", fontSize: 13, color: ink, background: "#fff" }} />
            </F>
            <F label="Reference"><Input placeholder="Invoice / case ID" /></F>
            <F label="Remarks"><Textarea placeholder="Optional note for this timing session" /></F>
          </div>
        </Panel>

        {/* Timer Panel — compact read + controls */}
        <Panel>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Timer</h3>
            <Status v={timerState === "running" ? "good" : timerState === "paused" ? "warn" : "neutral"}>{stateLabel[timerState]}</Status>
          </div>
          <div style={{ background: bg, borderRadius: 10, padding: "18px 16px", textAlign: "center", border: `1px solid ${line}` }}>
            <div style={{ fontSize: 11, color: muted, fontWeight: 500, marginBottom: 6, letterSpacing: 1, textTransform: "uppercase" }}>Elapsed</div>
            <div style={{ fontFamily: "'Courier New', monospace", fontSize: 36, fontWeight: 800, letterSpacing: 3, color: timerState === "idle" ? muted : stateColor[timerState], transition: "color 0.3s" }}>{fmt(elapsed)}</div>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
            <Btn
              variant="primary"
              onClick={handleStart}
              style={{ flex: 1, minWidth: 72, opacity: timerState === "running" ? 0.5 : 1, cursor: timerState === "running" ? "not-allowed" : "pointer" }}
            >
              {timerState === "paused" ? "Resume" : "Start"}
            </Btn>
            <Btn
              variant="warn"
              onClick={handlePause}
              style={{ flex: 1, minWidth: 72, opacity: timerState !== "running" ? 0.5 : 1, cursor: timerState !== "running" ? "not-allowed" : "pointer" }}
            >
              Pause
            </Btn>
            <Btn
              onClick={handleEnd}
              style={{ flex: 1, minWidth: 72, opacity: timerState === "idle" ? 0.5 : 1, cursor: timerState === "idle" ? "not-allowed" : "pointer" }}
            >
              End
            </Btn>
          </div>
        </Panel>
      </div>

      {/* Paused Sessions Dialog */}
      <Dialog.Root open={pausedDialogOpen} onOpenChange={setPausedDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 200 }} />
          <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 680, maxWidth: "94vw", zIndex: 201, overflow: "hidden", display: "flex", flexDirection: "column", maxHeight: "80vh" }}>
            <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
              <div>
                <Dialog.Title style={{ margin: "0 0 3px", fontSize: 15, fontWeight: 700, color: ink }}>Paused Sessions</Dialog.Title>
                <div style={{ fontSize: 12, color: muted }}>{pausedRows.length} session{pausedRows.length !== 1 ? "s" : ""} currently paused</div>
              </div>
              <Dialog.Description style={{ display: "none" }}>List of paused timing sessions.</Dialog.Description>
              <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
            </div>
            <div style={{ padding: "16px 24px 24px", overflow: "auto", flex: 1 }}>
              <input
                value={pauseFilter}
                onChange={(e) => { setPauseFilter(e.target.value); setPausePage(1); }}
                placeholder="Session No / Reference"
                style={{ width: "100%", minHeight: 36, border: `1px solid ${line}`, borderRadius: 6, padding: "7px 9px", fontFamily: "inherit", fontSize: 13, color: ink, background: "#fff", marginBottom: 12, boxSizing: "border-box" }}
              />
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr><Th>Session No</Th><Th>Pause Time</Th><Th>Reference</Th><Th>Action</Th></tr>
                </thead>
                <tbody>
                  {pausedVisible.length === 0 ? (
                    <tr><td colSpan={4} style={{ padding: 16, textAlign: "center", color: muted, fontSize: 13 }}>No paused sessions found.</td></tr>
                  ) : pausedVisible.map((r) => (
                    <tr key={r.id}>
                      <Td style={{ fontSize: 12 }}>{r.id}</Td>
                      <Td>{r.pauseTime}</Td>
                      <Td>{r.ref}</Td>
                      <Td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <Btn onClick={() => resumePaused(r)}>Resume</Btn>
                          <Btn onClick={() => deletepaused(r.id)}>Delete</Btn>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {pauseTotalPages > 1 && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 6, marginTop: 12 }}>
                  <button onClick={() => setPausePage((p) => Math.max(1, p - 1))} disabled={pausePage === 1} style={{ border: `1px solid ${line}`, borderRadius: 5, padding: "4px 10px", background: "#fff", cursor: pausePage === 1 ? "not-allowed" : "pointer", color: pausePage === 1 ? muted : ink, fontFamily: "inherit", fontSize: 13 }}>‹</button>
                  {Array.from({ length: pauseTotalPages }, (_, i) => i + 1).map((p) => (
                    <button key={p} onClick={() => setPausePage(p)} style={{ border: `1px solid ${p === pausePage ? teal : line}`, borderRadius: 5, padding: "4px 10px", background: p === pausePage ? teal : "#fff", color: p === pausePage ? "#fff" : ink, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: p === pausePage ? 700 : 400 }}>{p}</button>
                  ))}
                  <button onClick={() => setPausePage((p) => Math.min(pauseTotalPages, p + 1))} disabled={pausePage === pauseTotalPages} style={{ border: `1px solid ${line}`, borderRadius: 5, padding: "4px 10px", background: "#fff", cursor: pausePage === pauseTotalPages ? "not-allowed" : "pointer", color: pausePage === pauseTotalPages ? muted : ink, fontFamily: "inherit", fontSize: 13 }}>›</button>
                  <span style={{ fontSize: 12, color: muted, marginLeft: 4 }}>{pausePage} / {pauseTotalPages}</span>
                </div>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function AgentTMSList() {
  const [keywordFilter, setKeywordFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [draftDateFrom, setDraftDateFrom] = useState("");
  const [draftDateTo, setDraftDateTo] = useState("");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [listPage, setListPage] = useState(1);
  const [listPageSize, setListPageSize] = useState(10);
  const [rows, setRows] = useState(RECENT_SESSIONS);
  const controlStyle: React.CSSProperties = { height: 36, boxSizing: "border-box", border: `1px solid ${line}`, borderRadius: 7, padding: "0 10px", fontFamily: "inherit", fontSize: 13, color: ink, background: "#fff" };

  const filtered = rows.filter((row) => {
    const sessionDate = tmsSessionDateValue(row);
    const q = keywordFilter.trim().toLowerCase();
    const matchKeyword = !q || row.id.toLowerCase().includes(q) || row.ref.toLowerCase().includes(q);
    return matchKeyword &&
      (!dateFrom || sessionDate >= dateFrom) &&
      (!dateTo || sessionDate <= dateTo);
  });
  const listTotalPages = Math.max(1, Math.ceil(filtered.length / listPageSize));
  const listVisible = filtered.slice((listPage - 1) * listPageSize, listPage * listPageSize);
  const deleteRow = (id: string) => { setRows((prev) => prev.filter((r) => r.id !== id)); };
  const advancedFilterCount = Number(Boolean(dateFrom || dateTo));
  const hasActiveFilters = Boolean(keywordFilter || dateFrom || dateTo);
  const toggleMoreFilters = () => {
    if (!moreFiltersOpen) {
      setDraftDateFrom(dateFrom);
      setDraftDateTo(dateTo);
    }
    setMoreFiltersOpen((current) => !current);
  };
  const clearAdvancedDraft = () => {
    setDraftDateFrom("");
    setDraftDateTo("");
  };
  const applyAdvancedFilters = () => {
    setDateFrom(draftDateFrom);
    setDateTo(draftDateTo);
    setListPage(1);
    setMoreFiltersOpen(false);
  };
  const clearAllFilters = () => {
    setKeywordFilter("");
    setDateFrom("");
    setDateTo("");
    setDraftDateFrom("");
    setDraftDateTo("");
    setListPage(1);
  };

  return (
    <Panel>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>My TMS Sessions</h3>
          <span style={{ color: muted, fontSize: 12 }}>{filtered.length} records</span>
        </div>
        {hasActiveFilters && <button onClick={clearAllFilters} style={{ border: "none", background: "transparent", color: teal, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Clear All</button>}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <input
          value={keywordFilter}
          onChange={(e) => { setKeywordFilter(e.target.value); setListPage(1); }}
          placeholder="Session No / Reference"
          style={{ ...controlStyle, width: 280 }}
        />
        <Btn onClick={toggleMoreFilters} style={{ height: 36, minHeight: 36 }}><Filter size={14} />More Filters{advancedFilterCount ? ` (${advancedFilterCount})` : ""}</Btn>
      </div>
      {moreFiltersOpen && (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, marginBottom: 12, border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
          <F label="Session Date From">
            <input type="date" value={draftDateFrom} onChange={(e) => setDraftDateFrom(e.target.value)} style={{ ...controlStyle, width: 180 }} />
          </F>
          <F label="Session Date To">
            <input type="date" value={draftDateTo} onChange={(e) => setDraftDateTo(e.target.value)} style={{ ...controlStyle, width: 180 }} />
          </F>
          <Btn onClick={clearAdvancedDraft} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
          <Btn variant="primary" onClick={applyAdvancedFilters} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
        </div>
      )}
      {advancedFilterCount > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          {dateFrom && <button onClick={() => { setDateFrom(""); setDraftDateFrom(""); setListPage(1); }} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Date after: {dateFrom} ×</button>}
          {dateTo && <button onClick={() => { setDateTo(""); setDraftDateTo(""); setListPage(1); }} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Date before: {dateTo} ×</button>}
        </div>
      )}
      <TMSSessionsTable rows={listVisible} onDelete={deleteRow} />
      <VolumePager
        total={filtered.length}
        label="TMS sessions"
        page={Math.min(listPage, listTotalPages)}
        pageSize={listPageSize}
        onPageChange={setListPage}
        onPageSizeChange={(size) => { setListPageSize(size); setListPage(1); }}
      />
    </Panel>
  );
}

// ─── APPROVER VIEW ────────────────────────────────────────────────────────────

type ApproverScreen = "queue" | "review" | "repository" | "supportrepo" | "approvals" | "dashboard" | "benchmark";

const approverMeta: Record<ApproverScreen, { title: string; subtitle: string }> = {
  queue:       { title: "Approval Queue",                subtitle: "Submitted scenarios awaiting your review." },
  review:      { title: "Submission Review",             subtitle: "Review the official scenario package and record your decision." },
  repository:  { title: "RST Repository",                subtitle: "All submitted RST records by Shared KPI line." },
  supportrepo: { title: "Production Support Repository", subtitle: "Support FTE rows broken down by category, toolkit, and GBS site." },
  approvals:   { title: "Validation Workflow",           subtitle: "Track where RST records are in the approval chain." },
  dashboard:   { title: "Global Dashboard",              subtitle: "Cross-site RST completion, capacity creation, and validation status." },
  benchmark:   { title: "Benchmarking",                  subtitle: "Compare productivity and cycle time across the same PL3." },
};

function ApproverView({
  navKey,
  initialScreen,
  onMeta,
}: {
  navKey: string;
  initialScreen?: string;
  onMeta: (meta: { title: string; subtitle: string }) => void;
}) {
  const [screen, setScreen] = useState<ApproverScreen>(() => {
    const s = initialScreen ?? navKey;
    return s === "queue" || s === "review" || s === "repository" || s === "supportrepo" || s === "approvals" || s === "dashboard" || s === "benchmark"
      ? s
      : "queue";
  });
  const [reviewExerciseNo, setReviewExerciseNo] = useState("RST-Q3-CHN-011");

  const prevNavKey = useRef<string | null>(null);
  useEffect(() => {
    if (prevNavKey.current === null) {
      prevNavKey.current = navKey;
      return;
    }
    if (prevNavKey.current !== navKey) {
      prevNavKey.current = navKey;
      if (navKey === "queue" || navKey === "repository" || navKey === "supportrepo" || navKey === "approvals" || navKey === "dashboard" || navKey === "benchmark") {
        setScreen(navKey);
      }
    }
  }, [navKey]);

  useEffect(() => {
    onMeta(approverMeta[screen]);
  }, [screen, onMeta]);

  return (
    <>
      {screen === "queue" && (
        <ApproverQueue
          onReview={(exerciseNo) => {
            setReviewExerciseNo(exerciseNo);
            setScreen("review");
          }}
        />
      )}
      {screen === "review" && (
        <SubmittedExerciseDetails
          mode="approver"
          exerciseNo={reviewExerciseNo}
          onBack={() => setScreen("queue")}
        />
      )}
      {screen === "repository" && <HORepository />}
      {screen === "supportrepo" && <HOSupportRepo />}
      {screen === "approvals" && <HOApprovals />}
      {screen === "dashboard" && <HODashboard />}
      {screen === "benchmark" && <HOBenchmark />}
    </>
  );
}

function ApproverQueue({ onReview }: { onReview: (exerciseNo: string) => void }) {
  const records = [
    { exercise: "RST-Q3-CHN-001", toolkit: "Bank Rec Manual Check", gbsCenter: "GBS China", domain: "Finance", pl3: "BANK RECONCILIATION", supervisor: "Chen Wei", submittedDate: "2026-07-22", deliveryHC: "10.0", rsHC: "8.6", support: "1.3", capacityCreation: "+0.1", previousStep: "Submitted", previousActor: "Chen Wei", previousStepAt: "2026-07-22", agingDays: 2, riskLevel: "Medium" },
    { exercise: "RST-Q3-CHN-004", toolkit: "Booking Amendment Desk", gbsCenter: "GBS Philippines", domain: "Customer Care", pl3: "BOOKING AMENDMENTS", supervisor: "Mei Lin", submittedDate: "2026-07-17", deliveryHC: "20.0", rsHC: "10.0", support: "1.5", capacityCreation: "-8.5", previousStep: "Submitted", previousActor: "Mei Lin", previousStepAt: "2026-07-17", agingDays: 7, riskLevel: "High" },
    { exercise: "RST-Q3-CHN-007", toolkit: "AP Classification Desk", gbsCenter: "GBS China", domain: "Finance", pl3: "AP CLASSIFICATION", supervisor: "Zhang Wei", submittedDate: "2026-07-23", deliveryHC: "12.0", rsHC: "10.0", support: "1.5", capacityCreation: "+0.5", previousStep: "Submitted", previousActor: "Zhang Wei", previousStepAt: "2026-07-23", agingDays: 1, riskLevel: "Medium" },
    { exercise: "RST-Q3-CHN-011", toolkit: "Bank Rec Auto Exception", gbsCenter: "GBS China", domain: "Finance", pl3: "BANK RECONCILIATION", supervisor: "Liu Yan", submittedDate: "2026-07-19", deliveryHC: "10.1", rsHC: "8.5", support: "1.3", capacityCreation: "+0.3", previousStep: "Manager Review", previousActor: "Grace Li", previousStepAt: "2026-07-21", agingDays: 5, riskLevel: "High" },
    { exercise: "RST-Q3-CHN-014", toolkit: "Bank Rec Manual Check", gbsCenter: "GBS China", domain: "Finance", pl3: "BANK RECONCILIATION", supervisor: "Wang Hui", submittedDate: "2026-07-18", deliveryHC: "10.0", rsHC: "8.6", support: "1.3", capacityCreation: "+0.2", previousStep: "Center Delivery Head Review", previousActor: "Ramesh Kumar", previousStepAt: "2026-07-22", agingDays: 4, riskLevel: "Low" },
    { exercise: "RST-Q3-CHN-018", toolkit: "Booking Amendment Desk", gbsCenter: "GBS Philippines", domain: "Customer Care", pl3: "BOOKING AMENDMENTS", supervisor: "Sun Li", submittedDate: "2026-07-21", deliveryHC: "18.5", rsHC: "16.5", support: "1.2", capacityCreation: "-1.2", previousStep: "Submitted", previousActor: "Sun Li", previousStepAt: "2026-07-21", agingDays: 3, riskLevel: "High" },
  ];
  const archivedRows = [
    { code: "RST-Q2-CHN-003", toolkit: "Bank Rec Manual Check", createdDate: "2026-04-08", submittedDate: "2026-05-12", archivedDate: "2026-05-19", deliveryHC: "10.1", rsHC: "8.5", support: "1.3", capacityCreation: "+0.3", finalStatus: "Approved", reviewDuration: "7 days" },
    { code: "RST-Q2-CHN-009", toolkit: "Bank Rec Manual Check", createdDate: "2026-04-22", submittedDate: "2026-05-28", archivedDate: "2026-06-04", deliveryHC: "10.0", rsHC: "10.0", support: "1.3", capacityCreation: "-1.3", finalStatus: "Rejected", reviewDuration: "7 days" },
    { code: "RST-Q1-CHN-015", toolkit: "AP Classification Desk", createdDate: "2026-01-16", submittedDate: "2026-02-10", archivedDate: "2026-02-14", deliveryHC: "14.83", rsHC: "13.00", support: "6.20", capacityCreation: "-4.37", finalStatus: "Approved", reviewDuration: "4 days" },
  ];
  const [activeTab, setActiveTab] = useState<"Awaiting Review" | "Archived">("Awaiting Review");
  const [exerciseFilter, setExerciseFilter] = useState("");
  const [toolkitFilter, setToolkitFilter] = useState("All toolkits");
  const [submittedFrom, setSubmittedFrom] = useState("");
  const [submittedTo, setSubmittedTo] = useState("");
  const [draftSubmittedFrom, setDraftSubmittedFrom] = useState("");
  const [draftSubmittedTo, setDraftSubmittedTo] = useState("");
  const [finalStatusFilter, setFinalStatusFilter] = useState("All statuses");
  const [archivedFrom, setArchivedFrom] = useState("");
  const [archivedTo, setArchivedTo] = useState("");
  const [draftArchivedFrom, setDraftArchivedFrom] = useState("");
  const [draftArchivedTo, setDraftArchivedTo] = useState("");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [toolkitInfo, setToolkitInfo] = useState("");
  const filteredRecords = records
    .filter((record) =>
      record.exercise.toLowerCase().includes(exerciseFilter.trim().toLowerCase()) &&
      (toolkitFilter === "All toolkits" || record.toolkit === toolkitFilter) &&
      (!submittedFrom || record.submittedDate >= submittedFrom) &&
      (!submittedTo || record.submittedDate <= submittedTo)
    )
    .sort((a, b) => b.agingDays - a.agingDays);
  const filteredArchived = archivedRows.filter((row) =>
    row.code.toLowerCase().includes(exerciseFilter.trim().toLowerCase()) &&
    (toolkitFilter === "All toolkits" || row.toolkit === toolkitFilter) &&
    (finalStatusFilter === "All statuses" || row.finalStatus === finalStatusFilter) &&
    (!archivedFrom || row.archivedDate >= archivedFrom) &&
    (!archivedTo || row.archivedDate <= archivedTo)
  );
  const currentFiltered = activeTab === "Awaiting Review" ? filteredRecords : filteredArchived;
  const safePage = Math.min(page, Math.max(1, Math.ceil(currentFiltered.length / pageSize) || 1));
  const visibleRecords = filteredRecords.slice((safePage - 1) * pageSize, safePage * pageSize);
  const visibleArchived = filteredArchived.slice((safePage - 1) * pageSize, safePage * pageSize);
  const advancedFilterCount = activeTab === "Awaiting Review"
    ? Number(Boolean(submittedFrom || submittedTo))
    : Number(Boolean(archivedFrom || archivedTo));
  const hasActiveFilters = Boolean(
    exerciseFilter ||
    toolkitFilter !== "All toolkits" ||
    (activeTab === "Awaiting Review" && (submittedFrom || submittedTo)) ||
    (activeTab === "Archived" && (finalStatusFilter !== "All statuses" || archivedFrom || archivedTo))
  );
  const updateFilter = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
  };
  const clearFilters = () => {
    setExerciseFilter("");
    setToolkitFilter("All toolkits");
    setSubmittedFrom("");
    setSubmittedTo("");
    setDraftSubmittedFrom("");
    setDraftSubmittedTo("");
    setFinalStatusFilter("All statuses");
    setArchivedFrom("");
    setArchivedTo("");
    setDraftArchivedFrom("");
    setDraftArchivedTo("");
    setPage(1);
    setMoreFiltersOpen(false);
  };
  const toggleMoreFilters = () => {
    if (!moreFiltersOpen) {
      if (activeTab === "Awaiting Review") {
        setDraftSubmittedFrom(submittedFrom);
        setDraftSubmittedTo(submittedTo);
      } else {
        setDraftArchivedFrom(archivedFrom);
        setDraftArchivedTo(archivedTo);
      }
    }
    setMoreFiltersOpen((current) => !current);
  };
  const applyAdvancedFilters = () => {
    if (activeTab === "Awaiting Review") {
      setSubmittedFrom(draftSubmittedFrom);
      setSubmittedTo(draftSubmittedTo);
    } else {
      setArchivedFrom(draftArchivedFrom);
      setArchivedTo(draftArchivedTo);
    }
    setPage(1);
    setMoreFiltersOpen(false);
  };
  const clearAdvancedDraft = () => {
    if (activeTab === "Awaiting Review") {
      setDraftSubmittedFrom("");
      setDraftSubmittedTo("");
    } else {
      setDraftArchivedFrom("");
      setDraftArchivedTo("");
    }
  };
  const filterControlStyle: React.CSSProperties = {
    height: 36,
    boxSizing: "border-box",
    border: `1px solid ${line}`,
    borderRadius: 7,
    padding: "0 10px",
    fontFamily: "inherit",
    fontSize: 13,
    color: ink,
    background: "#fff",
  };

  return (
    <>
      <PageHead />
      <Grid cols="4">
        <Metric label="Awaiting Me" value={String(records.length)} hint="Current approval step" />
        <Metric label="Overdue" value={String(records.filter((record) => record.agingDays >= 5).length)} hint="Aging 5 days or more" />
        <Metric label="Due Within 2 Days" value={String(records.filter((record) => record.agingDays >= 3 && record.agingDays < 5).length)} hint="Approaching review target" />
        <Metric label="High-risk Submissions" value={String(records.filter((record) => record.riskLevel === "High").length)} hint="Requires priority review" />
      </Grid>
      <Panel style={{ marginTop: 16 }}>
        <div style={{ display: "flex", borderBottom: `1px solid ${line}`, marginBottom: 14 }}>
          {(["Awaiting Review", "Archived"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setExerciseFilter(""); setMoreFiltersOpen(false); setPage(1); }}
              style={{
                border: "none",
                borderBottom: activeTab === tab ? `2px solid ${teal}` : "2px solid transparent",
                background: "transparent",
                color: activeTab === tab ? teal : muted,
                fontFamily: "inherit",
                fontSize: 13,
                fontWeight: activeTab === tab ? 700 : 400,
                padding: "9px 14px",
                cursor: "pointer",
              }}
            >
              {tab}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ color: muted, fontSize: 12 }}>{currentFiltered.length} records</span>
          {hasActiveFilters && <button onClick={clearFilters} style={{ border: "none", background: "transparent", padding: 4, color: teal, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Clear All</button>}
        </div>

        {activeTab === "Awaiting Review" && (
          <>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
              <F label="Exercise Code">
                <input value={exerciseFilter} onChange={(event) => updateFilter(setExerciseFilter, event.target.value)} placeholder="Search exercise code" style={{ ...filterControlStyle, width: 210 }} />
              </F>
              <F label="Toolkit">
                <select value={toolkitFilter} onChange={(event) => updateFilter(setToolkitFilter, event.target.value)} style={{ ...filterControlStyle, width: 210 }}>
                  {["All toolkits", ...Object.keys(toolkitMeta)].map((option) => <option key={option}>{option}</option>)}
                </select>
              </F>
              <Btn onClick={toggleMoreFilters} style={{ height: 36, minHeight: 36 }}>
                <Filter size={14} />More Filters{advancedFilterCount ? ` (${advancedFilterCount})` : ""}
              </Btn>
            </div>
            {moreFiltersOpen && (
              <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, margin: "-2px 0 12px", border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
                <F label="Submitted Date From">
                  <input type="date" value={draftSubmittedFrom} onChange={(event) => setDraftSubmittedFrom(event.target.value)} style={{ ...filterControlStyle, width: 180 }} />
                </F>
                <F label="Submitted Date To">
                  <input type="date" value={draftSubmittedTo} onChange={(event) => setDraftSubmittedTo(event.target.value)} style={{ ...filterControlStyle, width: 180 }} />
                </F>
                <Btn onClick={clearAdvancedDraft} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
                <Btn variant="primary" onClick={applyAdvancedFilters} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
              </div>
            )}
            {advancedFilterCount > 0 && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                {submittedFrom && <button onClick={() => updateFilter(setSubmittedFrom, "")} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Submitted after: {submittedFrom} ×</button>}
                {submittedTo && <button onClick={() => updateFilter(setSubmittedTo, "")} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Submitted before: {submittedTo} ×</button>}
              </div>
            )}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1520, fontSize: 12 }}>
                <thead>
                  <tr>
                    {["Exercise code", "GBS", "Domain", "PL3", "Toolkit", "Supervisor", "Submitted Date", "Delivery HC", "Right Sizing HC", "Production Support", "Capacity Creation", "Previous Step", "Previous Actor", "Previous Step At", "Aging", "Action"].map((heading) => <Th key={heading}>{heading}</Th>)}
                  </tr>
                </thead>
                <tbody>
                  {visibleRecords.length ? visibleRecords.map((record) => (
                    <tr key={record.exercise}>
                      <Td style={{ fontWeight: 600 }}>{record.exercise}</Td>
                      <Td>{record.gbsCenter}</Td>
                      <Td>{record.domain}</Td>
                      <Td>{record.pl3}</Td>
                      <Td><button onClick={() => setToolkitInfo(record.toolkit)} style={{ border: "none", background: "transparent", padding: 0, color: teal, fontFamily: "inherit", fontSize: "inherit", fontWeight: 600, cursor: "pointer", textAlign: "left" }}>{record.toolkit}</button></Td>
                      <Td>{record.supervisor}</Td>
                      <Td>{record.submittedDate}</Td>
                      <Td>{record.deliveryHC}</Td>
                      <Td>{record.rsHC}</Td>
                      <Td>{record.support}</Td>
                      <Td><CapCreationCell value={record.capacityCreation} /></Td>
                      <Td>{record.previousStep}</Td>
                      <Td>{record.previousActor}</Td>
                      <Td>{record.previousStepAt}</Td>
                      <Td><Status v={record.agingDays >= 5 ? "bad" : record.agingDays >= 3 ? "warn" : "neutral"}>{record.agingDays} {record.agingDays === 1 ? "day" : "days"}</Status></Td>
                      <Td><Btn onClick={() => onReview(record.exercise)}>Review</Btn></Td>
                    </tr>
                  )) : <tr><td colSpan={16} style={{ padding: 18, textAlign: "center", color: muted }}>No submitted records found.</td></tr>}
                </tbody>
              </table>
            </div>
            <VolumePager total={filteredRecords.length} label="submitted records" page={safePage} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(1); }} />
          </>
        )}

        {activeTab === "Archived" && (
          <>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
              <F label="Exercise Code">
                <input value={exerciseFilter} onChange={(event) => updateFilter(setExerciseFilter, event.target.value)} placeholder="Search exercise code" style={{ ...filterControlStyle, width: 220 }} />
              </F>
              <F label="Toolkit">
                <select value={toolkitFilter} onChange={(event) => updateFilter(setToolkitFilter, event.target.value)} style={{ ...filterControlStyle, width: 240 }}>
                  {["All toolkits", ...Object.keys(toolkitMeta)].map((option) => <option key={option}>{option}</option>)}
                </select>
              </F>
              <F label="Final Status">
                <select value={finalStatusFilter} onChange={(event) => updateFilter(setFinalStatusFilter, event.target.value)} style={{ ...filterControlStyle, width: 170 }}>
                  {["All statuses", "Approved", "Rejected"].map((option) => <option key={option}>{option}</option>)}
                </select>
              </F>
              <Btn onClick={toggleMoreFilters} style={{ height: 36, minHeight: 36 }}>
                <Filter size={14} />More Filters{advancedFilterCount ? ` (${advancedFilterCount})` : ""}
              </Btn>
            </div>
            {moreFiltersOpen && (
              <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, marginBottom: 12, border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
                <F label="Archived Date From"><input type="date" value={draftArchivedFrom} onChange={(e) => setDraftArchivedFrom(e.target.value)} style={{ ...filterControlStyle, width: 180 }} /></F>
                <F label="Archived Date To"><input type="date" value={draftArchivedTo} onChange={(e) => setDraftArchivedTo(e.target.value)} style={{ ...filterControlStyle, width: 180 }} /></F>
                <Btn onClick={clearAdvancedDraft} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
                <Btn variant="primary" onClick={applyAdvancedFilters} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
              </div>
            )}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1180, fontSize: 12 }}>
                <thead>
                  <tr>
                    <Th>Exercise code</Th><Th>Toolkit</Th><Th>Delivery HC</Th><Th>Right Sizing HC</Th><Th>Production Support</Th><Th>Capacity Creation</Th>
                    <Th>Created Date</Th><Th>Submitted Date</Th><Th>Archived Date</Th><Th>Final Status</Th><Th>Review Duration</Th><Th>Action</Th>
                  </tr>
                </thead>
                <tbody>
                  {visibleArchived.length ? visibleArchived.map((row) => (
                    <tr key={row.code}>
                      <Td style={{ fontWeight: 600 }}>{row.code}</Td>
                      <Td>{row.toolkit}</Td>
                      <Td>{row.deliveryHC}</Td>
                      <Td>{row.rsHC}</Td>
                      <Td>{row.support}</Td>
                      <Td><CapCreationCell value={row.capacityCreation} /></Td>
                      <Td>{row.createdDate}</Td>
                      <Td>{row.submittedDate}</Td>
                      <Td>{row.archivedDate}</Td>
                      <Td><Status v={row.finalStatus === "Approved" ? "good" : "bad"}>{row.finalStatus}</Status></Td>
                      <Td>{row.reviewDuration}</Td>
                      <Td><div style={{ display: "flex", gap: 6 }}><Btn onClick={() => onReview(row.code)}>Open</Btn></div></Td>
                    </tr>
                  )) : (
                    <tr><td colSpan={12} style={{ padding: 18, textAlign: "center", color: muted }}>No archived exercises found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <VolumePager total={filteredArchived.length} label="exercises" page={safePage} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(1); }} />
          </>
        )}
      </Panel>
      <ToolkitInfoDialog open={Boolean(toolkitInfo)} onOpenChange={(open) => { if (!open) setToolkitInfo(""); }} toolkit={toolkitInfo} />
    </>
  );
}

// ─── HO GOVERNANCE VIEW ───────────────────────────────────────────────────────

type HOScreen = "dashboard" | "repository" | "supportrepo" | "benchmark";

const hoMeta: Record<HOScreen, { title: string; subtitle: string }> = {
  dashboard:   { title: "Global Dashboard",              subtitle: "Cross-site RST completion, capacity creation, and validation status." },
  repository:  { title: "RST Repository",                subtitle: "All submitted RST records by Shared KPI line." },
  supportrepo: { title: "Production Support Repository", subtitle: "Support FTE rows broken down by category, toolkit, and GBS site." },
  benchmark:   { title: "Benchmarking",                  subtitle: "Compare productivity and cycle time across the same PL3." },
};

function HOView({
  navKey,
  initialScreen,
  onMeta,
}: {
  navKey: string;
  initialScreen?: string;
  onMeta: (meta: { title: string; subtitle: string }) => void;
}) {
  const [screen, setScreen] = useState<HOScreen>(() => {
    const s = initialScreen ?? navKey;
    return s === "dashboard" || s === "repository" || s === "supportrepo" || s === "benchmark"
      ? s
      : "dashboard";
  });

  const prevNavKey = useRef<string | null>(null);
  useEffect(() => {
    if (prevNavKey.current === null) {
      prevNavKey.current = navKey;
      return;
    }
    if (prevNavKey.current !== navKey) {
      prevNavKey.current = navKey;
      if (navKey === "dashboard" || navKey === "repository" || navKey === "supportrepo" || navKey === "benchmark") {
        setScreen(navKey);
      }
    }
  }, [navKey]);

  useEffect(() => {
    onMeta(hoMeta[screen]);
  }, [screen, onMeta]);

  return (
    <>
      {screen === "dashboard" && <HODashboard />}
      {screen === "repository" && <HORepository />}
      {screen === "supportrepo" && <HOSupportRepo />}
      {screen === "benchmark" && <HOBenchmark />}
    </>
  );
}

function HODashboard() {
  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 14 }}>
        <Metric label="RST completion" value={<span style={{ color: good }}>62%</span>} hint="3,384 / 5,474 applicable PL3 completed this quarter" />
        <Metric label="Never done" value={<span style={{ color: bad }}>395</span>} hint="Applicable PL3 with no RST record" />
        <Metric label="Stuck in validation" value={<span style={{ color: warn }}>312</span>} hint="Completed but not validated" />
        <Metric label="Capacity Creation YTD" value={<span style={{ color: good }}>+128.4</span>} hint="HC created through validated RST" />
        <Metric label="YTD % vs Actual Delivery HC" value={<span style={{ color: good }}>4.2%</span>} hint="Capacity Creation YTD / actual delivery HC" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.45fr .8fr", gap: 14, marginTop: 14 }}>
        <Panel>
          <PanelH3>RST Completion And Aging By GBS Center</PanelH3>
          <div style={{ height: 200, border: `1px solid ${line}`, borderRadius: 8, background: "#fff", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 46, right: 28, bottom: 32, height: 140, display: "flex", alignItems: "flex-end", justifyContent: "space-around", gap: 8 }}>
              {[
                { h: 100, green: true }, { h: 70, green: false }, { h: 68, green: false },
                { h: 100, green: true }, { h: 68, green: false }, { h: 90, green: true },
                { h: 90, green: true },
              ].map((b, i) => (
                <div key={i} style={{ flex: 1, background: b.green ? "#12aa57" : "#ff4b3e", borderRadius: "4px 4px 0 0", height: b.h }} />
              ))}
            </div>
            <div style={{ position: "absolute", bottom: 8, left: 46, right: 28, display: "flex", justifyContent: "space-around" }}>
              {["China", "Costa Rica", "Estonia", "India", "Lebanon", "Philippines", "Portugal"].map((l) => (
                <span key={l} style={{ fontSize: 9, color: muted, textAlign: "center" }}>{l}</span>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", gap: 14, marginTop: 10, flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: muted }}>
              <span style={{ width: 18, height: 8, borderRadius: 2, background: "#12aa57", display: "inline-block" }} />Completion on track
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: muted }}>
              <span style={{ width: 18, height: 8, borderRadius: 2, background: "#ff4b3e", display: "inline-block" }} />Completion behind
            </span>
          </div>
          <div style={{ overflowX: "auto", marginTop: 14 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, minWidth: 700 }}>
              <thead>
                <tr>
                  {["GBS Center", "RST Applicable PL3", "Completed this quarter", "Completion %", "Completed in 3-6 months", "Never done", "Completed in 6-12 months", "Completed over 1 year ago"].map((h) => <Th key={h}>{h}</Th>)}
                </tr>
              </thead>
              <tbody>
                {[
                  ["GBS China", 546, 354, "65%", 82, 35, 51, 24],
                  ["GBS Costa Rica", 11, 5, "45%", 2, 1, 2, 1],
                  ["GBS Estonia", 71, 31, "44%", 10, 9, 14, 7],
                  ["GBS India", 4030, 2610, "65%", 710, 245, 340, 125],
                  ["GBS Lebanon", 652, 287, "44%", 112, 93, 108, 52],
                  ["GBS Philippines", 105, 62, "59%", 16, 8, 13, 6],
                  ["GBS Portugal", 59, 35, "59%", 8, 4, 8, 4],
                ].map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j}>{c}</Td>)}</tr>)}
              </tbody>
            </table>
          </div>
        </Panel>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Panel>
            <PanelH3>Domain Drill-Down For Selected GBS</PanelH3>
            <FieldGrid cols={2}>
              <F label="Selected GBS"><Select options={["GBS China", "GBS India", "GBS Philippines"]} /></F>
              <F label="Comparison view"><Select options={["Completion by domain", "Aging by domain"]} /></F>
            </FieldGrid>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, marginTop: 12 }}>
              <thead><tr><Th>Domain</Th><Th>RST Applicable PL3</Th><Th>Completed</Th><Th>%</Th><Th>Never done</Th></tr></thead>
              <tbody>
                {[
                  ["Customer Care", 168, 97, "58%", 18],
                  ["Finance", 242, 176, "73%", 9],
                  ["Procurement", 136, 81, "60%", 8],
                ].map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j}>{c}</Td>)}</tr>)}
              </tbody>
            </table>
          </Panel>
        </div>
      </div>
    </>
  );
}

function HORepository() {
  const [toolkitInfo, setToolkitInfo] = useState("");
  const [exerciseFilter, setExerciseFilter] = useState("");
  const [gbsFilter, setGbsFilter] = useState("All");
  const [domainFilter, setDomainFilter] = useState("All");
  const [pl3Filter, setPl3Filter] = useState("All");
  const [toolkitFilter, setToolkitFilter] = useState("All");
  const [submittedFrom, setSubmittedFrom] = useState("");
  const [submittedTo, setSubmittedTo] = useState("");
  const [draftSubmittedFrom, setDraftSubmittedFrom] = useState("");
  const [draftSubmittedTo, setDraftSubmittedTo] = useState("");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const rows = [
    { exerciseId: "RST-Q3-CHN-001", carrier: "CMA CGM", site: "MUMBAI-2", country: "GBS India", domain: "FINANCE", pl1: "Record to report", pl2: "Bank Reconciliation", pl3: "BANK RECONCILIATION", toolkit: "Bank Rec Manual Check", kpi: "AUSTRALIA", deliveryHC: "16.55", rsHC: "9.30", support: "1.21", capacityCreation: "+6.04", capacityPct: "+36.5%", volumeYoY: "+8.4%", submittedDate: "2026-07-22" },
    { exerciseId: "RST-Q3-CHN-001", carrier: "CMA CGM", site: "CHENNAI-1", country: "GBS India", domain: "FINANCE", pl1: "Record to report", pl2: "Bank Reconciliation", pl3: "BANK RECONCILIATION", toolkit: "Bank Rec Manual Check", kpi: "AUSTRALIA", deliveryHC: "2.27", rsHC: "1.28", support: "0.16", capacityCreation: "+0.83", capacityPct: "+36.6%", volumeYoY: "+6.1%", submittedDate: "2026-07-22" },
    { exerciseId: "RST-Q3-CHN-001", carrier: "ANL", site: "MUMBAI-2", country: "GBS India", domain: "FINANCE", pl1: "Record to report", pl2: "Bank Reconciliation", pl3: "BANK RECONCILIATION", toolkit: "Bank Rec Auto Exception", kpi: "AUSTRALIA", deliveryHC: "1.59", rsHC: "0.89", support: "0.11", capacityCreation: "+0.59", capacityPct: "+37.1%", volumeYoY: "+5.8%", submittedDate: "2026-07-22" },
    { exerciseId: "RST-Q3-IND-018", carrier: "CMA CGM", site: "CHONGQING", country: "China", domain: "FINANCE", pl1: "Procure to pay", pl2: "Accounts Payable Classification", pl3: "AP CLASSIFICATION", toolkit: "AP Classification Desk", kpi: "CHINA", deliveryHC: "14.83", rsHC: "13.00", support: "6.20", capacityCreation: "-4.37", capacityPct: "-29.5%", volumeYoY: "+12.3%", submittedDate: "2026-06-18" },
    { exerciseId: "RST-Q3-PHL-006", carrier: "CMA CGM", site: "BEIRUT", country: "Lebanon", domain: "CUSTOMER CARE", pl1: "Documentation", pl2: "Service Delivery Export", pl3: "EXPORT DOC - STANDARD SCOPE", toolkit: "Booking Amendment Desk", kpi: "TURKIYE", deliveryHC: "19.12", rsHC: "12.00", support: "7.50", capacityCreation: "-0.38", capacityPct: "-2.0%", volumeYoY: "+18.7%", submittedDate: "2026-07-10" },
  ];

  const filteredRows = rows.filter((row) =>
    row.exerciseId.toLowerCase().includes(exerciseFilter.trim().toLowerCase()) &&
    (gbsFilter === "All" || row.country === gbsFilter || row.country.includes(gbsFilter.replace("GBS ", ""))) &&
    (domainFilter === "All" || row.domain === domainFilter) &&
    (pl3Filter === "All" || row.pl3 === pl3Filter) &&
    (toolkitFilter === "All" || row.toolkit === toolkitFilter) &&
    (!submittedFrom || row.submittedDate >= submittedFrom) &&
    (!submittedTo || row.submittedDate <= submittedTo)
  );
  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredRows.length / pageSize) || 1));
  const visibleRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const advancedFilterCount = Number(Boolean(submittedFrom || submittedTo));
  const hasActiveFilters = Boolean(
    exerciseFilter ||
    gbsFilter !== "All" ||
    domainFilter !== "All" ||
    pl3Filter !== "All" ||
    toolkitFilter !== "All" ||
    submittedFrom ||
    submittedTo
  );

  const filterControlStyle: React.CSSProperties = {
    height: 36,
    boxSizing: "border-box",
    border: `1px solid ${line}`,
    borderRadius: 7,
    padding: "0 10px",
    fontFamily: "inherit",
    fontSize: 13,
    color: ink,
    background: "#fff",
  };
  const updateFilter = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
  };
  const clearFilters = () => {
    setExerciseFilter("");
    setGbsFilter("All");
    setDomainFilter("All");
    setPl3Filter("All");
    setToolkitFilter("All");
    setSubmittedFrom("");
    setSubmittedTo("");
    setDraftSubmittedFrom("");
    setDraftSubmittedTo("");
    setPage(1);
  };
  const toggleMoreFilters = () => {
    if (!moreFiltersOpen) {
      setDraftSubmittedFrom(submittedFrom);
      setDraftSubmittedTo(submittedTo);
    }
    setMoreFiltersOpen((current) => !current);
  };
  const applyAdvancedFilters = () => {
    setSubmittedFrom(draftSubmittedFrom);
    setSubmittedTo(draftSubmittedTo);
    setPage(1);
    setMoreFiltersOpen(false);
  };
  const clearAdvancedDraft = () => {
    setDraftSubmittedFrom("");
    setDraftSubmittedTo("");
  };

  return (
    <>
      <PageHead right={<Btn variant="primary">Export Repository</Btn>} />
      <Panel>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Repository Table</h3>
            <span style={{ color: muted, fontSize: 12 }}>{filteredRows.length} records</span>
          </div>
          {hasActiveFilters && (
            <button onClick={clearFilters} style={{ border: "none", background: "transparent", padding: 4, color: teal, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              Clear All
            </button>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
          <F label="Exercise No">
            <input
              value={exerciseFilter}
              onChange={(e) => updateFilter(setExerciseFilter, e.target.value)}
              placeholder="Search exercise no"
              style={{ ...filterControlStyle, width: 200 }}
            />
          </F>
          <F label="GBS Center">
            <select value={gbsFilter} onChange={(e) => updateFilter(setGbsFilter, e.target.value)} style={{ ...filterControlStyle, width: 180 }}>
              {["All", "GBS India", "GBS China", "GBS Philippines", "GBS Costa Rica", "GBS Lebanon", "GBS Estonia", "GBS Portugal"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="Domain">
            <select value={domainFilter} onChange={(e) => updateFilter(setDomainFilter, e.target.value)} style={{ ...filterControlStyle, width: 160 }}>
              {["All", "CUSTOMER CARE", "FINANCE"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="PL3">
            <select value={pl3Filter} onChange={(e) => updateFilter(setPl3Filter, e.target.value)} style={{ ...filterControlStyle, width: 210 }}>
              {["All", "BLANK FORMS", "BOOKING AMENDMENTS", "AP CLASSIFICATION", "BANK RECONCILIATION", "EXPORT DOC - STANDARD SCOPE"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="Toolkit">
            <select value={toolkitFilter} onChange={(e) => updateFilter(setToolkitFilter, e.target.value)} style={{ ...filterControlStyle, width: 210 }}>
              {["All", ...Object.keys(toolkitMeta)].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <Btn onClick={toggleMoreFilters} style={{ height: 36, minHeight: 36 }}>
            <Filter size={14} />More Filters{advancedFilterCount ? ` (${advancedFilterCount})` : ""}
          </Btn>
        </div>

        {moreFiltersOpen && (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, margin: "-2px 0 12px", border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
            <F label="Submitted Date From">
              <input type="date" value={draftSubmittedFrom} onChange={(e) => setDraftSubmittedFrom(e.target.value)} style={{ ...filterControlStyle, width: 180 }} />
            </F>
            <F label="Submitted Date To">
              <input type="date" value={draftSubmittedTo} onChange={(e) => setDraftSubmittedTo(e.target.value)} style={{ ...filterControlStyle, width: 180 }} />
            </F>
            <Btn onClick={clearAdvancedDraft} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
            <Btn variant="primary" onClick={applyAdvancedFilters} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
          </div>
        )}

        {advancedFilterCount > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            {submittedFrom && <button onClick={() => updateFilter(setSubmittedFrom, "")} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Submitted after: {submittedFrom} ×</button>}
            {submittedTo && <button onClick={() => updateFilter(setSubmittedTo, "")} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Submitted before: {submittedTo} ×</button>}
          </div>
        )}

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1480, fontSize: 12 }}>
            <thead>
              <tr>{["Exercise No", "Carrier", "GBS Site", "GBS Country", "Domain", "PL1", "PL2", "PL3", "Toolkit", "Shared KPI Line", "Delivery HC", "Right Sizing HC", "Production Support", "Capacity Creation", "Capacity Creation %", "Volume Increase % YoY"].map((h) => <Th key={h}>{h}</Th>)}</tr>
            </thead>
            <tbody>
              {visibleRows.length ? visibleRows.map((row, i) => (
                <tr key={`${row.exerciseId}-${row.site}-${row.toolkit}-${i}`}>
                  <Td style={{ fontWeight: 600 }}>{row.exerciseId}</Td>
                  <Td>{row.carrier}</Td>
                  <Td>{row.site}</Td>
                  <Td>{row.country}</Td>
                  <Td>{row.domain}</Td>
                  <Td>{row.pl1}</Td>
                  <Td>{row.pl2}</Td>
                  <Td>{row.pl3}</Td>
                  <Td>
                    <button
                      onClick={() => setToolkitInfo(row.toolkit)}
                      style={{ border: "none", background: "transparent", padding: 0, color: teal, fontFamily: "inherit", fontSize: "inherit", fontWeight: 600, cursor: "pointer", textAlign: "left" }}
                    >
                      {row.toolkit}
                    </button>
                  </Td>
                  <Td>{row.kpi}</Td>
                  <Td>{row.deliveryHC}</Td>
                  <Td>{row.rsHC}</Td>
                  <Td>{row.support}</Td>
                  <Td><CapCreationCell value={row.capacityCreation} /></Td>
                  <Td>{row.capacityPct}</Td>
                  <Td>{row.volumeYoY}</Td>
                </tr>
              )) : (
                <tr><td colSpan={16} style={{ padding: 18, textAlign: "center", color: muted }}>No repository records found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <VolumePager
          total={filteredRows.length}
          label="repository records"
          page={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        />
      </Panel>
      <ToolkitInfoDialog open={Boolean(toolkitInfo)} onOpenChange={(open) => { if (!open) setToolkitInfo(""); }} toolkit={toolkitInfo} />
    </>
  );
}

function HOSupportRepo() {
  const [gbsFilter, setGbsFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [toolkitFilter, setToolkitFilter] = useState("All");
  const [submittedFrom, setSubmittedFrom] = useState("");
  const [submittedTo, setSubmittedTo] = useState("");
  const [draftSubmittedFrom, setDraftSubmittedFrom] = useState("");
  const [draftSubmittedTo, setDraftSubmittedTo] = useState("");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const supportRows = [
    ["RST-Q3-CHN-001", "GBS China", "Finance", "BANK RECONCILIATION", "Bank Rec Manual Check", "Quality Control", "Case audit", "Weekly", "80", "Cases", "0.51", "Rotational QA sampling"],
    ["RST-Q3-CHN-001", "GBS China", "Finance", "BANK RECONCILIATION", "Bank Rec Manual Check", "Reporting", "SKPI pack", "Monthly", "4", "Packs", "0.09", "Leadership review prep"],
    ["RST-Q3-CHN-004", "GBS China", "Customer Care", "BOOKING AMENDMENTS", "Booking Amendment Desk", "Communication", "Client query support", "Daily", "12", "Queries", "0.46", "Business follow-up outside production"],
  ];
  const totalPages = Math.max(1, Math.ceil(supportRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleSupportRows = supportRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const filterControlStyle: React.CSSProperties = {
    height: 36,
    boxSizing: "border-box",
    border: `1px solid ${line}`,
    borderRadius: 7,
    padding: "0 10px",
    fontFamily: "inherit",
    fontSize: 13,
    color: ink,
    background: "#fff",
  };
  const advancedFilterCount = Number(Boolean(submittedFrom || submittedTo));
  const hasActiveFilters = Boolean(
    gbsFilter !== "All" ||
    categoryFilter !== "All" ||
    toolkitFilter !== "All" ||
    submittedFrom ||
    submittedTo
  );
  const clearFilters = () => {
    setGbsFilter("All");
    setCategoryFilter("All");
    setToolkitFilter("All");
    setSubmittedFrom("");
    setSubmittedTo("");
    setDraftSubmittedFrom("");
    setDraftSubmittedTo("");
  };
  const toggleMoreFilters = () => {
    if (!moreFiltersOpen) {
      setDraftSubmittedFrom(submittedFrom);
      setDraftSubmittedTo(submittedTo);
    }
    setMoreFiltersOpen((current) => !current);
  };
  const applyAdvancedFilters = () => {
    setSubmittedFrom(draftSubmittedFrom);
    setSubmittedTo(draftSubmittedTo);
    setMoreFiltersOpen(false);
  };
  const clearAdvancedDraft = () => {
    setDraftSubmittedFrom("");
    setDraftSubmittedTo("");
  };

  return (
    <>
      <PageHead right={<Btn variant="primary">Export Support Repository</Btn>} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap" }}>
          <F label="GBS Center">
            <select value={gbsFilter} onChange={(e) => setGbsFilter(e.target.value)} style={{ ...filterControlStyle, width: 180 }}>
              {["All", "GBS China", "GBS India", "GBS Philippines"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="Standard Category">
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ ...filterControlStyle, width: 200 }}>
              {["All", "Communication", "Operational Support", "Quality Control", "Reporting", "Small Process", "Training", "Tool Support", "Project Support", "Performance Monitoring"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="Toolkit">
            <select value={toolkitFilter} onChange={(e) => setToolkitFilter(e.target.value)} style={{ ...filterControlStyle, width: 210 }}>
              {["All", ...Object.keys(toolkitMeta)].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <Btn onClick={toggleMoreFilters} style={{ height: 36, minHeight: 36 }}>
            <Filter size={14} />More Filters{advancedFilterCount ? ` (${advancedFilterCount})` : ""}
          </Btn>
        </div>
        {hasActiveFilters && (
          <button onClick={clearFilters} style={{ border: "none", background: "transparent", padding: 4, color: teal, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer", flexShrink: 0 }}>
            Clear All
          </button>
        )}
      </div>

      {moreFiltersOpen && (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, marginBottom: 12, border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
          <F label="Submitted Date From">
            <input type="date" value={draftSubmittedFrom} onChange={(e) => setDraftSubmittedFrom(e.target.value)} style={{ ...filterControlStyle, width: 180 }} />
          </F>
          <F label="Submitted Date To">
            <input type="date" value={draftSubmittedTo} onChange={(e) => setDraftSubmittedTo(e.target.value)} style={{ ...filterControlStyle, width: 180 }} />
          </F>
          <Btn onClick={clearAdvancedDraft} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
          <Btn variant="primary" onClick={applyAdvancedFilters} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
        </div>
      )}

      {advancedFilterCount > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          {submittedFrom && <button onClick={() => setSubmittedFrom("")} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Submitted after: {submittedFrom} ×</button>}
          {submittedTo && <button onClick={() => setSubmittedTo("")} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Submitted before: {submittedTo} ×</button>}
        </div>
      )}

      <Grid cols="2">
        <Metric label="Total support FTE" value="642.8" />
        <Metric label="Top category" value="Quality Control" hint="148.6 FTE" valueStyle={{ fontSize: 18 }} />
      </Grid>
      <Panel style={{ marginTop: 14 }}>
        <PanelH3>Support FTE By Standard Category</PanelH3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr><Th>Standard Category</Th><Th>Support FTE</Th><Th>% of support FTE</Th><Th>Top activity example</Th></tr></thead>
          <tbody>
            {[
              ["Communication", "96.4", "15.0%", "Client query follow-up"],
              ["Operational Support", "88.7", "13.8%", "Queue coordination"],
              ["Quality Control", "148.6", "23.1%", "Case audit"],
              ["Reporting", "54.3", "8.4%", "SKPI pack"],
              ["Small Process", "42.5", "6.6%", "Ad hoc low-volume tasks"],
              ["Training", "63.8", "9.9%", "New joiner coaching"],
              ["Tool Support", "76.2", "11.9%", "Tool issue follow-up"],
              ["Project Support", "38.9", "6.1%", "Migration support"],
              ["Performance Monitoring", "33.4", "5.2%", "Daily KPI review"],
            ].map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j}>{c}</Td>)}</tr>)}
          </tbody>
        </table>
      </Panel>
      <Panel style={{ marginTop: 14 }}>
        <PanelH3>Granular Support Rows</PanelH3>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900, fontSize: 12 }}>
            <thead><tr><Th>Exercise NO</Th><Th>GBS Site</Th><Th>Domain</Th><Th>PL3</Th><Th>Toolkit</Th><Th>Standard Category</Th><Th>Activity</Th><Th>Frequency</Th><Th>Volume</Th><Th>UOM</Th><Th>FTE</Th><Th>Comments</Th></tr></thead>
            <tbody>
              {visibleSupportRows.map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j}>{c}</Td>)}</tr>)}
            </tbody>
          </table>
        </div>
        <VolumePager
          total={supportRows.length}
          label="support rows"
          page={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        />
      </Panel>
    </>
  );
}

function HOApprovals() {
  const [exerciseFilter, setExerciseFilter] = useState("");
  const [gbsFilter, setGbsFilter] = useState("All");
  const [domainFilter, setDomainFilter] = useState("All");
  const [pl3Filter, setPl3Filter] = useState("All");
  const [toolkitFilter, setToolkitFilter] = useState("All");
  const [agingMaxDays, setAgingMaxDays] = useState("");
  const [submittedFrom, setSubmittedFrom] = useState("");
  const [submittedTo, setSubmittedTo] = useState("");
  const [draftSubmittedFrom, setDraftSubmittedFrom] = useState("");
  const [draftSubmittedTo, setDraftSubmittedTo] = useState("");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const stuckRows = [
    ["RST-Q3-CHN-001", "GBS China", "FINANCE", "BANK RECONCILIATION", "Bank Rec Manual Check", "Local Transformation Head", "xxx", <Status v="warn">9 days</Status>, <span style={{ color: bad, fontWeight: 700 }}>-1.70</span>, "-17.0%", "+7.4%"],
    ["RST-Q3-PHL-006", "GBS Philippines", "CUSTOMER CARE", "BOOKING AMENDMENTS", "Booking Amendment Desk", "Local Transformation Head", "xxx", <Status v="bad">17 days</Status>, <span style={{ color: bad, fontWeight: 700 }}>-8.50</span>, "-35.4%", "+18.0%"],
    ["RST-Q3-PRT-011", "GBS Portugal", "CUSTOMER CARE", "BLANK FORMS", "Blank Forms Desk", "Center Delivery Head", "xxx", <Status v="warn">6 days</Status>, <span style={{ color: good, fontWeight: 700 }}>+0.20</span>, "+1.1%", "+3.1%"],
  ];
  const totalPages = Math.max(1, Math.ceil(stuckRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleStuckRows = stuckRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const filterControlStyle: React.CSSProperties = {
    height: 36,
    boxSizing: "border-box",
    border: `1px solid ${line}`,
    borderRadius: 7,
    padding: "0 10px",
    fontFamily: "inherit",
    fontSize: 13,
    color: ink,
    background: "#fff",
  };
  const advancedFilterCount = Number(Boolean(submittedFrom || submittedTo));
  const hasActiveFilters = Boolean(
    exerciseFilter ||
    gbsFilter !== "All" ||
    domainFilter !== "All" ||
    pl3Filter !== "All" ||
    toolkitFilter !== "All" ||
    agingMaxDays ||
    submittedFrom ||
    submittedTo
  );
  const clearFilters = () => {
    setExerciseFilter("");
    setGbsFilter("All");
    setDomainFilter("All");
    setPl3Filter("All");
    setToolkitFilter("All");
    setAgingMaxDays("");
    setSubmittedFrom("");
    setSubmittedTo("");
    setDraftSubmittedFrom("");
    setDraftSubmittedTo("");
  };
  const toggleMoreFilters = () => {
    if (!moreFiltersOpen) {
      setDraftSubmittedFrom(submittedFrom);
      setDraftSubmittedTo(submittedTo);
    }
    setMoreFiltersOpen((current) => !current);
  };
  const applyAdvancedFilters = () => {
    setSubmittedFrom(draftSubmittedFrom);
    setSubmittedTo(draftSubmittedTo);
    setMoreFiltersOpen(false);
  };
  const clearAdvancedDraft = () => {
    setDraftSubmittedFrom("");
    setDraftSubmittedTo("");
  };

  return (
    <>
      <PageHead status={<Status v="neutral">Reminder handled outside the tool</Status>} />
      <Panel>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>RST Stuck In Validation</h3>
          {hasActiveFilters && (
            <button onClick={clearFilters} style={{ border: "none", background: "transparent", padding: 4, color: teal, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer", flexShrink: 0 }}>
              Clear All
            </button>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
          <F label="Exercise No">
            <input
              value={exerciseFilter}
              onChange={(e) => setExerciseFilter(e.target.value)}
              placeholder="Search exercise no"
              style={{ ...filterControlStyle, width: 180 }}
            />
          </F>
          <F label="GBS Center">
            <select value={gbsFilter} onChange={(e) => setGbsFilter(e.target.value)} style={{ ...filterControlStyle, width: 170 }}>
              {["All", "GBS China", "GBS Philippines", "GBS Portugal", "GBS India"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="Domain">
            <select value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)} style={{ ...filterControlStyle, width: 150 }}>
              {["All", "FINANCE", "CUSTOMER CARE"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="PL3">
            <select value={pl3Filter} onChange={(e) => setPl3Filter(e.target.value)} style={{ ...filterControlStyle, width: 200 }}>
              {["All", "BANK RECONCILIATION", "BOOKING AMENDMENTS", "BLANK FORMS", "AP CLASSIFICATION"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="Toolkit">
            <select value={toolkitFilter} onChange={(e) => setToolkitFilter(e.target.value)} style={{ ...filterControlStyle, width: 200 }}>
              {["All", ...Object.keys(toolkitMeta)].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="Aging (max days)">
            <input
              type="number"
              min={0}
              value={agingMaxDays}
              onChange={(e) => setAgingMaxDays(e.target.value)}
              placeholder="e.g. 14"
              style={{ ...filterControlStyle, width: 110 }}
            />
          </F>
          <Btn onClick={toggleMoreFilters} style={{ height: 36, minHeight: 36 }}>
            <Filter size={14} />More Filters{advancedFilterCount ? ` (${advancedFilterCount})` : ""}
          </Btn>
        </div>

        {moreFiltersOpen && (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, margin: "-2px 0 12px", border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
            <F label="Submitted Date From">
              <input type="date" value={draftSubmittedFrom} onChange={(e) => setDraftSubmittedFrom(e.target.value)} style={{ ...filterControlStyle, width: 180 }} />
            </F>
            <F label="Submitted Date To">
              <input type="date" value={draftSubmittedTo} onChange={(e) => setDraftSubmittedTo(e.target.value)} style={{ ...filterControlStyle, width: 180 }} />
            </F>
            <Btn onClick={clearAdvancedDraft} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
            <Btn variant="primary" onClick={applyAdvancedFilters} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
          </div>
        )}

        {advancedFilterCount > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            {submittedFrom && <button onClick={() => setSubmittedFrom("")} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Submitted after: {submittedFrom} ×</button>}
            {submittedTo && <button onClick={() => setSubmittedTo("")} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Submitted before: {submittedTo} ×</button>}
          </div>
        )}

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
            <thead><tr><Th>Exercise No</Th><Th>GBS</Th><Th>Domain</Th><Th>PL3</Th><Th>Toolkit</Th><Th>Current step</Th><Th>Current owner</Th><Th>Aging</Th><Th>Capacity Creation</Th><Th>Capacity Creation %</Th><Th>Volume Increase % YoY</Th></tr></thead>
            <tbody>
              {visibleStuckRows.map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j}>{c}</Td>)}</tr>)}
            </tbody>
          </table>
        </div>
        <VolumePager
          total={stuckRows.length}
          label="stuck exercises"
          page={safePage}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        />
      </Panel>
    </>
  );
}

function HOBenchmark() {
  const [gbsFilter, setGbsFilter] = useState("All");
  const [domainFilter, setDomainFilter] = useState("All");
  const [pl1Filter, setPl1Filter] = useState("All");
  const [pl2Filter, setPl2Filter] = useState("All");
  const [pl3Filter, setPl3Filter] = useState("All");
  const [submittedFrom, setSubmittedFrom] = useState("");
  const [submittedTo, setSubmittedTo] = useState("");
  const [draftSubmittedFrom, setDraftSubmittedFrom] = useState("");
  const [draftSubmittedTo, setDraftSubmittedTo] = useState("");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  const filterControlStyle: React.CSSProperties = {
    height: 36,
    boxSizing: "border-box",
    border: `1px solid ${line}`,
    borderRadius: 7,
    padding: "0 10px",
    fontFamily: "inherit",
    fontSize: 13,
    color: ink,
    background: "#fff",
  };
  const advancedFilterCount = Number(Boolean(submittedFrom || submittedTo));
  const hasActiveFilters = Boolean(
    gbsFilter !== "All" ||
    domainFilter !== "All" ||
    pl1Filter !== "All" ||
    pl2Filter !== "All" ||
    pl3Filter !== "All" ||
    submittedFrom ||
    submittedTo
  );
  const clearFilters = () => {
    setGbsFilter("All");
    setDomainFilter("All");
    setPl1Filter("All");
    setPl2Filter("All");
    setPl3Filter("All");
    setSubmittedFrom("");
    setSubmittedTo("");
    setDraftSubmittedFrom("");
    setDraftSubmittedTo("");
  };
  const toggleMoreFilters = () => {
    if (!moreFiltersOpen) {
      setDraftSubmittedFrom(submittedFrom);
      setDraftSubmittedTo(submittedTo);
    }
    setMoreFiltersOpen((current) => !current);
  };
  const applyAdvancedFilters = () => {
    setSubmittedFrom(draftSubmittedFrom);
    setSubmittedTo(draftSubmittedTo);
    setMoreFiltersOpen(false);
  };
  const clearAdvancedDraft = () => {
    setDraftSubmittedFrom("");
    setDraftSubmittedTo("");
  };

  return (
    <>
      <PageHead right={<Btn variant="primary">Export Benchmark</Btn>} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap" }}>
          <F label="GBS Center">
            <select value={gbsFilter} onChange={(e) => setGbsFilter(e.target.value)} style={{ ...filterControlStyle, width: 170 }}>
              {["All", "GBS China", "GBS India", "GBS Philippines", "GBS Portugal"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="Domain">
            <select value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)} style={{ ...filterControlStyle, width: 150 }}>
              {["All", "FINANCE", "CUSTOMER CARE"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="PL1">
            <select value={pl1Filter} onChange={(e) => setPl1Filter(e.target.value)} style={{ ...filterControlStyle, width: 170 }}>
              {["All", "Record to report", "Procure to pay", "Booking", "Documentation"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="PL2">
            <select value={pl2Filter} onChange={(e) => setPl2Filter(e.target.value)} style={{ ...filterControlStyle, width: 210 }}>
              {["All", "Bank Reconciliation", "Accounts Payable Classification", "Booking", "HO Documentation"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <F label="PL3">
            <select value={pl3Filter} onChange={(e) => setPl3Filter(e.target.value)} style={{ ...filterControlStyle, width: 200 }}>
              {["All", "BANK RECONCILIATION", "AP CLASSIFICATION", "BOOKING AMENDMENTS", "BLANK FORMS"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </F>
          <Btn onClick={toggleMoreFilters} style={{ height: 36, minHeight: 36 }}>
            <Filter size={14} />More Filters{advancedFilterCount ? ` (${advancedFilterCount})` : ""}
          </Btn>
        </div>
        {hasActiveFilters && (
          <button onClick={clearFilters} style={{ border: "none", background: "transparent", padding: 4, color: teal, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer", flexShrink: 0 }}>
            Clear All
          </button>
        )}
      </div>

      {moreFiltersOpen && (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, marginBottom: 12, border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
          <F label="Submitted Date From">
            <input type="date" value={draftSubmittedFrom} onChange={(e) => setDraftSubmittedFrom(e.target.value)} style={{ ...filterControlStyle, width: 180 }} />
          </F>
          <F label="Submitted Date To">
            <input type="date" value={draftSubmittedTo} onChange={(e) => setDraftSubmittedTo(e.target.value)} style={{ ...filterControlStyle, width: 180 }} />
          </F>
          <Btn onClick={clearAdvancedDraft} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
          <Btn variant="primary" onClick={applyAdvancedFilters} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
        </div>
      )}

      {advancedFilterCount > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          {submittedFrom && <button onClick={() => setSubmittedFrom("")} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Submitted after: {submittedFrom} ×</button>}
          {submittedTo && <button onClick={() => setSubmittedTo("")} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Submitted before: {submittedTo} ×</button>}
        </div>
      )}

      <Grid cols="4">
        <Metric label="Selected PL3" value="BANK RECONCILIATION" hint="Like-for-like benchmark" valueStyle={{ fontSize: 16 }} />
        <Metric label="Best daily capacity / agent" value="244" hint="GBS India" />
        <Metric label="Median cycle time" value="142s" hint="Same PL3 median" />
        <Metric label="Production support ratio" value="13%" hint="Support FTE / Delivery HC" />
      </Grid>
      <Panel style={{ marginTop: 14 }}>
        <PanelH3>Same-PL3 Productivity Benchmark</PanelH3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr><Th>GBS</Th><Th>Shared KPI Line</Th><Th>Domain</Th><Th>PL3</Th><Th>Cycle time</Th><Th>Daily Production Capacity / Agent</Th><Th>Production Support Ratio</Th><Th>Capacity Creation</Th></tr></thead>
          <tbody>
            {[
              ["GBS China", "China", "FINANCE", "BANK RECONCILIATION", "142s", "183", "13.0%", <span style={{ color: bad, fontWeight: 700 }}>-1.02</span>],
              ["GBS China", "Singapore", "FINANCE", "BANK RECONCILIATION", "140s", "185", "13.2%", <span style={{ color: bad, fontWeight: 700 }}>-0.43</span>],
              ["GBS India", "India", "FINANCE", "BANK RECONCILIATION", "118s", "220", "7.9%", <span style={{ color: good, fontWeight: 700 }}>+0.10</span>],
              ["GBS Portugal", "Portugal", "FINANCE", "BANK RECONCILIATION", "132s", "196", "10.4%", <span style={{ color: good, fontWeight: 700 }}>+0.20</span>],
            ].map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j}>{c}</Td>)}</tr>)}
          </tbody>
        </table>
      </Panel>
    </>
  );
}

// ─── SUPERVISOR VIEW ──────────────────────────────────────────────────────────

type SupScreen =
  | "access" | "exercise" | "exercise-info" | "submission-details" | "scenario-form" | "scenario-details" | "config" | "toolkit-form" | "dashboard" | "setup"
  | "tms" | "support" | "calendar" | "volume" | "monthly"
  | "slot" | "scenarios";

type ExerciseCreateParams = {
  toolkit: string;
  sizingMonth: string;
  slotStartDate: string;
  slotWeeks: string;
  tmsFrom: string;
  tmsTo: string;
};

const DEFAULT_EXERCISE_CREATE_PARAMS: ExerciseCreateParams = {
  toolkit: "Bank Rec Manual Check",
  sizingMonth: "2026-07",
  slotStartDate: "2026-07-01",
  slotWeeks: "4",
  tmsFrom: "2026-01-01",
  tmsTo: "2026-06-30",
};

function archiveSeedForToolkit(toolkit: string): string | null {
  if (toolkit === "Bank Rec Manual Check") return "RST-Q2-CHN-003";
  if (toolkit === "AP Classification Desk") return "RST-Q1-CHN-015";
  return null;
}

const supMeta: Record<SupScreen, { title: string; subtitle: string }> = {
  access:          { title: "Supervisor Workspace",          subtitle: "Current toolkit setup, module readiness, and RST exercises for this workspace." },
  exercise:        { title: "RST Exercises",                 subtitle: "Create and manage exercises. " },
  config:          { title: "Toolkits",                      subtitle: "Manage All Toolkits — PL3, subtasks, and Shared KPI." },
  "toolkit-form":  { title: "Add / Edit Toolkit",            subtitle: "Define toolkit name, process hierarchy, and subtasks." },
  dashboard:       { title: "Dashboard",                     subtitle: "Capacity gap, SLA health, and simulation status at a glance." },
  setup:           { title: "Team Setup",                    subtitle: "Headcount, SLA rules, and capacity inputs for the selected toolkit." },
  tms:             { title: "Embedded TMS",                  subtitle: "Cycle-time baseline and control chart for the selected toolkit." },
  support:         { title: "Production Support",            subtitle: "Non-transactional workload registry by category and activity." },
  calendar:        { title: "Calendar And Holidays",         subtitle: "Manage public holidays and local overrides." },
  volume:          { title: "Volume Input",                  subtitle: "Monthly, daily, and per-slot volume for the current exercise." },
  monthly:         { title: "Sizing Simulation",             subtitle: "Review monthly and daily Right Sizing HC results." },
  slot:            { title: "Slot Simulation",               subtitle: "Validate shift timing against arrival volume and SLA." },
  "exercise-info":  { title: "Exercise",    subtitle: "Exercise parameters, Associated Data (seeded from last Approved archive), and scenarios." },
  "submission-details": { title: "Submitted Exercise Details", subtitle: "Read-only snapshot of the official scenario, associated evidence, simulation results, and approval history." },
  "scenario-form":  { title: "Scenario",          subtitle: "Scenario assumptions and sizing simulation. Periods and Associated Data are set on the Exercise." },
  "scenario-details": { title: "Scenario Details", subtitle: "Read-only scenario assumptions and simulation results." },
  scenarios:       { title: "Scenario Comparison",           subtitle: "Compare scenarios and select one as the official submission." },
};

function SupervisorView({
  navKey,
  initialScreen,
  onMeta,
}: {
  navKey: string;
  initialScreen?: string;
  onMeta: (meta: { title: string; subtitle: string }) => void;
}) {
  const [screen, setScreen] = useState<SupScreen>(() => {
    const s = (initialScreen ?? navKey) as SupScreen | null;
    if (s === "access" || s === "setup" || s === "tms" || s === "support" || s === "calendar" || s === "volume") return "exercise";
    return s && s in supMeta ? s : "exercise";
  });
  const [exerciseToolkit, setExerciseToolkit] = useState(() => {
    const q = readPrototypeQuery();
    const requested = q.get("toolkit");
    if (requested === "auto") return Object.keys(toolkitMeta)[0] ?? DEFAULT_EXERCISE_CREATE_PARAMS.toolkit;
    if (requested && toolkitMeta[requested]) return requested;
    return DEFAULT_EXERCISE_CREATE_PARAMS.toolkit;
  });
  const [createExerciseOpen, setCreateExerciseOpen] = useState(() => readPrototypeQuery().get("dialog") === "create-exercise");
  const [dashCtx] = useState<{ exerciseNo: string; scenarioId: string } | null>(null);
  const [readonlyScenarioId, setReadonlyScenarioId] = useState("S5");
  const [exerciseSubmitted, setExerciseSubmitted] = useState(false);
  const [currentExerciseCode, setCurrentExerciseCode] = useState("RST-Q3-CHN-001");
  const [exerciseCreateParams, setExerciseCreateParams] = useState<ExerciseCreateParams>(() => ({
    ...DEFAULT_EXERCISE_CREATE_PARAMS,
    toolkit: (() => {
      const requested = readPrototypeQuery().get("toolkit");
      if (requested === "auto") return Object.keys(toolkitMeta)[0] ?? DEFAULT_EXERCISE_CREATE_PARAMS.toolkit;
      if (requested && toolkitMeta[requested]) return requested;
      return DEFAULT_EXERCISE_CREATE_PARAMS.toolkit;
    })(),
  }));
  const [submissionExerciseNo, setSubmissionExerciseNo] = useState("RST-Q3-CHN-011");
  const [deletedExerciseCodes, setDeletedExerciseCodes] = useState<string[]>([]);
  const [deletedScenarioIds, setDeletedScenarioIds] = useState<string[]>([]);
  const [editingScenarioId, setEditingScenarioId] = useState<string | null>(null);
  const [toolkitFormMode, setToolkitFormMode] = useState<"add" | "edit">("add");
  const [editingToolkitName, setEditingToolkitName] = useState("");
  const openSubmission = (exerciseCode: string) => {
    setSubmissionExerciseNo(exerciseCode);
    setScreen("submission-details");
  };
  const openScenarioForm = (scenarioId: string | null = null) => {
    setEditingScenarioId(scenarioId);
    setScreen("scenario-form");
  };
  const openAddToolkit = () => {
    setToolkitFormMode("add");
    setEditingToolkitName("");
    setScreen("toolkit-form");
  };
  const openEditToolkit = (toolkitName: string) => {
    setToolkitFormMode("edit");
    setEditingToolkitName(toolkitName);
    setScreen("toolkit-form");
  };
  const openInProgressExercise = (exerciseCode: string, toolkitName?: string) => {
    const toolkit = toolkitName && toolkitMeta[toolkitName]
      ? toolkitName
      : (exerciseToolkit && toolkitMeta[exerciseToolkit] ? exerciseToolkit : DEFAULT_EXERCISE_CREATE_PARAMS.toolkit);
    setExerciseToolkit(toolkit);
    setExerciseCreateParams((prev) => ({ ...prev, toolkit }));
    setCurrentExerciseCode(exerciseCode);
    setExerciseSubmitted(false);
    setScreen("exercise-info");
  };

  const prevNavKey = useRef<string | null>(null);
  useEffect(() => {
    if (prevNavKey.current === null) {
      prevNavKey.current = navKey;
      return;
    }
    if (prevNavKey.current !== navKey) {
      prevNavKey.current = navKey;
      if (navKey === "config" || navKey === "exercise") {
        setScreen(navKey);
      }
    }
  }, [navKey]);

  useEffect(() => {
    if (screen === "toolkit-form") {
      onMeta({
        title: toolkitFormMode === "edit" ? "Edit Toolkit" : "Add Toolkit",
        subtitle: toolkitFormMode === "edit"
          ? `Update process mapping, subtasks, and Shared KPI for ${editingToolkitName || "this toolkit"}.`
          : "Define toolkit name, process hierarchy, and subtasks.",
      });
      return;
    }
    const title = screen === "dashboard" && dashCtx
      ? `${dashCtx.exerciseNo} · ${dashCtx.scenarioId}`
      : (supMeta[screen]?.title ?? "Exercise");
    onMeta({ title, subtitle: supMeta[screen]?.subtitle ?? "" });
  }, [screen, dashCtx, onMeta, toolkitFormMode, editingToolkitName]);

  return (
    <>
      {screen === "exercise" && <SupExerciseList onNav={setScreen} deletedExerciseCodes={deletedExerciseCodes} onCreateExercise={() => setCreateExerciseOpen(true)} onOpenInProgress={openInProgressExercise} onOpenSubmission={openSubmission} />}
      {screen === "exercise-info" && <SupExerciseInfo onNav={setScreen} toolkit={exerciseToolkit} exerciseNo={currentExerciseCode} createParams={exerciseCreateParams} submitted={exerciseSubmitted} onSubmitted={() => setExerciseSubmitted(true)} onDeleteExercise={() => { setDeletedExerciseCodes((current) => [...current, currentExerciseCode]); setScreen("exercise"); }} onOpenScenario={(scenarioId) => { setReadonlyScenarioId(scenarioId); setScreen("scenario-details"); }} onOpenSubmission={() => openSubmission(currentExerciseCode)} deletedScenarioIds={deletedScenarioIds} onOpenScenarioForm={openScenarioForm} />}
      {screen === "submission-details" && <SubmittedExerciseDetails mode="supervisor" exerciseNo={submissionExerciseNo} onBack={() => setScreen("exercise")} />}
      {screen === "scenario-form" && <SupScenarioForm onNav={setScreen} toolkit={exerciseToolkit} createParams={exerciseCreateParams} exerciseNo={currentExerciseCode} scenarioId={editingScenarioId} onDeleteScenario={() => { if (editingScenarioId) setDeletedScenarioIds((current) => [...current, editingScenarioId]); setEditingScenarioId(null); setScreen("exercise-info"); }} />}
      {screen === "scenario-details" && <ReadOnlyScenarioDetails onNav={setScreen} toolkit={exerciseToolkit} scenarioId={readonlyScenarioId} exerciseNo={currentExerciseCode} />}
      {screen === "config" && (
        <SupConfig
          onNav={setScreen}
          onAddToolkit={openAddToolkit}
          onEditToolkit={openEditToolkit}
          onCreateExercise={(toolkitName) => {
            setExerciseToolkit(toolkitName);
            setCreateExerciseOpen(true);
          }}
        />
      )}
      {screen === "toolkit-form" && (
        <SupToolkitForm
          onNav={setScreen}
          mode={toolkitFormMode}
          toolkitName={editingToolkitName}
        />
      )}
      {screen === "dashboard" && <SupDashboard onNav={setScreen} />}
      {screen === "monthly" && <SupMonthly />}
      {screen === "slot" && <SupSlot />}
      {screen === "scenarios" && <SupScenarios />}

      <CreateExerciseDialog
        open={createExerciseOpen}
        onOpenChange={setCreateExerciseOpen}
        initialToolkit={exerciseToolkit}
        onConfirm={(params) => {
          setExerciseToolkit(params.toolkit);
          setExerciseCreateParams(params);
          setCurrentExerciseCode("RST-Q3-CHN-020");
          setExerciseSubmitted(false);
          setCreateExerciseOpen(false);
          setScreen("exercise-info");
          toast.success("Exercise created. Associated Data seeded from the latest Approved archive.");
        }}
      />
    </>
  );
}

function ModalCard({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div style={{ border: "1px solid #f0c36d", background: "#fff8ea", borderRadius: 8, padding: 14, boxShadow: "0 10px 24px rgba(18,52,71,.12)" }}>
      <h4 style={{ margin: "0 0 8px", fontSize: 15, fontWeight: 700 }}>{title}</h4>
      <p style={{ margin: "0 0 10px", color: "#6c4d12", fontSize: 13 }}>{body}</p>
      {children}
    </div>
  );
}

function ToolkitRequiredState() {
  return (
    <div style={{ padding: "48px 24px", textAlign: "center" }}>
      <div style={{ fontSize: 15, fontWeight: 600, color: muted, marginBottom: 6 }}>No toolkit selected</div>
      <div style={{ fontSize: 13, color: muted }}>Open Manage Toolkits from the header settings to select a toolkit.</div>
    </div>
  );
}

function WorkspaceModuleCard({
  title,
  stats,
  onOpen,
}: {
  title: string;
  stats: [string, string][];
  onOpen: () => void;
}) {
  return (
    <button
      onClick={onOpen}
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        textAlign: "left",
        background: bg,
        border: `1px solid ${line}`,
        borderRadius: 8,
        padding: 16,
        cursor: "pointer",
        fontFamily: "inherit",
        color: ink,
        gap: 14,
      }}
    >
      <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.3 }}>{title}</div>
      <div style={{ display: "grid", gap: 8, marginTop: "auto" }}>
        {stats.map(([label, value]) => (
          <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, fontSize: 12, lineHeight: 1.4 }}>
            <span style={{ color: muted }}>{label}</span>
            <span style={{ fontWeight: 600, textAlign: "right" }}>{value}</span>
          </div>
        ))}
      </div>
    </button>
  );
}

function SupAccess({
  onNav,
  toolkit,
  deletedExerciseCodes,
  onCreateExercise,
  onOpenInProgress,
  onOpenSubmission,
  onEditToolkit,
  onManageToolkits,
}: {
  onNav: (s: SupScreen) => void;
  toolkit: string;
  deletedExerciseCodes: string[];
  onCreateExercise: () => void;
  onOpenInProgress: (exerciseCode: string) => void;
  onOpenSubmission: (exerciseCode: string) => void;
  onEditToolkit: () => void;
  onManageToolkits: () => void;
}) {
  const meta = toolkitMeta[toolkit] ?? null;
  const [workspaceExerciseTab, setWorkspaceExerciseTab] = useState<"In Progress" | "Under Review" | "Archived">("In Progress");
  const [workspacePage, setWorkspacePage] = useState(1);
  const [workspacePageSize, setWorkspacePageSize] = useState(10);
  const exerciseRows = [
    { code: "RST-Q3-CHN-001", toolkit: "Bank Rec Manual Check", createdDate: "22 Jul 2026", officialScenario: "S5", deliveryHC: "10.0", rsHC: "8.6", support: "1.3", capacityCreation: "+0.1" },
    { code: "RST-Q3-CHN-004", toolkit: "Bank Rec Manual Check", createdDate: "18 Jul 2026", officialScenario: "—", deliveryHC: "—", rsHC: "—", support: "—", capacityCreation: "—" },
    { code: "RST-Q3-CHN-007", toolkit: "Bank Rec Manual Check", createdDate: "15 Jul 2026", officialScenario: "S3", deliveryHC: "10.0", rsHC: "10.0", support: "1.3", capacityCreation: "-1.3" },
  ];
  const workspaceReviewRows = [
    { code: "RST-Q3-CHN-009", toolkit: "Bank Rec Manual Check", createdDate: "20 Jul 2026", submittedDate: "2026-07-23", deliveryHC: "10.0", rsHC: "10.0", support: "1.3", capacityCreation: "-1.3", reviewStage: "Manager Review", reviewer: "Grace Li", aging: "1 day" },
    { code: "RST-Q3-CHN-011", toolkit: "Bank Rec Manual Check", createdDate: "18 Jul 2026", submittedDate: "2026-07-21", deliveryHC: "10.1", rsHC: "8.5", support: "1.3", capacityCreation: "+0.3", reviewStage: "Center Delivery Head Review", reviewer: "Ramesh Kumar", aging: "3 days" },
    { code: "RST-Q3-CHN-014", toolkit: "Bank Rec Manual Check", createdDate: "12 Jul 2026", submittedDate: "2026-07-18", deliveryHC: "10.0", rsHC: "8.6", support: "1.3", capacityCreation: "+0.1", reviewStage: "Local Transformation Head Review", reviewer: "Allen HE", aging: "6 days" },
  ];
  const workspaceArchivedRows = [
    { code: "RST-Q2-CHN-003", toolkit: "Bank Rec Manual Check", createdDate: "2026-04-08", submittedDate: "2026-05-12", archivedDate: "2026-05-19", deliveryHC: "10.1", rsHC: "8.5", support: "1.3", capacityCreation: "+0.3", finalStatus: "Approved", reviewDuration: "7 days" },
    { code: "RST-Q2-CHN-009", toolkit: "Bank Rec Manual Check", createdDate: "2026-04-22", submittedDate: "2026-05-28", archivedDate: "2026-06-04", deliveryHC: "10.0", rsHC: "10.0", support: "1.3", capacityCreation: "-1.3", finalStatus: "Rejected", reviewDuration: "7 days" },
  ];

  const customerCountries = meta ? ["Australia"] : [];
  const combineSubtasksTime = false;
  const selectedKPIs = meta ? (kpiByCountry["Australia"] ?? []).slice(0, 3) : [];
  const totalDeliveryHC = selectedKPIs.reduce((sum, item) => sum + parseFloat(item.deliveryHC), 0).toFixed(2);
  const toolkitReady = !!meta;

  const workspaceInProgressRows = exerciseRows.filter((row) => !deletedExerciseCodes.includes(row.code));
  const inProgressCount = workspaceInProgressRows.length;
  const underReviewCount = workspaceReviewRows.length;
  const archivedCount = workspaceArchivedRows.length;
  const workspaceTabTotal =
    workspaceExerciseTab === "In Progress" ? inProgressCount
      : workspaceExerciseTab === "Under Review" ? underReviewCount
        : archivedCount;
  const workspaceSafePage = Math.min(workspacePage, Math.max(1, Math.ceil(workspaceTabTotal / workspacePageSize) || 1));
  const workspacePageSlice = <T,>(rows: T[]) => rows.slice((workspaceSafePage - 1) * workspacePageSize, workspaceSafePage * workspacePageSize);
  const pagedInProgressRows = workspacePageSlice(workspaceInProgressRows);
  const pagedReviewRows = workspacePageSlice(workspaceReviewRows);
  const pagedArchivedRows = workspacePageSlice(workspaceArchivedRows);

  const moduleCards: {
    title: string;
    stats: [string, string][];
    onOpen: () => void;
  }[] = [
    {
      title: "RST Exercises",
      stats: [
        ["In Progress", String(inProgressCount)],
        ["Under Review", String(underReviewCount)],
        ["Archived", String(archivedCount)],
      ],
      onOpen: () => {
        setWorkspaceExerciseTab("In Progress");
        document.getElementById("workspace-rst-exercises")?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    },
    {
      title: "Team Setup",
      stats: [
        ["Daily capacity / agent", toolkitReady ? "183" : "—"],
        ["Working days", toolkitReady ? "22" : "—"],
      ],
      onOpen: () => onNav("setup"),
    },
    {
      title: "Embedded TMS",
      stats: [
        ["Sessions", toolkitReady ? "1,248" : "0"],
        ["Median cycle time", toolkitReady ? "4.2 min" : "—"],
      ],
      onOpen: () => onNav("tms"),
    },
    {
      title: "Production Support",
      stats: [
        ["Categories", toolkitReady ? "5" : "0"],
        ["Activities", toolkitReady ? "14" : "0"],
        ["Total support FTE", toolkitReady ? "2.3" : "—"],
      ],
      onOpen: () => onNav("support"),
    },
    {
      title: "Calendar And Holidays",
      stats: [
        ["Country Baseline", toolkitReady ? "China" : "—"],
        ["Holidays", toolkitReady ? "11" : "0"],
        ["Weekend", toolkitReady ? "Sat–Sun" : "—"],
      ],
      onOpen: () => onNav("calendar"),
    },
    {
      title: "Volume Input",
      stats: [
        ["Monthly rows", inProgressCount > 0 ? "3" : "0"],
        ["Daily rows", inProgressCount > 0 ? "66" : "0"],
        ["Per slot rows", inProgressCount > 0 ? "420" : "0"],
      ],
      onOpen: () => onNav("volume"),
    },
  ];

  return (
    <>
      <Panel>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 700 }}>Current Toolkit</h3>
            <p style={{ margin: 0, color: muted, fontSize: 13 }}>
              {meta
                ? "Full toolkit configuration for this workspace, including subtasks and Shared KPI scope."
                : "No toolkit selected. Open Manage Toolkits to choose the current workspace toolkit."}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
            {meta ? (
              <Btn variant="primary" onClick={onEditToolkit}>Edit Toolkit</Btn>
            ) : (
              <Btn variant="primary" onClick={onManageToolkits}>Manage Toolkits</Btn>
            )}
          </div>
        </div>

        {!meta ? (
          <div style={{ border: `1px solid #f0c47d`, background: "#fff8ea", borderRadius: 8, padding: 14 }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: "#8b570b" }}>Toolkit not set</div>
            <p style={{ margin: 0, fontSize: 13, color: "#6c4d12" }}>Open Manage Toolkits to select a toolkit for this workspace.</p>
          </div>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1.1fr .9fr", gap: 16 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: muted, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>Toolkit details</div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <tbody>
                    {([
                      ["Toolkit", toolkit],
                      ["GBS Center", meta.gbsCenter],
                      ["Domain", meta.domain],
                      ["Process Level 1", meta.pl1],
                      ["Process Level 2", meta.pl2],
                      ["Process Level 3", meta.pl3],
                      ["Customer Country", customerCountries.join(", ")],
                      ["Combine subtasks time", combineSubtasksTime ? "Yes" : "No"],
                    ] as [string, string][]).map(([label, value]) => (
                      <tr key={label}>
                        <Td style={{ color: muted, width: "42%", paddingLeft: 0 }}>{label}</Td>
                        <Td style={{ color: ink, fontWeight: label === "Toolkit" ? 600 : 400 }}>
                          {value}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: muted, textTransform: "uppercase", letterSpacing: ".06em" }}>Subtasks</div>
                  <span style={{ fontSize: 12, color: muted }}>{meta.subtasks.length} defined</span>
                </div>
                {meta.subtasks.length ? (
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <thead><tr><Th style={{ paddingLeft: 9 }}>#</Th><Th>Subtask</Th></tr></thead>
                    <tbody>
                      {meta.subtasks.map((name, index) => (
                        <tr key={name}>
                          <Td style={{ color: muted, width: 40 }}>{index + 1}</Td>
                          <Td>{name}</Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div style={{ border: `1px dashed ${line}`, borderRadius: 8, padding: 14, color: muted, fontSize: 13 }}>
                    No subtasks defined — add at least one subtask in Edit Toolkit.
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: muted, textTransform: "uppercase", letterSpacing: ".06em" }}>Shared KPI Scope Split</div>
                <span style={{ fontSize: 12, color: muted }}>
                  {selectedKPIs.length ? `${selectedKPIs.length} lines · Delivery HC ${totalDeliveryHC}` : "Not configured"}
                </span>
              </div>
              {!customerCountries.length ? (
                <div style={{ border: `1px dashed ${line}`, borderRadius: 8, padding: 14, color: muted, fontSize: 13 }}>
                  Select Customer Country in Edit Toolkit to enable Shared KPI Scope Split.
                </div>
              ) : selectedKPIs.length === 0 ? (
                <div style={{ border: `1px dashed ${line}`, borderRadius: 8, padding: 14, color: muted, fontSize: 13 }}>
                  No KPI lines selected — open Edit Toolkit and add Shared KPI lines.
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 720 }}>
                    <thead>
                      <tr>
                        <Th>Carrier</Th><Th>GBS Site</Th><Th>Shared KPI Line</Th><Th>Delivery HC</Th><Th>Distribution</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedKPIs.map((item) => (
                        <tr key={item.id}>
                          <Td>{item.carrier}</Td>
                          <Td>{item.site}</Td>
                          <Td>{item.kpiLine}</Td>
                          <Td>{item.deliveryHC}</Td>
                          <Td>{item.distribution}</Td>
                        </tr>
                      ))}
                      <tr style={{ fontWeight: 600, background: bg }}>
                        <Td>Total</Td><Td /><Td /><Td>{totalDeliveryHC}</Td><Td>100%</Td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </Panel>

      {meta && (
        <>
          <Panel style={{ marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 700 }}>Workspace modules</h3>
                <p style={{ margin: 0, color: muted, fontSize: 13 }}>Quick stats for exercises and toolkit-scoped inputs. Open a card to continue work.</p>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12, alignItems: "stretch" }}>
              {moduleCards.map((card) => (
                <WorkspaceModuleCard
                  key={card.title}
                  title={card.title}
                  stats={card.stats}
                  onOpen={card.onOpen}
                />
              ))}
            </div>
          </Panel>

          <Panel id="workspace-rst-exercises" style={{ marginTop: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
              <div>
                <h3 style={{ margin: "0 0 5px", fontSize: 16, fontWeight: 700 }}>RST Exercises</h3>
                <p style={{ margin: 0, color: muted, fontSize: 13 }}>Open active exercises, continue drafts, or check records already submitted for validation.</p>
              </div>
              <Btn variant="primary" onClick={onCreateExercise}>Create New Exercise</Btn>
            </div>
            <div style={{ display: "flex", borderBottom: `1px solid ${line}`, marginBottom: 14 }}>
              {(["In Progress", "Under Review", "Archived"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => { setWorkspaceExerciseTab(tab); setWorkspacePage(1); }}
                  style={{
                    border: "none",
                    borderBottom: workspaceExerciseTab === tab ? `2px solid ${teal}` : "2px solid transparent",
                    background: "transparent",
                    color: workspaceExerciseTab === tab ? teal : muted,
                    fontFamily: "inherit",
                    fontSize: 13,
                    fontWeight: workspaceExerciseTab === tab ? 700 : 400,
                    padding: "9px 14px",
                    cursor: "pointer",
                  }}
                >
                  {tab}
                  <span style={{ marginLeft: 6, color: muted, fontWeight: 500 }}>
                    {tab === "In Progress" ? inProgressCount : tab === "Under Review" ? underReviewCount : archivedCount}
                  </span>
                </button>
              ))}
            </div>
            {workspaceExerciseTab === "In Progress" && <>
              <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 980, fontSize: 12 }}>
                <thead><tr><Th>Exercise code</Th><Th>Toolkit</Th><Th>Delivery HC</Th><Th>Right Sizing HC</Th><Th>Production Support</Th><Th>Capacity Creation</Th><Th>Created Date</Th><Th>Action</Th></tr></thead>
                <tbody>
                  {pagedInProgressRows.map((row) => {
                    const hc = exerciseHcDisplay(row, true);
                    return (
                      <tr key={row.code}>
                        <Td style={{ fontWeight: 600 }}>{row.code}</Td>
                        <Td>{row.toolkit}</Td>
                        <Td>{hc.deliveryHC}</Td>
                        <Td>{hc.rsHC}</Td>
                        <Td>{hc.support}</Td>
                        <Td><CapCreationCell value={hc.capacityCreation} /></Td>
                        <Td>{row.createdDate}</Td>
                        <Td><Btn onClick={() => onOpenInProgress(row.code)}>Open</Btn></Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
              <VolumePager
                total={inProgressCount}
                label="exercises"
                page={workspaceSafePage}
                pageSize={workspacePageSize}
                onPageChange={setWorkspacePage}
                onPageSizeChange={(size) => { setWorkspacePageSize(size); setWorkspacePage(1); }}
              />
            </>}
            {workspaceExerciseTab === "Under Review" && <>
              <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1180, fontSize: 12 }}>
                <thead><tr><Th>Exercise code</Th><Th>Toolkit</Th><Th>Delivery HC</Th><Th>Right Sizing HC</Th><Th>Production Support</Th><Th>Capacity Creation</Th><Th>Created Date</Th><Th>Submitted Date</Th><Th>Review Stage</Th><Th>Current Reviewer</Th><Th>Aging</Th><Th>Action</Th></tr></thead>
                <tbody>{pagedReviewRows.map((row) => (
                  <tr key={row.code}>
                    <Td style={{ fontWeight: 600 }}>{row.code}</Td>
                    <Td>{row.toolkit}</Td>
                    <Td>{row.deliveryHC}</Td>
                    <Td>{row.rsHC}</Td>
                    <Td>{row.support}</Td>
                    <Td><CapCreationCell value={row.capacityCreation} /></Td>
                    <Td>{row.createdDate}</Td>
                    <Td>{row.submittedDate}</Td>
                    <Td>{row.reviewStage}</Td>
                    <Td>{row.reviewer}</Td>
                    <Td>{row.aging}</Td>
                    <Td><div style={{ display: "flex", gap: 6 }}><Btn onClick={() => onOpenSubmission(row.code)}>Open</Btn></div></Td>
                  </tr>
                ))}</tbody>
              </table>
              </div>
              <VolumePager
                total={underReviewCount}
                label="exercises"
                page={workspaceSafePage}
                pageSize={workspacePageSize}
                onPageChange={setWorkspacePage}
                onPageSizeChange={(size) => { setWorkspacePageSize(size); setWorkspacePage(1); }}
              />
            </>}
            {workspaceExerciseTab === "Archived" && <>
              <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1180, fontSize: 12 }}>
                <thead><tr><Th>Exercise code</Th><Th>Toolkit</Th><Th>Delivery HC</Th><Th>Right Sizing HC</Th><Th>Production Support</Th><Th>Capacity Creation</Th><Th>Created Date</Th><Th>Submitted Date</Th><Th>Archived Date</Th><Th>Final Status</Th><Th>Review Duration</Th><Th>Action</Th></tr></thead>
                <tbody>{pagedArchivedRows.map((row) => (
                  <tr key={row.code}>
                    <Td style={{ fontWeight: 600 }}>{row.code}</Td>
                    <Td>{row.toolkit}</Td>
                    <Td>{row.deliveryHC}</Td>
                    <Td>{row.rsHC}</Td>
                    <Td>{row.support}</Td>
                    <Td><CapCreationCell value={row.capacityCreation} /></Td>
                    <Td>{row.createdDate}</Td>
                    <Td>{row.submittedDate}</Td>
                    <Td>{row.archivedDate}</Td>
                    <Td><Status v={row.finalStatus === "Approved" ? "good" : "bad"}>{row.finalStatus}</Status></Td>
                    <Td>{row.reviewDuration}</Td>
                    <Td><div style={{ display: "flex", gap: 6 }}><Btn onClick={() => onOpenSubmission(row.code)}>Open</Btn></div></Td>
                  </tr>
                ))}</tbody>
              </table>
              </div>
              <VolumePager
                total={archivedCount}
                label="exercises"
                page={workspaceSafePage}
                pageSize={workspacePageSize}
                onPageChange={setWorkspacePage}
                onPageSizeChange={(size) => { setWorkspacePageSize(size); setWorkspacePage(1); }}
              />
            </>}
          </Panel>
        </>
      )}
    </>
  );
}

const toolkitMeta: Record<string, { gbsCenter: string; domain: string; pl1: string; pl2: string; pl3: string; subtasks: string[] }> = {
  "Bank Rec Manual Check":   { gbsCenter: "GBS China",       domain: "Finance",       pl1: "Record to Report", pl2: "Bank Reconciliation", pl3: "BANK RECONCILIATION", subtasks: ["Manual match", "RFI follow-up", "Posting check"] },
  "Bank Rec Auto Exception": { gbsCenter: "GBS China",       domain: "Finance",       pl1: "Record to Report", pl2: "Bank Reconciliation", pl3: "BANK RECONCILIATION", subtasks: ["Exception review", "Adjustment posting"] },
  "AP Classification Desk":  { gbsCenter: "GBS China",       domain: "Finance",       pl1: "Accounts Payable", pl2: "AP Classification",   pl3: "AP CLASSIFICATION",   subtasks: [] },
  "Booking Amendment Desk":  { gbsCenter: "GBS Philippines", domain: "Customer Care", pl1: "Booking",          pl2: "Booking Amendments",  pl3: "BOOKING AMENDMENTS",  subtasks: ["Booking amendment", "Confirmation check"] },
};

function CreateExerciseDialog({ open, onOpenChange, initialToolkit, onConfirm }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialToolkit: string;
  onConfirm: (params: ExerciseCreateParams) => void;
}) {
  const toolkitOptions = Object.keys(toolkitMeta);
  const [toolkit, setToolkit] = useState(initialToolkit && toolkitMeta[initialToolkit] ? initialToolkit : toolkitOptions[0] ?? "");
  const [sizingMonth, setSizingMonth] = useState(DEFAULT_EXERCISE_CREATE_PARAMS.sizingMonth);
  const [slotStartDate, setSlotStartDate] = useState(DEFAULT_EXERCISE_CREATE_PARAMS.slotStartDate);
  const [slotWeeks, setSlotWeeks] = useState(DEFAULT_EXERCISE_CREATE_PARAMS.slotWeeks);
  const [tmsFrom, setTmsFrom] = useState(DEFAULT_EXERCISE_CREATE_PARAMS.tmsFrom);
  const [tmsTo, setTmsTo] = useState(DEFAULT_EXERCISE_CREATE_PARAMS.tmsTo);
  const today = new Date();
  const createdDate = `${String(today.getDate()).padStart(2, "0")} ${MONTH_NAMES[today.getMonth()]} ${today.getFullYear()}`;
  const periodInputStyle: React.CSSProperties = {
    flex: 1,
    border: `1px solid ${line}`,
    borderRadius: 5,
    padding: "5px 8px",
    fontSize: 13,
    fontFamily: "inherit",
  };
  const archiveSeed = archiveSeedForToolkit(toolkit);

  useEffect(() => {
    if (!open) return;
    setToolkit(initialToolkit && toolkitMeta[initialToolkit] ? initialToolkit : toolkitOptions[0] ?? "");
    setSizingMonth(DEFAULT_EXERCISE_CREATE_PARAMS.sizingMonth);
    setSlotStartDate(DEFAULT_EXERCISE_CREATE_PARAMS.slotStartDate);
    setSlotWeeks(DEFAULT_EXERCISE_CREATE_PARAMS.slotWeeks);
    setTmsFrom(DEFAULT_EXERCISE_CREATE_PARAMS.tmsFrom);
    setTmsTo(DEFAULT_EXERCISE_CREATE_PARAMS.tmsTo);
  }, [open, initialToolkit]);

  const handleConfirm = () => {
    if (!toolkit || !toolkitMeta[toolkit]) {
      toast.warning("Please select a Toolkit.");
      return;
    }
    if (!sizingMonth) {
      toast.warning("Please select a Sizing Month.");
      return;
    }
    if (!slotStartDate) {
      toast.warning("Please select a Slot Period start date.");
      return;
    }
    if (!tmsFrom || !tmsTo) {
      toast.warning("Please select a TMS period.");
      return;
    }
    if (tmsFrom > tmsTo) {
      toast.warning("TMS period end must be on or after the start date.");
      return;
    }
    onConfirm({ toolkit, sizingMonth, slotStartDate, slotWeeks, tmsFrom, tmsTo });
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 200 }} />
        <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 680, maxWidth: "92vw", maxHeight: "88vh", zIndex: 201, overflow: "auto" }}>
          <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <Dialog.Title style={{ margin: "0 0 3px", fontSize: 16, fontWeight: 700, color: ink }}>Create New Exercise</Dialog.Title>
              <Dialog.Description style={{ margin: 0, fontSize: 12, color: muted }}>
                Multiple In Progress exercises are allowed for the same Toolkit.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
          </div>
          <div style={{ padding: "18px 24px 24px" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 16 }}>
              <tbody>
                <tr>
                  <Td style={{ color: muted, width: "28%", paddingLeft: 0 }}>Exercise No</Td>
                  <Td style={{ color: ink, fontWeight: 600 }}>RST-Q3-CHN-020</Td>
                </tr>
                <tr>
                  <Td style={{ color: muted, paddingLeft: 0 }}>Created</Td>
                  <Td style={{ color: ink }}>{createdDate}</Td>
                </tr>
                <tr>
                  <Td style={{ color: muted, paddingLeft: 0, verticalAlign: "top", paddingTop: 12 }}>Toolkit</Td>
                  <Td style={{ paddingTop: 8, paddingBottom: 8 }}>
                    <select
                      value={toolkit}
                      onChange={(e) => setToolkit(e.target.value)}
                      style={{ ...periodInputStyle, maxWidth: 320 }}
                    >
                      {toolkitOptions.map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </Td>
                </tr>
                <tr>
                  <Td style={{ color: muted, paddingLeft: 0, verticalAlign: "top", paddingTop: 12 }}>Sizing Month</Td>
                  <Td style={{ paddingTop: 8, paddingBottom: 8 }}>
                    <input
                      type="month"
                      value={sizingMonth}
                      onChange={(e) => setSizingMonth(e.target.value)}
                      style={{ ...periodInputStyle, maxWidth: 200 }}
                    />
                    <ScenarioSizingDerivedHint sizingMonth={sizingMonth} />
                  </Td>
                </tr>
                <tr>
                  <Td style={{ color: muted, paddingLeft: 0, verticalAlign: "top", paddingTop: 12 }}>Slot Period</Td>
                  <Td style={{ paddingTop: 8, paddingBottom: 8 }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: muted }}>
                        Start date
                        <input
                          type="date"
                          value={slotStartDate}
                          onChange={(e) => setSlotStartDate(e.target.value)}
                          style={{ ...periodInputStyle, maxWidth: 180 }}
                        />
                      </label>
                      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: muted }}>
                        Weeks
                        <select
                          value={slotWeeks}
                          onChange={(e) => setSlotWeeks(e.target.value)}
                          style={{ ...periodInputStyle, maxWidth: 100, flex: "none" }}
                        >
                          {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((w) => (
                            <option key={w} value={w}>{w}</option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <ScenarioSlotDerivedHint startDate={slotStartDate} weeks={Number(slotWeeks) || 1} />
                  </Td>
                </tr>
                <tr>
                  <Td style={{ color: muted, paddingLeft: 0 }}>TMS period</Td>
                  <Td>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <input type="date" value={tmsFrom} onChange={(e) => setTmsFrom(e.target.value)} style={periodInputStyle} />
                      <span style={{ color: muted, fontSize: 13, flexShrink: 0 }}>to</span>
                      <input type="date" value={tmsTo} onChange={(e) => setTmsTo(e.target.value)} style={periodInputStyle} />
                    </div>
                  </Td>
                </tr>
              </tbody>
            </table>

            <div style={{ marginBottom: 18, padding: "10px 12px", borderRadius: 7, background: teal2, color: ink, fontSize: 12, lineHeight: 1.45 }}>
              Associated Data will be initialized from the latest Approved archive for this Toolkit
              {archiveSeed ? <> (<span style={{ fontWeight: 600 }}>{archiveSeed}</span>)</> : null}.
              Multiple In Progress copies of the same Toolkit are allowed.
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
              <Btn variant="primary" onClick={handleConfirm}>Confirm</Btn>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SupExerciseList({ onNav, deletedExerciseCodes, onCreateExercise, onOpenInProgress, onOpenSubmission }: { onNav: (s: SupScreen) => void; deletedExerciseCodes: string[]; onCreateExercise: () => void; onOpenInProgress: (exerciseCode: string, toolkitName?: string) => void; onOpenSubmission: (exerciseCode: string) => void }) {
  const [activeTab, setActiveTab] = useState<"In Progress" | "Under Review" | "Archived">("In Progress");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [exerciseCodeFilter, setExerciseCodeFilter] = useState("");
  const [toolkitFilter, setToolkitFilter] = useState("All toolkits");
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");
  const [officialScenarioFilter, setOfficialScenarioFilter] = useState("All scenarios");
  const [reviewStageFilter, setReviewStageFilter] = useState("All stages");
  const [reviewerFilter, setReviewerFilter] = useState("All reviewers");
  const [reviewStatusFilter, setReviewStatusFilter] = useState("All statuses");
  const [submittedFrom, setSubmittedFrom] = useState("");
  const [submittedTo, setSubmittedTo] = useState("");
  const [finalStatusFilter, setFinalStatusFilter] = useState("All statuses");
  const [archivedFrom, setArchivedFrom] = useState("");
  const [archivedTo, setArchivedTo] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState<"In Progress" | "Under Review" | "Archived" | null>(null);
  const [draftCreatedFrom, setDraftCreatedFrom] = useState("");
  const [draftCreatedTo, setDraftCreatedTo] = useState("");
  const [draftOfficialScenario, setDraftOfficialScenario] = useState("All scenarios");
  const [draftReviewer, setDraftReviewer] = useState("All reviewers");
  const [draftReviewStatus, setDraftReviewStatus] = useState("All statuses");
  const [draftSubmittedFrom, setDraftSubmittedFrom] = useState("");
  const [draftSubmittedTo, setDraftSubmittedTo] = useState("");
  const [draftArchivedFrom, setDraftArchivedFrom] = useState("");
  const [draftArchivedTo, setDraftArchivedTo] = useState("");
  const [rows, setRows] = useState([
    { code: "RST-Q3-CHN-001", toolkit: "Bank Rec Manual Check", createdDate: "22 Jul 2026", createdDateValue: "2026-07-22", officialScenario: "S5", deliveryHC: "10.0", rsHC: "8.6", support: "1.3", capacityCreation: "+0.1" },
    { code: "RST-Q3-CHN-004", toolkit: "Bank Rec Manual Check", createdDate: "18 Jul 2026", createdDateValue: "2026-07-18", officialScenario: "—", deliveryHC: "—", rsHC: "—", support: "—", capacityCreation: "—" },
    { code: "RST-Q3-CHN-007", toolkit: "Bank Rec Manual Check", createdDate: "15 Jul 2026", createdDateValue: "2026-07-15", officialScenario: "S3", deliveryHC: "10.0", rsHC: "10.0", support: "1.3", capacityCreation: "-1.3" },
    { code: "RST-Q3-CHN-022", toolkit: "AP Classification Desk", createdDate: "14 Jul 2026", createdDateValue: "2026-07-14", officialScenario: "—", deliveryHC: "—", rsHC: "—", support: "—", capacityCreation: "—" },
  ]);
  const [reviewRows, setReviewRows] = useState([
    { code: "RST-Q3-CHN-009", toolkit: "Bank Rec Manual Check", createdDate: "20 Jul 2026", submittedDate: "2026-07-23", deliveryHC: "10.0", rsHC: "10.0", support: "1.3", capacityCreation: "-1.3", reviewStage: "Manager Review", reviewer: "Grace Li", aging: "1 day", status: "Pending Review", officialScenario: "S3" },
    { code: "RST-Q3-CHN-011", toolkit: "Bank Rec Manual Check", createdDate: "18 Jul 2026", submittedDate: "2026-07-21", deliveryHC: "10.1", rsHC: "8.5", support: "1.3", capacityCreation: "+0.3", reviewStage: "Center Delivery Head Review", reviewer: "Ramesh Kumar", aging: "3 days", status: "Pending Review", officialScenario: "S4" },
    { code: "RST-Q3-CHN-014", toolkit: "Bank Rec Manual Check", createdDate: "12 Jul 2026", submittedDate: "2026-07-18", deliveryHC: "10.0", rsHC: "8.6", support: "1.3", capacityCreation: "+0.1", reviewStage: "Local Transformation Head Review", reviewer: "Allen HE", aging: "6 days", status: "Awaiting Final Approval", officialScenario: "S5" },
    { code: "RST-Q3-CHN-001", toolkit: "Bank Rec Manual Check", createdDate: "16 Jul 2026", submittedDate: "2026-07-22", deliveryHC: "10.0", rsHC: "8.6", support: "1.3", capacityCreation: "+0.1", reviewStage: "Manager Review", reviewer: "Grace Li", aging: "2 days", status: "Pending Review", officialScenario: "S5" },
    { code: "RST-Q3-CHN-018", toolkit: "Booking Amendment Desk", createdDate: "19 Jul 2026", submittedDate: "2026-07-21", deliveryHC: "18.5", rsHC: "16.5", support: "1.2", capacityCreation: "-1.2", reviewStage: "Manager Review", reviewer: "Grace Li", aging: "3 days", status: "Pending Review", officialScenario: "S2" },
  ]);
  const [archivedRows] = useState([
    { code: "RST-Q2-CHN-003", toolkit: "Bank Rec Manual Check", createdDate: "2026-04-08", submittedDate: "2026-05-12", archivedDate: "2026-05-19", deliveryHC: "10.1", rsHC: "8.5", support: "1.3", capacityCreation: "+0.3", finalStatus: "Approved", reviewDuration: "7 days" },
    { code: "RST-Q2-CHN-009", toolkit: "Bank Rec Manual Check", createdDate: "2026-04-22", submittedDate: "2026-05-28", archivedDate: "2026-06-04", deliveryHC: "10.0", rsHC: "10.0", support: "1.3", capacityCreation: "-1.3", finalStatus: "Rejected", reviewDuration: "7 days" },
    { code: "RST-Q1-CHN-015", toolkit: "AP Classification Desk", createdDate: "2026-01-16", submittedDate: "2026-02-10", archivedDate: "2026-02-14", deliveryHC: "14.83", rsHC: "13.00", support: "6.20", capacityCreation: "-4.37", finalStatus: "Approved", reviewDuration: "4 days" },
  ]);
  const toolkitOptions = ["All toolkits", ...Object.keys(toolkitMeta)];
  const matchesToolkit = (toolkit: string) => toolkitFilter === "All toolkits" || toolkit === toolkitFilter;
  const visibleRows = rows.filter((row) =>
    !deletedExerciseCodes.includes(row.code) &&
    matchesToolkit(row.toolkit) &&
    row.code.toLowerCase().includes(exerciseCodeFilter.trim().toLowerCase()) &&
    (!createdFrom || row.createdDateValue >= createdFrom) &&
    (!createdTo || row.createdDateValue <= createdTo) &&
    (officialScenarioFilter === "All scenarios" || (officialScenarioFilter === "Assigned" ? row.officialScenario !== "—" : row.officialScenario === "—"))
  );
  const visibleReviewRows = reviewRows.filter((row) =>
    matchesToolkit(row.toolkit) &&
    row.code.toLowerCase().includes(exerciseCodeFilter.trim().toLowerCase()) &&
    (reviewStageFilter === "All stages" || row.reviewStage === reviewStageFilter) &&
    (reviewerFilter === "All reviewers" || row.reviewer === reviewerFilter) &&
    (reviewStatusFilter === "All statuses" || row.status === reviewStatusFilter) &&
    (!submittedFrom || row.submittedDate >= submittedFrom) &&
    (!submittedTo || row.submittedDate <= submittedTo)
  );
  const visibleArchivedRows = archivedRows.filter((row) =>
    matchesToolkit(row.toolkit) &&
    row.code.toLowerCase().includes(exerciseCodeFilter.trim().toLowerCase()) &&
    (finalStatusFilter === "All statuses" || row.finalStatus === finalStatusFilter) &&
    (!archivedFrom || row.archivedDate >= archivedFrom) &&
    (!archivedTo || row.archivedDate <= archivedTo)
  );
  const currentFilteredRows =
    activeTab === "In Progress" ? visibleRows
      : activeTab === "Under Review" ? visibleReviewRows
        : visibleArchivedRows;
  const safePage = Math.min(page, Math.max(1, Math.ceil(currentFilteredRows.length / pageSize) || 1));
  const pagedRows = <T,>(rows: T[]) => rows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const pagedInProgressRows = pagedRows(visibleRows);
  const pagedReviewRows = pagedRows(visibleReviewRows);
  const pagedArchivedRows = pagedRows(visibleArchivedRows);
  const withdrawReview = (row: typeof reviewRows[number]) => {
    setReviewRows((current) => current.filter((item) => item.code !== row.code));
    setRows((current) => [
      {
        code: row.code,
        toolkit: row.toolkit,
        createdDate: "16 Jul 2026",
        createdDateValue: "2026-07-16",
        officialScenario: row.officialScenario,
        deliveryHC: row.deliveryHC,
        rsHC: row.rsHC,
        support: row.support,
        capacityCreation: row.capacityCreation,
      },
      ...current,
    ]);
    setActiveTab("In Progress");
    setExerciseCodeFilter("");
    setPage(1);
    toast.success(`${row.code} withdrawn and returned to In Progress.`);
  };
  const controlStyle: React.CSSProperties = { height: 36, boxSizing: "border-box", border: `1px solid ${line}`, borderRadius: 7, padding: "0 10px", fontFamily: "inherit", fontSize: 13, color: ink, background: "#fff" };
  const advancedCount = activeTab === "In Progress"
    ? Number(Boolean(createdFrom || createdTo)) + Number(officialScenarioFilter !== "All scenarios")
    : activeTab === "Under Review"
      ? Number(Boolean(submittedFrom || submittedTo)) + Number(reviewerFilter !== "All reviewers") + Number(reviewStatusFilter !== "All statuses")
      : Number(Boolean(archivedFrom || archivedTo));
  const toggleAdvanced = () => {
    if (advancedOpen !== activeTab) {
      if (activeTab === "In Progress") {
        setDraftCreatedFrom(createdFrom); setDraftCreatedTo(createdTo); setDraftOfficialScenario(officialScenarioFilter);
      } else if (activeTab === "Under Review") {
        setDraftSubmittedFrom(submittedFrom); setDraftSubmittedTo(submittedTo); setDraftReviewer(reviewerFilter); setDraftReviewStatus(reviewStatusFilter);
      } else {
        setDraftArchivedFrom(archivedFrom); setDraftArchivedTo(archivedTo);
      }
      setAdvancedOpen(activeTab);
    } else {
      setAdvancedOpen(null);
    }
  };
  const clearAdvancedDrafts = () => {
    if (activeTab === "In Progress") {
      setDraftCreatedFrom(""); setDraftCreatedTo(""); setDraftOfficialScenario("All scenarios");
    } else if (activeTab === "Under Review") {
      setDraftSubmittedFrom(""); setDraftSubmittedTo(""); setDraftReviewer("All reviewers"); setDraftReviewStatus("All statuses");
    } else {
      setDraftArchivedFrom(""); setDraftArchivedTo("");
    }
  };
  const applyAdvanced = () => {
    if (activeTab === "In Progress") {
      setCreatedFrom(draftCreatedFrom); setCreatedTo(draftCreatedTo); setOfficialScenarioFilter(draftOfficialScenario);
    } else if (activeTab === "Under Review") {
      setSubmittedFrom(draftSubmittedFrom); setSubmittedTo(draftSubmittedTo); setReviewerFilter(draftReviewer); setReviewStatusFilter(draftReviewStatus);
    } else {
      setArchivedFrom(draftArchivedFrom); setArchivedTo(draftArchivedTo);
    }
    setPage(1);
    setAdvancedOpen(null);
  };
  const clearCurrentFilters = () => {
    setExerciseCodeFilter("");
    setToolkitFilter("All toolkits");
    if (activeTab === "In Progress") {
      setCreatedFrom(""); setCreatedTo(""); setOfficialScenarioFilter("All scenarios");
    } else if (activeTab === "Under Review") {
      setReviewStageFilter("All stages"); setReviewerFilter("All reviewers"); setReviewStatusFilter("All statuses"); setSubmittedFrom(""); setSubmittedTo("");
    } else {
      setFinalStatusFilter("All statuses"); setArchivedFrom(""); setArchivedTo("");
    }
    setPage(1);
    setAdvancedOpen(null);
  };
  const currentResultCount = currentFilteredRows.length;
  const hasCurrentFilters = Boolean(exerciseCodeFilter || toolkitFilter !== "All toolkits" || advancedCount || (activeTab === "Under Review" && reviewStageFilter !== "All stages") || (activeTab === "Archived" && finalStatusFilter !== "All statuses"));
  const toolkitFilterField = (
    <F label="Toolkit">
      <select
        value={toolkitFilter}
        onChange={(e) => { setToolkitFilter(e.target.value); setPage(1); }}
        style={{ ...controlStyle, width: 240 }}
      >
        {toolkitOptions.map((option) => <option key={option}>{option}</option>)}
      </select>
    </F>
  );

  return (
    <>
      <PageHead right={<Btn variant="primary" onClick={onCreateExercise}>Create New Exercise</Btn>} />
      <Panel>
        <div style={{ display: "flex", borderBottom: `1px solid ${line}`, marginBottom: 14 }}>
          {(["In Progress", "Under Review", "Archived"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); setExerciseCodeFilter(""); setAdvancedOpen(null); setPage(1); }}
              style={{
                border: "none",
                borderBottom: activeTab === tab ? `2px solid ${teal}` : "2px solid transparent",
                background: "transparent",
                color: activeTab === tab ? teal : muted,
                fontFamily: "inherit",
                fontSize: 13,
                fontWeight: activeTab === tab ? 700 : 400,
                padding: "9px 14px",
                cursor: "pointer",
              }}
            >
              {tab}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ color: muted, fontSize: 12 }}>{currentResultCount} records</span>
          {hasCurrentFilters && <button onClick={clearCurrentFilters} style={{ border: "none", background: "transparent", color: teal, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Clear All</button>}
        </div>

        {activeTab === "In Progress" && (
          <>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
              <F label="Exercise Code">
                <input value={exerciseCodeFilter} onChange={(e) => { setExerciseCodeFilter(e.target.value); setPage(1); }} placeholder="Search exercise code" style={{ ...controlStyle, width: 220 }} />
              </F>
              {toolkitFilterField}
              <Btn onClick={toggleAdvanced} style={{ height: 36, minHeight: 36 }}><Filter size={14} />More Filters{advancedCount ? ` (${advancedCount})` : ""}</Btn>
            </div>
            {advancedOpen === "In Progress" && <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, marginBottom: 12, border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
              <F label="Created Date From"><input type="date" value={draftCreatedFrom} onChange={(e) => setDraftCreatedFrom(e.target.value)} style={{ ...controlStyle, width: 180 }} /></F>
              <F label="Created Date To"><input type="date" value={draftCreatedTo} onChange={(e) => setDraftCreatedTo(e.target.value)} style={{ ...controlStyle, width: 180 }} /></F>
              <F label="Official Scenario"><select value={draftOfficialScenario} onChange={(e) => setDraftOfficialScenario(e.target.value)} style={{ ...controlStyle, width: 170 }}>{["All scenarios", "Assigned", "Not assigned"].map((option) => <option key={option}>{option}</option>)}</select></F>
              <Btn onClick={clearAdvancedDrafts} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
              <Btn variant="primary" onClick={applyAdvanced} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
            </div>}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 980, fontSize: 12 }}>
                <thead><tr><Th>Exercise code</Th><Th>Toolkit</Th><Th>Delivery HC</Th><Th>Right Sizing HC</Th><Th>Production Support</Th><Th>Capacity Creation</Th><Th>Created Date</Th><Th>Action</Th></tr></thead>
                <tbody>
                  {pagedInProgressRows.length ? pagedInProgressRows.map((row) => {
                    const hc = exerciseHcDisplay(row, true);
                    return (
                      <tr key={row.code}>
                        <Td style={{ fontWeight: 600 }}>{row.code}</Td>
                        <Td>{row.toolkit}</Td>
                        <Td>{hc.deliveryHC}</Td>
                        <Td>{hc.rsHC}</Td>
                        <Td>{hc.support}</Td>
                        <Td><CapCreationCell value={hc.capacityCreation} /></Td>
                        <Td>{row.createdDate}</Td>
                        <Td>
                          <div style={{ display: "flex", gap: 6 }}>
                            <Btn onClick={() => onOpenInProgress(row.code, row.toolkit)}>Open</Btn>
                          </div>
                        </Td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan={8} style={{ padding: 18, textAlign: "center", color: muted }}>No exercises found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <VolumePager
              total={visibleRows.length}
              label="exercises"
              page={safePage}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            />
          </>
        )}

        {activeTab === "Under Review" && (
          <>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
              <F label="Exercise Code">
                <input value={exerciseCodeFilter} onChange={(e) => { setExerciseCodeFilter(e.target.value); setPage(1); }} placeholder="Search exercise code" style={{ ...controlStyle, width: 220 }} />
              </F>
              {toolkitFilterField}
              <F label="Review Stage">
                <select value={reviewStageFilter} onChange={(e) => { setReviewStageFilter(e.target.value); setPage(1); }} style={{ ...controlStyle, width: 260 }}>
                  {["All stages", "Manager Review", "Center Delivery Head Review", "Local Transformation Head Review"].map((option) => <option key={option}>{option}</option>)}
                </select>
              </F>
              <Btn onClick={toggleAdvanced} style={{ height: 36, minHeight: 36 }}><Filter size={14} />More Filters{advancedCount ? ` (${advancedCount})` : ""}</Btn>
            </div>
            {advancedOpen === "Under Review" && <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, marginBottom: 12, border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
              <F label="Current Reviewer"><select value={draftReviewer} onChange={(e) => setDraftReviewer(e.target.value)} style={{ ...controlStyle, width: 180 }}>{["All reviewers", "Grace Li", "Ramesh Kumar", "Allen HE"].map((option) => <option key={option}>{option}</option>)}</select></F>
              <F label="Submitted Date From"><input type="date" value={draftSubmittedFrom} onChange={(e) => setDraftSubmittedFrom(e.target.value)} style={{ ...controlStyle, width: 180 }} /></F>
              <F label="Submitted Date To"><input type="date" value={draftSubmittedTo} onChange={(e) => setDraftSubmittedTo(e.target.value)} style={{ ...controlStyle, width: 180 }} /></F>
              <F label="Status"><select value={draftReviewStatus} onChange={(e) => setDraftReviewStatus(e.target.value)} style={{ ...controlStyle, width: 210 }}>{["All statuses", "Pending Review", "Awaiting Final Approval"].map((option) => <option key={option}>{option}</option>)}</select></F>
              <Btn onClick={clearAdvancedDrafts} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
              <Btn variant="primary" onClick={applyAdvanced} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
            </div>}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1180, fontSize: 12 }}>
                <thead><tr><Th>Exercise code</Th><Th>Toolkit</Th><Th>Delivery HC</Th><Th>Right Sizing HC</Th><Th>Production Support</Th><Th>Capacity Creation</Th><Th>Created Date</Th><Th>Submitted Date</Th><Th>Review Stage</Th><Th>Current Reviewer</Th><Th>Aging</Th><Th>Action</Th></tr></thead>
                <tbody>
                  {pagedReviewRows.length ? pagedReviewRows.map((row) => (
                    <tr key={row.code}>
                      <Td style={{ fontWeight: 600 }}>{row.code}</Td>
                      <Td>{row.toolkit}</Td>
                      <Td>{row.deliveryHC}</Td>
                      <Td>{row.rsHC}</Td>
                      <Td>{row.support}</Td>
                      <Td><CapCreationCell value={row.capacityCreation} /></Td>
                      <Td>{row.createdDate}</Td>
                      <Td>{row.submittedDate}</Td>
                      <Td>{row.reviewStage}</Td>
                      <Td>{row.reviewer}</Td>
                      <Td>{row.aging}</Td>
                      <Td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <Btn onClick={() => onOpenSubmission(row.code)}>Open</Btn>
                        </div>
                      </Td>
                    </tr>
                  )) : (
                    <tr><td colSpan={12} style={{ padding: 18, textAlign: "center", color: muted }}>No records under review found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <VolumePager
              total={visibleReviewRows.length}
              label="exercises"
              page={safePage}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            />
          </>
        )}

        {activeTab === "Archived" && (
          <>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
              <F label="Exercise Code">
                <input value={exerciseCodeFilter} onChange={(e) => { setExerciseCodeFilter(e.target.value); setPage(1); }} placeholder="Search exercise code" style={{ ...controlStyle, width: 220 }} />
              </F>
              {toolkitFilterField}
              <F label="Final Status">
                <select value={finalStatusFilter} onChange={(e) => { setFinalStatusFilter(e.target.value); setPage(1); }} style={{ ...controlStyle, width: 170 }}>
                  {["All statuses", "Approved", "Rejected"].map((option) => <option key={option}>{option}</option>)}
                </select>
              </F>
              <Btn onClick={toggleAdvanced} style={{ height: 36, minHeight: 36 }}><Filter size={14} />More Filters{advancedCount ? ` (${advancedCount})` : ""}</Btn>
            </div>
            {advancedOpen === "Archived" && <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, marginBottom: 12, border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
              <F label="Archived Date From"><input type="date" value={draftArchivedFrom} onChange={(e) => setDraftArchivedFrom(e.target.value)} style={{ ...controlStyle, width: 180 }} /></F>
              <F label="Archived Date To"><input type="date" value={draftArchivedTo} onChange={(e) => setDraftArchivedTo(e.target.value)} style={{ ...controlStyle, width: 180 }} /></F>
              <Btn onClick={clearAdvancedDrafts} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
              <Btn variant="primary" onClick={applyAdvanced} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
            </div>}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1180, fontSize: 12 }}>
                <thead><tr><Th>Exercise code</Th><Th>Toolkit</Th><Th>Delivery HC</Th><Th>Right Sizing HC</Th><Th>Production Support</Th><Th>Capacity Creation</Th><Th>Created Date</Th><Th>Submitted Date</Th><Th>Archived Date</Th><Th>Final Status</Th><Th>Review Duration</Th><Th>Action</Th></tr></thead>
                <tbody>
                  {pagedArchivedRows.length ? pagedArchivedRows.map((row) => (
                    <tr key={row.code}>
                      <Td style={{ fontWeight: 600 }}>{row.code}</Td>
                      <Td>{row.toolkit}</Td>
                      <Td>{row.deliveryHC}</Td>
                      <Td>{row.rsHC}</Td>
                      <Td>{row.support}</Td>
                      <Td><CapCreationCell value={row.capacityCreation} /></Td>
                      <Td>{row.createdDate}</Td>
                      <Td>{row.submittedDate}</Td>
                      <Td>{row.archivedDate}</Td>
                      <Td><Status v={row.finalStatus === "Approved" ? "good" : "bad"}>{row.finalStatus}</Status></Td>
                      <Td>{row.reviewDuration}</Td>
                      <Td><div style={{ display: "flex", gap: 6 }}><Btn onClick={() => onOpenSubmission(row.code)}>Open</Btn></div></Td>
                    </tr>
                  )) : (
                    <tr><td colSpan={12} style={{ padding: 18, textAlign: "center", color: muted }}>No archived exercises found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <VolumePager
              total={visibleArchivedRows.length}
              label="exercises"
              page={safePage}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            />
          </>
        )}
      </Panel>
    </>
  );
}

function SubmittedSlotResult() {
  return (
    <Panel style={{ marginBottom: 0 }}>
      <PanelH3>Slot Simulation Result</PanelH3>
      <Grid cols="4" style={{ marginBottom: 18 }}>
        <Metric label="TAT on period" value={<span style={{ color: bad }}>28.82%</span>} hint="Target 90%" />
        <Metric label="Actual vs theoretical" value="109%" hint="Capacity exists, timing fails" />
        <Metric label="Shift setup" value="1" hint="09:00, 9 hours" />
        <Metric label="Applicability" value="On" hint="Business-hours SLA <= 8h" />
      </Grid>
      <div style={{ paddingTop: 18, borderTop: `1px solid ${line}` }}>
        <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700 }}>Per-Shift FTE Available vs Theoretical FTE Needed</h4>
        <div style={{ height: 220, border: `1px solid ${line}`, borderRadius: 8, background: "#fff", position: "relative", overflow: "hidden" }}>
          <svg style={{ position: "absolute", inset: 12 }} viewBox="0 0 1000 196" preserveAspectRatio="none" aria-label="Submitted slot simulation result">
            <g stroke="#e4e8ec" strokeWidth="1">
              {[16, 56, 96, 136, 176].map((y) => <line key={y} x1="0" y1={y} x2="1000" y2={y} />)}
            </g>
            {[
              [24, 90, 54, 90], [78, 90, 54, 90], [150, 90, 54, 90], [204, 90, 54, 90],
              [352, 90, 54, 90], [406, 40, 26, 136], [432, 90, 54, 90],
              [552, 90, 54, 90], [606, 40, 26, 136], [632, 90, 54, 90],
              [752, 90, 54, 90], [806, 40, 26, 136], [832, 90, 54, 90], [930, 90, 54, 90],
            ].map(([x, y, w, h], index) => (
              <rect key={index} x={x} y={y} width={w} height={h} fill={index % 2 === 1 ? "#eec7eb" : "#bceaf5"} opacity=".85" />
            ))}
            <polyline points="0,6 120,6 240,6 360,6 480,6 600,6 720,6 840,6 920,7 1000,7" fill="none" stroke="#0b4e25" strokeWidth="3" />
            <polyline points="10,172 34,68 72,110 92,178 166,150 184,32 236,116 258,180 350,180 398,78 442,84 488,180 568,98 608,36 668,110 688,180 772,82 812,36 872,116 892,180 950,160 1000,136" fill="none" stroke={ink} strokeWidth="1.5" strokeDasharray="3 3" />
          </svg>
        </div>
        <div style={{ display: "flex", gap: 14, marginTop: 10, flexWrap: "wrap" }}>
          {[{ c: "#bceaf5", l: "Shift 1 FTE" }, { c: "#eec7eb", l: "Shift 2 FTE" }, { c: ink, l: "Theoretical FTE" }, { c: "#0b4e25", l: "Cumulative daily TAT" }].map((item) => (
            <span key={item.l} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: muted }}>
              <span style={{ width: 18, height: 8, borderRadius: 2, background: item.c, display: "inline-block" }} />{item.l}
            </span>
          ))}
        </div>
      </div>
    </Panel>
  );
}

function ExerciseSnapshotDialog({
  open,
  onOpenChange,
  toolkit,
  exerciseNo,
  officialScenarioId = "S5",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  toolkit: string;
  exerciseNo: string;
  officialScenarioId?: string;
}) {
  const [view, setView] = useState<"exercise" | "scenario">("exercise");
  const [scenarioId, setScenarioId] = useState(officialScenarioId);

  useEffect(() => {
    if (!open) return;
    setView("exercise");
    setScenarioId(officialScenarioId);
  }, [open, officialScenarioId]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.42)", zIndex: 310 }} />
        <Dialog.Content style={{ position: "fixed", top: "2.5vh", left: "50%", transform: "translateX(-50%)", background: bg, borderRadius: 10, boxShadow: "0 12px 48px rgba(0,0,0,.22)", width: 1240, maxWidth: "97vw", height: "95vh", zIndex: 311, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ padding: "18px 24px 14px", borderBottom: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <div>
              <Dialog.Title style={{ margin: "0 0 3px", fontSize: 17, fontWeight: 700, color: ink }}>
                {view === "exercise" ? "Exercise Snapshot" : `Scenario Snapshot · ${scenarioId}`}
              </Dialog.Title>
              <Dialog.Description style={{ margin: 0, fontSize: 12, color: muted }}>
                Submission snapshot · read-only · {exerciseNo}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 22, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
          </div>
          <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
            {view === "exercise" ? (
              <SupExerciseInfo
                toolkit={toolkit}
                exerciseNo={exerciseNo}
                submitted
                variant="snapshot"
                onOpenScenario={(id) => {
                  setScenarioId(id);
                  setView("scenario");
                }}
              />
            ) : (
              <ReadOnlyScenarioDetails
                embed
                toolkit={toolkit}
                exerciseNo={exerciseNo}
                scenarioId={scenarioId}
                onBack={() => setView("exercise")}
              />
            )}
          </div>
          <div style={{ padding: "12px 18px", borderTop: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "flex-end" }}>
            <Dialog.Close asChild><Btn>Close</Btn></Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SubmittedExerciseDetails({
  mode = "supervisor",
  exerciseNo = "RST-Q3-CHN-011",
  onBack,
}: {
  mode?: "supervisor" | "approver";
  exerciseNo?: string;
  onBack: () => void;
}) {
  const isApprover = mode === "approver";
  const demo = getSubmissionDemo(exerciseNo);
  const [pageTab, setPageTab] = useState<"exercise" | "approval">("exercise");
  const [dataTab, setDataTab] = useState<"team" | "tms" | "support" | "calendar" | "volume">("team");
  const [simulationTab, setSimulationTab] = useState<"sizing" | "slot">("sizing");
  const [toolkitInfoOpen, setToolkitInfoOpen] = useState(false);
  const [associatedViewOpen, setAssociatedViewOpen] = useState(false);
  const [exerciseSnapshotOpen, setExerciseSnapshotOpen] = useState(false);
  const submittedExerciseNo = demo.exerciseNo;
  const submittedScenarioId = demo.scenarioId;
  const submittedToolkit = demo.toolkit;
  const submittedMedian = scenarioMedianSnapshot(submittedScenarioId);
  const [submittedSupportFiles, setSubmittedSupportFiles] = useState<SupportFileItem[]>(submittedMedian.supportFiles);

  useEffect(() => {
    setPageTab("exercise");
    setDataTab("team");
    setSubmittedSupportFiles(scenarioMedianSnapshot(demo.scenarioId).supportFiles);
  }, [demo.exerciseNo, demo.scenarioId]);
  const readonlyTabs = [
    { id: "team", label: "Team Setup" },
    { id: "tms", label: "TMS" },
    { id: "support", label: "Production Support" },
    { id: "calendar", label: "Calendar" },
    { id: "volume", label: "Volume Input" },
  ] as const;
  const tabButton = (active: boolean): React.CSSProperties => ({
    border: "none",
    borderBottom: active ? `2px solid ${teal}` : "2px solid transparent",
    background: "transparent",
    color: active ? teal : muted,
    fontFamily: "inherit",
    fontSize: 13,
    fontWeight: active ? 700 : 400,
    padding: "9px 14px",
    cursor: "pointer",
  });

  return (
    <>
      <PageHead
        left={<Btn variant="link" onClick={onBack}>{isApprover ? "← Back to Approval Queue" : "← Back to Under Review"}</Btn>}
        right={
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {!isApprover && <Btn onClick={() => setExerciseSnapshotOpen(true)}>View Exercise Snapshot</Btn>}
            {isApprover && <Btn>Download Summary</Btn>}
          </div>
        }
      />

      <div style={{ display: "flex", borderBottom: `1px solid ${line}`, marginBottom: 14 }}>
        <button onClick={() => setPageTab("exercise")} style={{ ...tabButton(pageTab === "exercise"), fontSize: 13, padding: "10px 18px" }}>Submitted Exercise</button>
        <button onClick={() => setPageTab("approval")} style={{ ...tabButton(pageTab === "approval"), fontSize: 13, padding: "10px 18px" }}>Approval</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 14, alignItems: "start" }}>
        {pageTab === "exercise" && (
        <Panel style={{ marginBottom: 0 }}>
          <PanelH3>Official Scenario Package</PanelH3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <tbody>
              {[
                ["Exercise", submittedExerciseNo],
                ["Official Scenario", submittedScenarioId],
                ["Toolkit", (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                    {submittedToolkit}
                    <button
                      onClick={() => setToolkitInfoOpen(true)}
                      title="View toolkit info"
                      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", border: "none", background: "transparent", color: teal, padding: 2, cursor: "pointer" }}
                    >
                      <Info size={14} />
                    </button>
                  </span>
                )],
                ["Sizing Month", "Jul 2026"],
                ["Month train", deriveSizingWindows("2026-07").monthTrain],
                ["Month forecast", deriveSizingWindows("2026-07").monthForecast],
                ["Daily train", deriveSizingWindows("2026-07").dailyTrain],
                ["Daily forecast", deriveSizingWindows("2026-07").dailyForecast],
                ["Slot Period", deriveSlotPeriodLabel("2026-07-01", 4)],
                ["TMS period", "01 Jan-30 Jun 2026"],
                ["Actual size", "10.0"],
                ["SLA Turntime", "8 business hours"],
                ["SLA Target %", "90%"],
                ["Shift Setup", "1 shift"],
                ["Median Cycle Time", medianSnapshotDisplay(submittedMedian)],
                ["Median source", <Status v={submittedMedian.source === "manual" ? "warn" : "good"}>{submittedMedian.source === "manual" ? "Manual" : "System-calculated"}</Status>],
                ["Production support", "1.3"],
                ["Right size HC", demo.rsHC],
                ["Capacity Creation", <span style={{ color: demo.capacityCreation.startsWith("-") ? bad : good, fontWeight: 700 }}>{demo.capacityCreation}</span>],
              ].map(([key, value], index) => (
                <tr key={index}><Td style={{ color: muted, width: 210 }}>{key}</Td><Td>{value}</Td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
        )}
        {pageTab === "approval" && (
        <Panel style={{ marginBottom: 0 }}>
          <PanelH3>Approval Step</PanelH3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <tbody>
              {[
                ["Current step", demo.reviewStage],
                ["Current reviewer", demo.reviewer],
                ["Previous step", demo.previousStep],
                ["Submitted by", demo.submittedBy],
                ["Submitted on", demo.submittedOn],
              ].map(([key, value], index) => (
                <tr key={index}><Td style={{ color: muted }}>{key}</Td><Td>{value}</Td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
        )}
      </div>

      {pageTab === "exercise" && (
      <Panel style={{ marginTop: 14 }}>
        <PanelH3>Shared KPI Line Allocation</PanelH3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr><Th>Carrier</Th><Th>GBS Site</Th><Th>Shared KPI Line</Th><Th>Delivery HC</Th><Th>Right Sizing HC</Th><Th>Capacity Creation</Th></tr></thead>
          <tbody>
            {[
              ["CMA CGM", "Mumbai-2", "Australia", "16.55", "9.30", "+6.04"],
              ["CMA CGM", "Chennai-1", "Australia", "2.27", "1.28", "+0.83"],
              ["ANL", "Mumbai-2", "Australia", "1.59", "0.89", "+0.59"],
            ].map((row) => (
              <tr key={`${row[0]}-${row[1]}`}>{row.map((cell, index) => <Td key={index} style={index === 5 ? { color: good, fontWeight: 700 } : undefined}>{cell}</Td>)}</tr>
            ))}
          </tbody>
        </table>
      </Panel>
      )}

      {pageTab === "approval" && (
      <>
      {isApprover && (
      <Panel style={{ marginTop: 14, marginBottom: 0 }}>
        <PanelH3>Decision Comment</PanelH3>
        <FieldGrid cols={2}>
          <F label="Decision"><Select options={["Approve", "Return for clarification"]} /></F>
          <F label="Next owner">
            <div style={{ fontSize: 13, color: ink, padding: "8px 0", lineHeight: 1.4 }}>
              HO Transformation Team notification after validation
            </div>
          </F>
        </FieldGrid>
        <div style={{ marginTop: 12 }}>
          <FieldLabel>Approver comment</FieldLabel>
          <Textarea placeholder="Add comment. Required if returning the submission." />
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
          <Btn variant="primary">Approve Submission</Btn>
          <Btn variant="danger">Return To Supervisor</Btn>
        </div>
      </Panel>
      )}

      <Panel style={{ marginTop: 14 }}>
        <PanelH3>Approval List</PanelH3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr><Th>Step</Th><Th>Approver Role</Th><Th>Approver</Th><Th>Decision</Th><Th>Started On</Th><Th>Completed On</Th><Th>Comments</Th><Th>Status</Th></tr></thead>
          <tbody>
            <tr><Td>1</Td><Td>Manager</Td><Td>Grace Li</Td><Td>Approved</Td><Td>18 Jul 2026 09:20</Td><Td>18 Jul 2026 16:10</Td><Td>Team inputs and official scenario confirmed.</Td><Td><Status v="good">Completed</Status></Td></tr>
            <tr><Td>2</Td><Td>Center Delivery Head</Td><Td>Ramesh Kumar</Td><Td>Approved</Td><Td>18 Jul 2026 16:10</Td><Td>19 Jul 2026 14:35</Td><Td>Capacity and SLA evidence validated.</Td><Td><Status v="good">Completed</Status></Td></tr>
            <tr><Td>3</Td><Td>Local Transformation Head</Td><Td>Allen HE</Td><Td>Pending</Td><Td>19 Jul 2026 14:35</Td><Td>—</Td><Td>Awaiting decision.</Td><Td><Status v="warn">In progress</Status></Td></tr>
          </tbody>
        </table>
      </Panel>
      </>
      )}

      {pageTab === "exercise" && (
      <Panel style={{ marginTop: 14 }}>
        <PanelH3>Associated Data</PanelH3>
        <div style={{ display: "flex", borderBottom: `1px solid ${line}`, overflowX: "auto", marginBottom: 14 }}>
          {readonlyTabs.map((tab) => (
            <button key={tab.id} onClick={() => setDataTab(tab.id)} style={tabButton(dataTab === tab.id)}>{tab.label}</button>
          ))}
        </div>
        {!(dataTab === "tms" && submittedMedian.source === "manual") && (
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
            <Btn onClick={() => setAssociatedViewOpen(true)}>View</Btn>
          </div>
        )}
        {dataTab === "team" && (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th>Baseline Output</Th><Th>Value</Th><Th>Source</Th></tr></thead>
            <tbody><tr><Td>Daily capacity / agent</Td><Td>182</Td><Td>Submitted baseline inputs</Td></tr><tr><Td>Working days</Td><Td>248</Td><Td>Calendar snapshot</Td></tr></tbody>
          </table>
        )}
        {dataTab === "tms" && (
          <ScenarioTMSTabContent
            readOnly
            source={submittedMedian.source}
            manualMedian={submittedMedian.manualMedian}
            reason={submittedMedian.reason}
            supportFiles={submittedSupportFiles}
            onFilesChange={setSubmittedSupportFiles}
            radioName="submitted-exercise-tms-source"
          />
        )}
        {dataTab === "support" && (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th>Category</Th><Th>Activity</Th><Th>Frequency</Th><Th>Hours / year</Th><Th>FTE</Th><Th>Comments</Th></tr></thead>
            <tbody><tr><Td>Quality Control</Td><Td>Case audit</Td><Td>Weekly</Td><Td>832</Td><Td>0.51</Td><Td>Rotational QA sampling</Td></tr><tr><Td>Reporting</Td><Td>SKPI pack</Td><Td>Monthly</Td><Td>144</Td><Td>0.09</Td><Td>Leadership review preparation</Td></tr></tbody>
          </table>
        )}
        {dataTab === "calendar" && <ScenarioAssociatedCalendarSummary />}
        {dataTab === "volume" && (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th>Time Granularity</Th><Th>Period</Th><Th>Volume</Th></tr></thead>
            <tbody><tr><Td>Month</Td><Td>Jul-Sep 2026</Td><Td>159,900</Td></tr><tr><Td>Daily</Td><Td>01 Jul-30 Sep 2026</Td><Td>159,900</Td></tr><tr><Td>Slot</Td><Td>01 Jul-30 Sep 2026</Td><Td>159,900</Td></tr></tbody>
          </table>
        )}
      </Panel>
      )}

      {pageTab === "exercise" && (
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 3fr) minmax(240px, 1fr)", gap: 14, marginTop: 14, alignItems: "start" }}>
        <Panel style={{ marginBottom: 0, minWidth: 0 }}>
          <PanelH3>Forecast &amp; Simulation</PanelH3>
          <div style={{ display: "flex", borderBottom: `1px solid ${line}`, marginBottom: 14 }}>
            <button onClick={() => setSimulationTab("sizing")} style={tabButton(simulationTab === "sizing")}>Sizing Simulation</button>
            <button onClick={() => setSimulationTab("slot")} style={tabButton(simulationTab === "slot")}>Slot Simulation</button>
          </div>
          {simulationTab === "sizing" ? <SizingSimulationCharts /> : <SubmittedSlotResult />}
        </Panel>
        <Panel style={{ marginBottom: 0 }}>
          <PanelH3>Results</PanelH3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <tbody>
              <tr><Td>Actual size</Td><Td>10.0</Td></tr>
              <tr><Td>SLA Turntime</Td><Td>8 business hours</Td></tr>
              <tr><Td>SLA Target %</Td><Td>90%</Td></tr>
              <tr><Td>Shift Setup</Td><Td>1 shift</Td></tr>
              <tr><Td>Median Cycle Time</Td><Td>{medianSnapshotDisplay(submittedMedian)}</Td></tr>
              <tr><Td>Median source</Td><Td>{submittedMedian.source === "manual" ? "Manual" : "System-calculated"}</Td></tr>
              <tr><Td>Production support</Td><Td>1.3</Td></tr>
              <tr><Td>Right size HC</Td><Td>{demo.rsHC}</Td></tr>
              <tr><Td>Capacity Creation</Td><Td><span style={{ color: demo.capacityCreation.startsWith("-") ? bad : good, fontWeight: 700 }}>{demo.capacityCreation}</span></Td></tr>
            </tbody>
          </table>
        </Panel>
      </div>
      )}

      <Dialog.Root open={associatedViewOpen} onOpenChange={setAssociatedViewOpen}>
        <Dialog.Portal>
          <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.42)", zIndex: 300 }} />
          <Dialog.Content style={{ position: "fixed", top: "4vh", left: "50%", transform: "translateX(-50%)", background: bg, borderRadius: 10, boxShadow: "0 12px 48px rgba(0,0,0,.22)", width: 1180, maxWidth: "94vw", height: "92vh", zIndex: 301, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div style={{ padding: "18px 22px 14px", borderBottom: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <Dialog.Title style={{ margin: "0 0 3px", fontSize: 17, fontWeight: 700, color: ink }}>
                  {readonlyTabs.find((tab) => tab.id === dataTab)?.label}
                </Dialog.Title>
                <Dialog.Description style={{ margin: 0, fontSize: 12, color: muted }}>Read-only data snapshot captured with this submission.</Dialog.Description>
              </div>
              <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 22, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
            </div>
            <div style={{ flex: 1, overflow: "auto", padding: 18 }}>
              {dataTab === "team" && <SupSetup toolkit={submittedToolkit} onToolkitChange={() => {}} hidePageActions readOnly />}
              {dataTab === "tms" && <SupTMS toolkit={submittedToolkit} hidePageActions readOnly />}
              {dataTab === "support" && <SupSupport toolkit={submittedToolkit} onToolkitChange={() => {}} hidePageActions readOnly />}
              {dataTab === "calendar" && <SupCalendar toolkit={submittedToolkit} hidePageActions readOnly />}
              {dataTab === "volume" && <SupVolume toolkit={submittedToolkit} hidePageActions readOnly />}
            </div>
            <div style={{ padding: "12px 18px", borderTop: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "flex-end" }}>
              <Dialog.Close asChild><Btn>Close</Btn></Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <ToolkitInfoDialog
        open={toolkitInfoOpen}
        onOpenChange={setToolkitInfoOpen}
        toolkit={submittedToolkit}
        zIndex={300}
      />

      <ExerciseSnapshotDialog
        open={exerciseSnapshotOpen}
        onOpenChange={setExerciseSnapshotOpen}
        toolkit={submittedToolkit}
        exerciseNo={submittedExerciseNo}
        officialScenarioId={submittedScenarioId}
      />
    </>
  );
}

function ReadOnlyScenarioAssociatedData({
  zIndex = 300,
  scenarioId,
  toolkit = "",
}: {
  zIndex?: number;
  scenarioId?: string;
  toolkit?: string;
}) {
  const [tab, setTab] = useState<"team" | "tms" | "support" | "calendar" | "volume">("team");
  const [viewOpen, setViewOpen] = useState(false);
  const medianSnapshot = scenarioMedianSnapshot(scenarioId);
  const [supportFiles, setSupportFiles] = useState<SupportFileItem[]>(medianSnapshot.supportFiles);
  useEffect(() => {
    setSupportFiles(scenarioMedianSnapshot(scenarioId).supportFiles);
  }, [scenarioId]);
  const tabs = [
    { id: "team", label: "Team Setup" },
    { id: "tms", label: "TMS" },
    { id: "support", label: "Production Support" },
    { id: "calendar", label: "Calendar" },
    { id: "volume", label: "Volume Input" },
  ] as const;
  const tabStyle = (active: boolean): React.CSSProperties => ({
    border: "none", borderBottom: active ? `2px solid ${teal}` : "2px solid transparent",
    background: "transparent", color: active ? teal : muted, padding: "9px 14px",
    fontFamily: "inherit", fontSize: 13, fontWeight: active ? 700 : 400, cursor: "pointer",
  });

  return (
    <>
      <Panel style={{ marginTop: 14 }}>
        <PanelH3>Associated Data</PanelH3>
        <div style={{ display: "flex", borderBottom: `1px solid ${line}`, marginBottom: 14, overflowX: "auto" }}>
          {tabs.map((item) => <button key={item.id} onClick={() => setTab(item.id)} style={tabStyle(tab === item.id)}>{item.label}</button>)}
        </div>
        {!(tab === "tms" && medianSnapshot.source === "manual") && (
          <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
            <Btn onClick={() => setViewOpen(true)}>View</Btn>
          </div>
        )}
        {tab === "team" && <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr><Th>Baseline Output</Th><Th>Value</Th><Th>Source</Th></tr></thead><tbody><tr><Td>Daily capacity / agent</Td><Td>182</Td><Td>Submitted baseline inputs</Td></tr><tr><Td>Working days</Td><Td>248</Td><Td>Calendar snapshot</Td></tr></tbody></table>}
        {tab === "tms" && (
          <ScenarioTMSTabContent
            readOnly
            source={medianSnapshot.source}
            manualMedian={medianSnapshot.manualMedian}
            reason={medianSnapshot.reason}
            supportFiles={supportFiles}
            onFilesChange={setSupportFiles}
            radioName={`readonly-scenario-tms-${scenarioId ?? "default"}`}
          />
        )}
        {tab === "support" && <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr><Th>Summary</Th><Th>Value</Th><Th>Source</Th></tr></thead><tbody><tr><Td>Total support FTE</Td><Td>1.30</Td><Td>Submitted workload registry</Td></tr></tbody></table>}
        {tab === "calendar" && <ScenarioAssociatedCalendarSummary />}
        {tab === "volume" && <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr><Th>Time Granularity</Th><Th>Period</Th><Th>Volume</Th></tr></thead><tbody><tr><Td>Month</Td><Td>Jul-Sep 2026</Td><Td>159,900</Td></tr><tr><Td>Daily</Td><Td>01 Jul-30 Sep 2026</Td><Td>159,900</Td></tr><tr><Td>Slot</Td><Td>01 Jul-30 Sep 2026</Td><Td>159,900</Td></tr></tbody></table>}
      </Panel>

      <Dialog.Root open={viewOpen} onOpenChange={setViewOpen}>
        <Dialog.Portal>
          <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.42)", zIndex }} />
          <Dialog.Content style={{ position: "fixed", top: "4vh", left: "50%", transform: "translateX(-50%)", width: 1180, maxWidth: "94vw", height: "92vh", background: bg, borderRadius: 10, boxShadow: "0 12px 48px rgba(0,0,0,.22)", zIndex: zIndex + 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <div style={{ padding: "18px 22px 14px", borderBottom: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div><Dialog.Title style={{ margin: "0 0 3px", fontSize: 17, color: ink }}>{tab === "tms" ? "Embedded TMS" : tabs.find((item) => item.id === tab)?.label}</Dialog.Title><Dialog.Description style={{ margin: 0, fontSize: 12, color: muted }}>Read-only data snapshot captured with this scenario.</Dialog.Description></div>
              <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 22, cursor: "pointer", color: muted }}>×</button></Dialog.Close>
            </div>
            <div style={{ flex: 1, overflow: "auto", padding: 18 }}>
              {tab === "team" && <SupSetup toolkit={toolkit} onToolkitChange={() => {}} hidePageActions readOnly />}
              {tab === "tms" && <SupTMS toolkit={toolkit} hidePageActions readOnly />}
              {tab === "support" && <SupSupport toolkit={toolkit} onToolkitChange={() => {}} hidePageActions readOnly />}
              {tab === "calendar" && <SupCalendar toolkit={toolkit} hidePageActions readOnly />}
              {tab === "volume" && <SupVolume toolkit={toolkit} hidePageActions readOnly />}
            </div>
            <div style={{ padding: "12px 18px", borderTop: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "flex-end" }}><Dialog.Close asChild><Btn>Close</Btn></Dialog.Close></div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function ReadOnlyScenarioDetails({
  onNav,
  onBack,
  toolkit,
  scenarioId,
  exerciseNo = "RST-Q3-CHN-001",
  embed = false,
}: {
  onNav?: (screen: SupScreen) => void;
  onBack?: () => void;
  toolkit: string;
  scenarioId: string;
  exerciseNo?: string;
  embed?: boolean;
}) {
  const [toolkitInfoOpen, setToolkitInfoOpen] = useState(false);
  const [simulationTab, setSimulationTab] = useState<"sizing" | "slot">("sizing");
  const scenario = SCENARIO_ROWS.find((row) => row.id === scenarioId) ?? SCENARIO_ROWS[0];
  const medianSnap = scenarioMedianSnapshot(scenarioId);
  const medianCycleTime = medianSnapshotDisplay(medianSnap);
  const handleBack = () => {
    if (onBack) onBack();
    else onNav?.("exercise-info");
  };

  return (
    <>
      {!embed && <PageHead left={<Btn variant="link" onClick={handleBack}>← Back to Exercise</Btn>} />}
      {embed && (
        <div style={{ marginBottom: 14 }}>
          <Btn variant="link" onClick={handleBack}>← Back to Exercise</Btn>
        </div>
      )}
      <Panel>
        <PanelH3>Scenario Info</PanelH3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <tbody>
            <tr><Td style={{ color: muted, width: "24%" }}>Toolkit</Td><Td><span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontWeight: 600 }}>{toolkit || scenario.toolkit}<button onClick={() => setToolkitInfoOpen(true)} title="Toolkit info" style={{ display:"inline-flex", border:"none", background:"transparent", color:teal, cursor:"pointer", padding:2 }}><Info size={14}/></button></span></Td></tr>
            <tr><Td style={{ color: muted }}>Exercise No</Td><Td>{exerciseNo}</Td></tr>
            <tr><Td style={{ color: muted }}>Scenario No.</Td><Td>{scenario.id}</Td></tr>
          </tbody>
        </table>
        <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 7, background: bg, border: `1px solid ${line}`, fontSize: 12, color: muted, lineHeight: 1.45 }}>
          Periods and Associated Data are maintained on the Exercise. This view shows scenario assumptions and simulation only.
        </div>
      </Panel>
      <ToolkitInfoDialog open={toolkitInfoOpen} onOpenChange={setToolkitInfoOpen} toolkit={toolkit || scenario.toolkit} zIndex={embed ? 320 : 200} />
      <div style={{ display:"grid", gridTemplateColumns:"minmax(0,3fr) minmax(240px,1fr)", gap:14, marginTop:14, alignItems:"start" }}>
        <Panel style={{ marginBottom:0, minWidth:0 }}>
          <PanelH3>Forecast &amp; Simulation</PanelH3>
          <div style={{ display:"flex", borderBottom:`1px solid ${line}`, marginBottom:14 }}>
            <button onClick={()=>setSimulationTab("sizing")} style={{ border:"none", borderBottom:simulationTab==="sizing"?`2px solid ${teal}`:"2px solid transparent", background:"transparent", color:simulationTab==="sizing"?teal:muted, padding:"9px 14px", fontFamily:"inherit", fontWeight:simulationTab==="sizing"?700:400, cursor:"pointer" }}>Sizing Simulation</button>
            <button onClick={()=>setSimulationTab("slot")} style={{ border:"none", borderBottom:simulationTab==="slot"?`2px solid ${teal}`:"2px solid transparent", background:"transparent", color:simulationTab==="slot"?teal:muted, padding:"9px 14px", fontFamily:"inherit", fontWeight:simulationTab==="slot"?700:400, cursor:"pointer" }}>Slot Simulation</button>
          </div>
          {simulationTab==="sizing"?<SizingSimulationCharts/>:<SubmittedSlotResult/>}
        </Panel>
        <Panel style={{ marginBottom:0 }}><PanelH3>Results</PanelH3><table style={{ width:"100%", borderCollapse:"collapse", fontSize:13 }}><tbody><tr><Td>Actual size</Td><Td>10.0</Td></tr><tr><Td>SLA Turntime</Td><Td>8 business hours</Td></tr><tr><Td>SLA Target %</Td><Td>90%</Td></tr><tr><Td>Shift Setup</Td><Td>{scenario.shift}</Td></tr><tr><Td>Median Cycle Time</Td><Td>{medianCycleTime}</Td></tr><tr><Td>Median source</Td><Td>{medianSnap.source === "manual" ? "Manual" : "System-calculated"}</Td></tr><tr><Td>Production support</Td><Td>{scenario.support}</Td></tr><tr><Td>Right size HC</Td><Td>{scenario.rsHC}</Td></tr><tr><Td>Capacity Creation</Td><Td>{scenario.capCreate}</Td></tr></tbody></table></Panel>
      </div>
    </>
  );
}

type KPILine = { id: string; carrier: string; site: string; kpiLine: string; deliveryHC: string; distribution: string };

const kpiPool: KPILine[] = [
  { id: "1", carrier: "CMA CGM", site: "MUMBAI-2",   kpiLine: "AUSTRALIA",    deliveryHC: "16.55", distribution: "66.44%" },
  { id: "2", carrier: "CMA CGM", site: "CHENNAI-1",  kpiLine: "AUSTRALIA",    deliveryHC: "2.27",  distribution: "9.11%"  },
  { id: "3", carrier: "ANL",     site: "MUMBAI-2",   kpiLine: "AUSTRALIA",    deliveryHC: "1.59",  distribution: "6.38%"  },
  { id: "4", carrier: "CMA CGM", site: "MUMBAI-2",   kpiLine: "NEW ZEALAND",  deliveryHC: "3.10",  distribution: "12.44%" },
  { id: "5", carrier: "ANL",     site: "CHENNAI-1",  kpiLine: "NEW ZEALAND",  deliveryHC: "1.40",  distribution: "5.62%"  },
  { id: "6", carrier: "CMA CGM", site: "DUBAI-1",    kpiLine: "MIDDLE EAST",  deliveryHC: "8.20",  distribution: "—"      },
  { id: "7", carrier: "ANL",     site: "MANILA-1",   kpiLine: "SOUTH EAST ASIA", deliveryHC: "5.60", distribution: "—"   },
  { id: "8", carrier: "CMA CGM", site: "MANILA-1",   kpiLine: "SOUTH EAST ASIA", deliveryHC: "11.30", distribution: "—"  },
  { id: "9", carrier: "CMA CGM", site: "SHANGHAI-1", kpiLine: "NORTH ASIA",   deliveryHC: "9.80",  distribution: "—"      },
  { id:"10", carrier: "ANL",     site: "SHANGHAI-1", kpiLine: "NORTH ASIA",   deliveryHC: "3.40",  distribution: "—"      },
];

const SCENARIO_ROWS = [
  { id: "S1", toolkit: "Bank Rec Manual Check", rsHC: "10.0", support: "1.3", shift: "1 shift",  monthlySLA: <Status v="good">OK</Status>,           dailySLA: <Status v="bad">Failed</Status>,  slotSLA: <Status v="bad">Failed</Status>,  capCreate: <span style={{ color: bad,  fontWeight: 700 }}>-1.3</span>, risk: "SLA fail",            decision: <Status v="bad">Not official</Status>, pl3: "BANK RECONCILIATION", forecastPeriod: "Jul-Sep 2026", capCreationVal: "-1.3" },
  { id: "S2", toolkit: "Bank Rec Manual Check", rsHC: "16.5", support: "1.3", shift: "1 shift",  monthlySLA: <Status v="good">OK</Status>,           dailySLA: <Status v="good">OK</Status>,     slotSLA: <Status v="good">OK</Status>,     capCreate: <span style={{ color: bad,  fontWeight: 700 }}>-7.8</span>, risk: "High capacity need",  decision: <Status v="warn">Review</Status>,       pl3: "BANK RECONCILIATION", forecastPeriod: "Jul-Sep 2026", capCreationVal: "-7.8" },
  { id: "S3", toolkit: "Bank Rec Manual Check", rsHC: "10.0", support: "1.3", shift: "2 shifts", monthlySLA: <Status v="good">OK</Status>,           dailySLA: <Status v="bad">Failed</Status>,  slotSLA: <Status v="bad">Failed</Status>,  capCreate: <span style={{ color: bad,  fontWeight: 700 }}>-1.3</span>, risk: "SLA fail",            decision: <Status v="bad">Not official</Status>, pl3: "BANK RECONCILIATION", forecastPeriod: "Jul-Sep 2026", capCreationVal: "-1.3" },
  { id: "S4", toolkit: "Bank Rec Auto Exception", rsHC: "8.5",  support: "1.3", shift: "1 shift",  monthlySLA: <Status v="warn">Needs review</Status>, dailySLA: <Status v="good">OK</Status>,     slotSLA: <Status v="neutral">N/A</Status>, capCreate: <span style={{ color: good, fontWeight: 700 }}>+0.3</span>, risk: "Cycle-time outlier", decision: <Status v="good">Candidate</Status>, pl3: "BANK RECONCILIATION", forecastPeriod: "Jul-Sep 2026", capCreationVal: "+0.3" },
  { id: "S5", toolkit: "Bank Rec Manual Check", rsHC: "8.6",  support: "1.3", shift: "2 shifts", monthlySLA: <Status v="good">OK</Status>,           dailySLA: <Status v="good">OK</Status>,     slotSLA: <Status v="good">OK</Status>,     capCreate: <span style={{ color: good, fontWeight: 700 }}>+0.1</span>, risk: "TMS sample coverage", decision: <Status v="good">Candidate</Status>,    pl3: "BANK RECONCILIATION", forecastPeriod: "Jul-Sep 2026", capCreationVal: "+0.1" },
];

function SupExerciseInfo({
  onNav,
  toolkit,
  exerciseNo,
  createParams,
  submitted,
  onSubmitted,
  onDeleteExercise,
  onOpenScenario,
  onOpenSubmission,
  deletedScenarioIds = [],
  onOpenScenarioForm,
  variant = "default",
}: {
  onNav?: (s: SupScreen) => void;
  toolkit: string;
  exerciseNo: string;
  createParams?: ExerciseCreateParams;
  submitted?: boolean;
  onSubmitted?: () => void;
  onDeleteExercise?: () => void;
  onOpenScenario: (scenarioId: string) => void;
  onOpenSubmission?: () => void;
  deletedScenarioIds?: string[];
  onOpenScenarioForm?: (scenarioId: string | null) => void;
  variant?: "default" | "snapshot";
}) {
  const params = createParams ?? { ...DEFAULT_EXERCISE_CREATE_PARAMS, toolkit: toolkit || DEFAULT_EXERCISE_CREATE_PARAMS.toolkit };
  const slotPeriodLabel = deriveSlotPeriodLabel(params.slotStartDate, Number(params.slotWeeks) || 1);
  const tmsPeriodLabel = `${formatDateLabel(params.tmsFrom)} – ${formatDateLabel(params.tmsTo)}`;
  const sizingMonthLabel = formatYearMonthLabel(params.sizingMonth);
  const isSnapshot = variant === "snapshot";
  const isLocked = Boolean(submitted) || isSnapshot;
  const [toolkitInfoOpen, setToolkitInfoOpen] = useState(false);
  const [deleteExerciseOpen, setDeleteExerciseOpen] = useState(false);
  const [scenarioCount] = useState(5);
  const nextScenarioNo = `S${scenarioCount + 1}`;

  // New Scenario confirm dialog
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Scenario rows (deletable via scenario edit page)
  const [rows] = useState(SCENARIO_ROWS);
  const visibleRows = rows.filter((r) => !deletedScenarioIds.includes(r.id));

  // Save Official state
  const [selectedId, setSelectedId]   = useState<string | null>(null);
  const [officialId, setOfficialId]   = useState<string | null>(isSnapshot ? "S5" : null);
  const [officialOpen, setOfficialOpen] = useState(false);

  // Submit For Validation state
  const [submitOpen, setSubmitOpen]   = useState(false);
  const [submitRemarks, setSubmitRemarks] = useState("");

  const selectedRow = visibleRows.find((r) => r.id === selectedId) ?? null;
  const officialRow = visibleRows.find((r) => r.id === officialId) ?? null;

  const submitValidationChecks: { check: string; result: string; severity: "passed" | "warning" | "severe" }[] = [
    {
      check: "Daily total vs monthly total",
      result: "Passed",
      severity: "passed",
    },
  ];
  const hasSevereValidationFailure = submitValidationChecks.some((item) => item.severity === "severe");

  const handleSaveOfficial = () => {
    if (!selectedId) {
      toast.warning("Please select a scenario first.");
      return;
    }
    setOfficialOpen(true);
  };

  const confirmOfficial = () => {
    setOfficialId(selectedId);
    setOfficialOpen(false);
    toast.success(`${selectedId} saved as the official scenario.`);
  };

  const openSubmitDialog = () => {
    setSubmitRemarks("");
    setSubmitOpen(true);
  };

  const confirmSubmit = () => {
    if (hasSevereValidationFailure && !submitRemarks.trim()) {
      toast.warning("Remarks are required when severe validation checks fail.");
      return;
    }
    setSubmitOpen(false);
    setSubmitRemarks("");
    onSubmitted?.();
    toast.success("Submitted for validation. Awaiting Manager approval.");
    onOpenSubmission?.();
  };

  return (
    <>
      {!isSnapshot && (
        <PageHead
          left={<Btn variant="link" onClick={() => onNav?.("exercise")}>← Back to Exercise List</Btn>}
          right={
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {!isLocked && <Btn variant="danger" onClick={() => setDeleteExerciseOpen(true)}>Delete Exercise</Btn>}
              {isLocked && !isSnapshot && <Btn variant="primary" onClick={() => onOpenSubmission?.()}>Submitted Exercise Details</Btn>}
              {!isLocked && officialId && <Btn variant="primary" onClick={openSubmitDialog}>Submit For Validation</Btn>}
            </div>
          }
        />
      )}

      {/* Basic Info Panel */}
      <Panel style={{ marginBottom: 14 }}>
        <h3 style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700 }}>Exercise Info</h3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <tbody>
            <tr>
              <Td style={{ color: muted, width: "24%" }}>Toolkit</Td>
              <Td>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontWeight: 600 }}>
                  {toolkit || "—"}
                  <button onClick={() => setToolkitInfoOpen(true)} title="Toolkit info" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", border: "none", background: "transparent", color: teal, padding: 2, cursor: "pointer" }}>
                    <Info size={14} />
                  </button>
                </span>
              </Td>
            </tr>
            <tr><Td style={{ color: muted }}>Exercise No</Td><Td>{exerciseNo}</Td></tr>
            <tr><Td style={{ color: muted }}>Created</Td><Td>22 Jul 2026</Td></tr>
            <tr><Td style={{ color: muted }}>Sizing Month</Td><Td>{sizingMonthLabel}</Td></tr>
            <tr><Td style={{ color: muted }}>Slot Period</Td><Td>{slotPeriodLabel}</Td></tr>
            <tr><Td style={{ color: muted }}>TMS period</Td><Td>{tmsPeriodLabel}</Td></tr>
            {isSnapshot && (
              <tr>
                <Td style={{ color: muted }}>Snapshot</Td>
                <Td><Status v="neutral">Submission snapshot · read-only</Status></Td>
              </tr>
            )}
          </tbody>
        </table>
        {!isSnapshot && (
          <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 7, background: teal2, color: ink, fontSize: 12, lineHeight: 1.45 }}>
            Associated Data initialized from the latest Approved archive
            {archiveSeedForToolkit(params.toolkit) ? <> (<span style={{ fontWeight: 600 }}>{archiveSeedForToolkit(params.toolkit)}</span>)</> : null}
            . Edit below — all scenarios in this exercise share this baseline.
          </div>
        )}
      </Panel>

      <ToolkitInfoDialog open={toolkitInfoOpen} onOpenChange={setToolkitInfoOpen} toolkit={toolkit} zIndex={isSnapshot ? 320 : 200} />

      <ExerciseAssociatedDataPanel toolkit={params.toolkit || toolkit} readOnly={isLocked} />

      {/* Scenario Matrix */}
      <Panel style={{ marginTop: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Scenario Matrix</h3>
          {!isLocked && (
            <div style={{ display: "flex", gap: 8 }}>
              <Btn onClick={handleSaveOfficial}>Save Official Scenario</Btn>
              <Btn variant="primary" onClick={() => setConfirmOpen(true)}>New Scenario</Btn>
            </div>
          )}
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: isLocked ? 980 : 1100, fontSize: 13 }}>
            <thead>
              <tr>
                <Th style={{ textAlign: "center", width: 70 }}>Is Official</Th>
                <Th>Scenario</Th><Th>Toolkit name</Th><Th>Actual size</Th><Th>SLA Turntime</Th>
                <Th>SLA Target %</Th><Th>Shift Setup</Th><Th>Median Cycle Time</Th>
                <Th>Production support</Th><Th>Right size HC</Th><Th>Capacity Creation</Th><Th>Action</Th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((r) => {
                const isSelected = selectedId === r.id;
                const isOfficial = officialId === r.id;
                return (
                  <tr
                    key={r.id}
                    onClick={() => { if (!isLocked) setSelectedId(isSelected ? null : r.id); }}
                    style={{
                      cursor: isLocked ? "default" : "pointer",
                      background: isSelected && !isLocked ? teal2 : isOfficial ? "#fefce8" : "transparent",
                      outline: isSelected && !isLocked ? `1px solid ${teal}` : undefined,
                    }}
                  >
                    <Td style={{ textAlign: "center" }}>
                      {isOfficial && <Star size={15} fill={warn} color={warn} />}
                    </Td>
                    <Td style={{ fontWeight: 600 }}>{r.id}</Td>
                    <Td>{r.toolkit}</Td>
                    <Td>10.0</Td>
                    <Td>8 business hours</Td>
                    <Td>90%</Td>
                    <Td>{r.shift}</Td>
                    <Td>{medianSnapshotDisplay(scenarioMedianSnapshot(r.id))}</Td>
                    <Td>{r.support}</Td>
                    <Td>{r.rsHC}</Td>
                    <Td>{r.capCreate}</Td>
                    <Td>
                      {!isLocked ? (
                        <div style={{ display: "flex", gap: 6 }} onClick={(e) => e.stopPropagation()}>
                          <Btn onClick={() => { if (onOpenScenarioForm) onOpenScenarioForm(r.id); else onNav?.("scenario-form"); }}>Edit</Btn>
                        </div>
                      ) : (
                        <div onClick={(e) => e.stopPropagation()}>
                          <Btn onClick={() => onOpenScenario(r.id)}>Open</Btn>
                        </div>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!isLocked && !selectedId && (
          <div style={{ marginTop: 10, fontSize: 12, color: muted }}>
            Click a row to select a scenario before saving as official.
          </div>
        )}
      </Panel>

      {!isSnapshot && (
        <>
          {/* New Scenario dialog */}
          <Dialog.Root open={confirmOpen} onOpenChange={setConfirmOpen}>
            <Dialog.Portal>
              <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 200 }} />
              <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 420, maxWidth: "90vw", zIndex: 201, overflow: "hidden" }}>
                <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Dialog.Title style={{ margin: 0, fontSize: 15, fontWeight: 700, color: ink }}>Create New Scenario</Dialog.Title>
                  <Dialog.Description style={{ display: "none" }}>Confirm creation of a new scenario.</Dialog.Description>
                  <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
                </div>
                <div style={{ padding: "20px 24px" }}>
                  <p style={{ margin: "0 0 16px", fontSize: 13, color: muted }}>A new scenario will be created with the following identity. You can adjust assumptions on the next page.</p>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 20 }}>
                    <tbody>
                      {([
                        ["Toolkit",       toolkit || "—"],
                        ["Exercise NO",      exerciseNo],
                        ["Scenario NO",  nextScenarioNo],
                      ] as [string, string][]).map(([label, val]) => (
                        <tr key={label} style={{ borderBottom: `1px solid ${line}` }}>
                          <td style={{ padding: "8px 0", color: muted, width: "40%" }}>{label}</td>
                          <td style={{ padding: "8px 0", color: ink, fontWeight: 600 }}>{val}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
                    <Btn variant="primary" onClick={() => { setConfirmOpen(false); if (onOpenScenarioForm) onOpenScenarioForm(null); else onNav?.("scenario-form"); }}>Confirm</Btn>
                  </div>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          {/* Save Official Scenario confirmation dialog */}
          <Dialog.Root open={officialOpen} onOpenChange={setOfficialOpen}>
            <Dialog.Portal>
              <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 200 }} />
              <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 520, maxWidth: "92vw", zIndex: 201, overflow: "hidden" }}>
                <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <Dialog.Title style={{ margin: "0 0 3px", fontSize: 15, fontWeight: 700, color: ink }}>Save Official Scenario</Dialog.Title>
                    <div style={{ fontSize: 12, color: muted }}>Review the package below and confirm to mark this as the official scenario.</div>
                  </div>
                  <Dialog.Description style={{ display: "none" }}>Confirm saving the selected scenario as official.</Dialog.Description>
                  <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
                </div>
                <div style={{ padding: "20px 24px 24px" }}>
                  {selectedRow && (
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 20 }}>
                      <tbody>
                        {([
                          ["Scenario", selectedRow.id],
                          ["Toolkit name", selectedRow.toolkit],
                          ["Actual size", "10.0"],
                          ["SLA Turntime", "8 business hours"],
                          ["SLA Target %", "90%"],
                          ["Shift Setup", selectedRow.shift],
                          ["Median Cycle Time", selectedRow.id === "S5" ? "142s" : selectedRow.id === "S4" ? "146s" : selectedRow.id === "S3" ? "155s" : selectedRow.id === "S2" ? "141s" : "168s"],
                          ["Production support", selectedRow.support],
                          ["Right size HC", selectedRow.rsHC],
                          ["Capacity Creation", selectedRow.capCreationVal],
                        ] as [string, string][]).map(([k, v]) => (
                          <tr key={k} style={{ borderBottom: `1px solid ${line}` }}>
                            <td style={{ padding: "9px 0", color: muted, width: "44%", fontSize: 13 }}>{k}</td>
                            <td style={{ padding: "9px 0", color: ink, fontWeight: k === "Scenario" ? 700 : 400, fontSize: 13 }}>{v}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
                    <Btn variant="primary" onClick={confirmOfficial}>Confirm as Official</Btn>
                  </div>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          {/* Submit For Validation confirmation dialog */}
          <Dialog.Root open={submitOpen} onOpenChange={(open) => { setSubmitOpen(open); if (!open) setSubmitRemarks(""); }}>
            <Dialog.Portal>
              <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 200 }} />
              <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 720, maxWidth: "94vw", maxHeight: "90vh", zIndex: 201, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <Dialog.Title style={{ margin: "0 0 3px", fontSize: 15, fontWeight: 700, color: ink }}>Submit For Validation</Dialog.Title>
                    <div style={{ fontSize: 12, color: muted }}>System checks run before lock. Failed severe checks require remarks.</div>
                  </div>
                  <Dialog.Description style={{ display: "none" }}>Review validation checks and confirm submission.</Dialog.Description>
                  <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
                </div>
                <div style={{ padding: "20px 24px 24px", overflow: "auto", flex: 1 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 18 }}>
                    <tbody>
                      {([
                        ["Next step",    "Manager Review"],
                        ["Current owner", "Grace Li"],
                        ["Notification", "HO Transformation Team after validation"],
                      ] as [string, string][]).map(([k, v]) => (
                        <tr key={k} style={{ borderBottom: `1px solid ${line}` }}>
                          <td style={{ padding: "9px 0", color: muted, width: "36%", fontSize: 13 }}>{k}</td>
                          <td style={{ padding: "9px 0", color: ink, fontSize: 13 }}>{v}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div style={{ marginBottom: 6, fontSize: 13, fontWeight: 700, color: ink }}>Pre-submit Validation</div>
                  <div style={{ marginBottom: 14, fontSize: 12, color: muted }}>
                    {hasSevereValidationFailure
                      ? "One or more severe checks failed. Add remarks before confirming."
                      : "All severe checks passed. Remarks are optional."}
                  </div>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 18 }}>
                    <thead>
                      <tr>
                        <Th>Check</Th>
                        <Th>Result</Th>
                        <Th style={{ width: 100 }}>Severity</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {submitValidationChecks.map((item) => (
                        <tr key={item.check}>
                          <Td>{item.check}</Td>
                          <Td style={{ fontWeight: 600, color: item.severity === "passed" ? good : item.severity === "severe" ? bad : warn }}>
                            {item.result}
                          </Td>
                          <Td>
                            <Status v={item.severity === "passed" ? "good" : item.severity === "severe" ? "bad" : "warn"}>
                              {item.severity === "passed" ? "Passed" : item.severity === "severe" ? "Severe" : "Warning"}
                            </Status>
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div style={{ marginBottom: 6 }}>
                    <FieldLabel>
                      Submission remarks{hasSevereValidationFailure ? " *" : ""}
                    </FieldLabel>
                    <div style={{ fontSize: 12, color: muted, marginBottom: 6 }}>
                      {hasSevereValidationFailure
                        ? "Required. Explain why you submit despite failed checks. Visible to approvers."
                        : "Optional. Visible to approvers."}
                    </div>
                    <textarea
                      value={submitRemarks}
                      onChange={(e) => setSubmitRemarks(e.target.value)}
                      placeholder={hasSevereValidationFailure
                        ? "Describe the data issue and mitigation / follow-up plan."
                        : "Add any notes for the approver (optional)."}
                      style={{
                        width: "100%",
                        minHeight: 88,
                        boxSizing: "border-box",
                        border: `1px solid ${hasSevereValidationFailure && !submitRemarks.trim() ? bad : line}`,
                        borderRadius: 6,
                        padding: "8px 10px",
                        fontFamily: "inherit",
                        fontSize: 13,
                        color: ink,
                        resize: "vertical",
                      }}
                    />
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
                    <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
                    <Btn
                      variant="primary"
                      onClick={confirmSubmit}
                      style={hasSevereValidationFailure && !submitRemarks.trim() ? { opacity: 0.55, cursor: "not-allowed" } : undefined}
                    >
                      Confirm Submission
                    </Btn>
                  </div>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          <Dialog.Root open={deleteExerciseOpen} onOpenChange={setDeleteExerciseOpen}>
            <Dialog.Portal>
              <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 200 }} />
              <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 470, maxWidth: "90vw", zIndex: 201, overflow: "hidden" }}>
                <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Dialog.Title style={{ margin: 0, fontSize: 16, fontWeight: 700, color: ink }}>Delete Exercise</Dialog.Title>
                  <Dialog.Description style={{ display: "none" }}>Confirm permanent deletion of this exercise.</Dialog.Description>
                  <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
                </div>
                <div style={{ padding: "18px 24px 24px" }}>
                  <p style={{ margin: "0 0 14px", color: bad, fontSize: 13, fontWeight: 600 }}>This action cannot be undone. All scenarios and unsubmitted data associated with this exercise will be deleted.</p>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 18 }}>
                    <tbody>
                      <tr><Td style={{ color: muted, width: "42%" }}>Exercise Code</Td><Td style={{ fontWeight: 600 }}>{exerciseNo}</Td></tr>
                      <tr><Td style={{ color: muted }}>Toolkit</Td><Td>{toolkit || "—"}</Td></tr>
                      <tr><Td style={{ color: muted }}>Scenario Count</Td><Td>{scenarioCount}</Td></tr>
                    </tbody>
                  </table>
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
                    <Btn variant="danger" onClick={() => { setDeleteExerciseOpen(false); onDeleteExercise?.(); toast.success(`${exerciseNo} deleted.`); }}>Delete Exercise</Btn>
                  </div>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </>
      )}
    </>
  );
}

type AssociatedDataTab = "team" | "tms" | "support" | "calendar" | "volume";
type AssociatedDataEditor = "team" | "tms" | "support" | "calendar" | "volume";
type MedianSourceMode = "system" | "manual";
type SupportFileItem = { id: string; name: string; size: string; progress: number; status: "uploading" | "done" };

function SupportFilesUploadDialog({
  open,
  onOpenChange,
  files,
  onFilesChange,
  readOnly = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  files: SupportFileItem[];
  onFilesChange: React.Dispatch<React.SetStateAction<SupportFileItem[]>>;
  readOnly?: boolean;
}) {
  const addFile = () => {
    const id = String(Date.now());
    onFilesChange((prev) => [
      ...prev,
      {
        id,
        name: `timing-evidence-${prev.length + 1}.pdf`,
        size: "180 KB",
        progress: 35,
        status: "uploading",
      },
    ]);
    window.setTimeout(() => {
      onFilesChange((prev) => prev.map((file) => (
        file.id === id ? { ...file, progress: 100, status: "done" as const } : file
      )));
    }, 700);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.42)", zIndex: 420 }} />
        <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 12px 48px rgba(0,0,0,.22)", width: 640, maxWidth: "92vw", maxHeight: "80vh", zIndex: 421, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ padding: "18px 22px 14px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <Dialog.Title style={{ margin: "0 0 3px", fontSize: 16, fontWeight: 700, color: ink }}>Support files</Dialog.Title>
              <Dialog.Description style={{ margin: 0, fontSize: 12, color: muted }}>
                Upload evidence for the manual median. Files are locked with the scenario on submission.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 22, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
          </div>
          <div style={{ flex: 1, overflow: "auto", padding: 18 }}>
            {!readOnly && (
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
                <Btn variant="primary" onClick={addFile}>Add file</Btn>
              </div>
            )}
            {files.length === 0 ? (
              <div style={{ border: `1px dashed ${line}`, borderRadius: 8, padding: 20, textAlign: "center", color: muted, fontSize: 13 }}>
                No support files yet. Click Add file to upload evidence.
              </div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead><tr><Th>File name</Th><Th>Size</Th><Th>Progress</Th><Th>Status</Th><Th>Action</Th></tr></thead>
                <tbody>
                  {files.map((file) => (
                    <tr key={file.id}>
                      <Td style={{ fontWeight: 600 }}>{file.name}</Td>
                      <Td>{file.size}</Td>
                      <Td style={{ minWidth: 140 }}>
                        <div style={{ height: 6, borderRadius: 999, background: "#e8eef2", overflow: "hidden" }}>
                          <div style={{ width: `${file.progress}%`, height: "100%", background: file.status === "done" ? good : teal }} />
                        </div>
                        <div style={{ fontSize: 11, color: muted, marginTop: 4 }}>{file.progress}%</div>
                      </Td>
                      <Td><Status v={file.status === "done" ? "good" : "warn"}>{file.status === "done" ? "Uploaded" : "Uploading"}</Status></Td>
                      <Td>
                        {readOnly
                          ? <Btn>Download</Btn>
                          : <Btn onClick={() => onFilesChange((prev) => prev.filter((item) => item.id !== file.id))}>Remove</Btn>}
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div style={{ padding: "12px 18px", borderTop: `1px solid ${line}`, display: "flex", justifyContent: "flex-end" }}>
            <Dialog.Close asChild><Btn variant="primary">Done</Btn></Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ScenarioTMSMedianSourceBlock({
  source,
  onSourceChange,
  manualMedian,
  onManualMedianChange,
  reason,
  onReasonChange,
  supportFiles,
  onOpenSupportFiles,
  readOnly = false,
  radioName = "median-cycle-time-source",
}: {
  source: MedianSourceMode;
  onSourceChange?: (source: MedianSourceMode) => void;
  manualMedian: string;
  onManualMedianChange?: (value: string) => void;
  reason: string;
  onReasonChange?: (value: string) => void;
  supportFiles: SupportFileItem[];
  onOpenSupportFiles: () => void;
  readOnly?: boolean;
  radioName?: string;
}) {
  const controlStyle: React.CSSProperties = {
    width: "100%", height: 36, boxSizing: "border-box", border: `1px solid ${line}`, borderRadius: 6,
    padding: "0 9px", fontSize: 13, fontFamily: "inherit", color: ink, background: "#fff",
  };
  const uploadedCount = supportFiles.filter((file) => file.status === "done").length;
  const sourceLabel = source === "manual" ? "Manual median input" : "System-calculated median";

  if (readOnly) {
    return (
      <div style={{ marginBottom: source === "system" ? 16 : 0 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <tbody>
            <tr>
              <Td style={{ color: muted, width: "32%" }}>Median source</Td>
              <Td style={{ fontWeight: 600 }}>{sourceLabel}</Td>
            </tr>
            {source === "manual" && (
              <>
                <tr>
                  <Td style={{ color: muted }}>Manual median cycle time</Td>
                  <Td>{manualMedian.trim() ? `${manualMedian.trim()}s` : "—"}</Td>
                </tr>
                <tr>
                  <Td style={{ color: muted, verticalAlign: "top" }}>Reason for override</Td>
                  <Td style={{ whiteSpace: "pre-wrap" }}>{reason.trim() || "—"}</Td>
                </tr>
                <tr>
                  <Td style={{ color: muted }}>Support files</Td>
                  <Td>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <span>
                        {uploadedCount > 0
                          ? `${uploadedCount} file${uploadedCount > 1 ? "s" : ""} uploaded`
                          : "No files uploaded"}
                      </span>
                      <Btn onClick={onOpenSupportFiles}>View files</Btn>
                    </span>
                  </Td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div style={{ marginBottom: source === "system" ? 16 : 0 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: source === "manual" ? 16 : 0 }}>
        {([
          { value: "system" as const, label: "System-calculated median", hint: "Use TMS sessions median and review metrics / control chart below." },
          { value: "manual" as const, label: "Manual median input", hint: "Enter a median override and upload support files as approval evidence." },
        ]).map((option) => (
          <label
            key={option.value}
            style={{
              display: "flex", gap: 10, alignItems: "flex-start", padding: "12px 14px",
              border: `1px solid ${source === option.value ? teal : line}`,
              borderRadius: 8, background: source === option.value ? teal2 : "#fff",
              cursor: "pointer",
            }}
          >
            <input
              type="radio"
              name={radioName}
              checked={source === option.value}
              onChange={() => onSourceChange?.(option.value)}
              style={{ marginTop: 3 }}
            />
            <span>
              <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: ink }}>{option.label}</span>
              <span style={{ display: "block", fontSize: 12, color: muted, marginTop: 3 }}>{option.hint}</span>
            </span>
          </label>
        ))}
      </div>

      {source === "manual" && (
        <div style={{ display: "grid", gap: 14 }}>
          <F label="Manual median cycle time (seconds)">
            <input
              value={manualMedian}
              onChange={(e) => onManualMedianChange?.(e.target.value)}
              placeholder="e.g. 155"
              style={controlStyle}
            />
          </F>
          <div>
            <FieldLabel>Reason for override</FieldLabel>
            <textarea
              value={reason}
              onChange={(e) => onReasonChange?.(e.target.value)}
              placeholder="Explain why the system median is not used for this scenario."
              style={{
                width: "100%", border: `1px solid ${line}`, borderRadius: 6, padding: "8px 9px",
                fontFamily: "inherit", fontSize: 13, color: ink, background: "#fff",
                minHeight: 72, resize: "vertical", boxSizing: "border-box",
              }}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>Support files</div>
              <div style={{ fontSize: 12, color: muted, marginTop: 2 }}>
                Required for manual median. {uploadedCount > 0 ? `${uploadedCount} file${uploadedCount > 1 ? "s" : ""} uploaded.` : "No files uploaded yet."}
              </div>
            </div>
            <Btn onClick={onOpenSupportFiles}>Upload file</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

/** Shared TMS Associated Data tab: source radio + system metrics/chart or manual fields. */
function ScenarioTMSTabContent({
  source,
  onSourceChange,
  manualMedian,
  onManualMedianChange,
  reason,
  onReasonChange,
  supportFiles,
  onFilesChange,
  readOnly = false,
  toolkit,
  onEdit,
  radioName = "median-cycle-time-source",
}: {
  source: MedianSourceMode;
  onSourceChange?: (source: MedianSourceMode) => void;
  manualMedian: string;
  onManualMedianChange?: (value: string) => void;
  reason: string;
  onReasonChange?: (value: string) => void;
  supportFiles: SupportFileItem[];
  onFilesChange: React.Dispatch<React.SetStateAction<SupportFileItem[]>>;
  readOnly?: boolean;
  toolkit?: string;
  onEdit?: () => void;
  radioName?: string;
}) {
  const [supportFilesOpen, setSupportFilesOpen] = useState(false);

  return (
    <>
      <ScenarioTMSMedianSourceBlock
        source={source}
        onSourceChange={onSourceChange}
        manualMedian={manualMedian}
        onManualMedianChange={onManualMedianChange}
        reason={reason}
        onReasonChange={onReasonChange}
        supportFiles={supportFiles}
        onOpenSupportFiles={() => setSupportFilesOpen(true)}
        readOnly={readOnly}
        radioName={radioName}
      />
      {source === "system" && (
        <AssociatedTMSData toolkit={toolkit} onEdit={readOnly ? undefined : onEdit} embedded={readOnly} />
      )}
      <SupportFilesUploadDialog
        open={supportFilesOpen}
        onOpenChange={setSupportFilesOpen}
        files={supportFiles}
        onFilesChange={onFilesChange}
        readOnly={readOnly}
      />
    </>
  );
}

function ExerciseAssociatedDataPanel({ toolkit, readOnly = false }: { toolkit: string; readOnly?: boolean }) {
  const [associatedTab, setAssociatedTab] = useState<AssociatedDataTab>("team");
  const [associatedEditor, setAssociatedEditor] = useState<AssociatedDataEditor | null>(null);
  const [medianSource, setMedianSource] = useState<MedianSourceMode>("system");
  const [manualMedian, setManualMedian] = useState("155");
  const [medianReason, setMedianReason] = useState("");
  const [supportFiles, setSupportFiles] = useState<SupportFileItem[]>([]);
  const associatedTabs: { id: AssociatedDataTab; label: string }[] = [
    { id: "team", label: "Team Setup" },
    { id: "tms", label: "TMS" },
    { id: "support", label: "Production Support" },
    { id: "calendar", label: "Calendar" },
    { id: "volume", label: "Volume Input" },
  ];
  const tabStyle = (active: boolean): React.CSSProperties => ({
    border: "none", background: "none", cursor: "pointer", fontFamily: "inherit",
    fontSize: 13, fontWeight: active ? 700 : 400,
    color: active ? teal : muted,
    padding: "10px 18px",
    borderBottom: active ? `2px solid ${teal}` : "2px solid transparent",
    marginBottom: -1,
  });
  const supportRows = supportData[toolkit] ?? [];
  const supportFTE = supportRows.length
    ? supportRows.reduce((sum, row) => sum + (parseFloat(row[7]) || 0), 0).toFixed(2)
    : "—";

  return (
    <>
      <Panel style={{ marginBottom: 0 }}>
        <PanelH3>Associated Data</PanelH3>
        <p style={{ margin: "0 0 12px", fontSize: 12, color: muted }}>
          Shared by all scenarios in this exercise. Seeded from the last Approved archive for this Toolkit.
        </p>
        <div style={{ display: "flex", borderBottom: `1px solid ${line}`, margin: "0 -16px", padding: "0 16px", overflowX: "auto" }}>
          {associatedTabs.map((tab) => (
            <button key={tab.id} style={tabStyle(associatedTab === tab.id)} onClick={() => setAssociatedTab(tab.id)}>
              {tab.label}
            </button>
          ))}
        </div>
        <div style={{ paddingTop: 16 }}>
          {associatedTab === "team" && (
            <>
              {!readOnly && (
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                  <Btn onClick={() => setAssociatedEditor("team")}>Edit</Btn>
                </div>
              )}
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead><tr><Th>Baseline Output</Th><Th>Value</Th><Th>Source</Th></tr></thead>
                <tbody>
                  {[
                    ["Daily capacity / agent", "182", "Calculated from baseline inputs"],
                    ["Working days", "248", "Calendar and holiday adjusted"],
                  ].map((row) => <tr key={row[0]}>{row.map((cell) => <Td key={cell}>{cell}</Td>)}</tr>)}
                </tbody>
              </table>
            </>
          )}

          {associatedTab === "tms" && (
            <ScenarioTMSTabContent
              source={medianSource}
              onSourceChange={setMedianSource}
              manualMedian={manualMedian}
              onManualMedianChange={setManualMedian}
              reason={medianReason}
              onReasonChange={setMedianReason}
              supportFiles={supportFiles}
              onFilesChange={setSupportFiles}
              toolkit={toolkit}
              onEdit={readOnly ? undefined : () => setAssociatedEditor("tms")}
              radioName="exercise-median-source"
              readOnly={readOnly}
            />
          )}

          {associatedTab === "support" && (
            <>
              {!readOnly && (
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                  <Btn onClick={() => setAssociatedEditor("support")}>Edit</Btn>
                </div>
              )}
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead><tr><Th>Summary</Th><Th>Value</Th><Th>Source</Th></tr></thead>
                <tbody>
                  <tr><Td>Total support FTE</Td><Td>{supportFTE}</Td><Td>Summed from registry</Td></tr>
                </tbody>
              </table>
            </>
          )}

          {associatedTab === "calendar" && (
            <ScenarioAssociatedCalendarSummary onEdit={readOnly ? undefined : () => setAssociatedEditor("calendar")} />
          )}

          {associatedTab === "volume" && (
            <>
              {!readOnly && (
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
                  <Btn onClick={() => setAssociatedEditor("volume")}>Edit</Btn>
                </div>
              )}
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead><tr><Th>Time Granularity</Th><Th>Period</Th><Th>Volume</Th></tr></thead>
                <tbody>
                  {[
                    ["Month", "Jul–Oct 2026", "221,300"],
                    ["Daily", "09–12 Mar 2026", "32,185"],
                    ["Slot", "09 Mar 2026, 09:00–11:00", "4,373"],
                  ].map((row) => (
                    <tr key={row[0]}>{row.map((cell) => <Td key={cell}>{cell}</Td>)}</tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </Panel>
      {!readOnly && <AssociatedDataEditorDialog editor={associatedEditor} toolkit={toolkit} onClose={() => setAssociatedEditor(null)} />}
    </>
  );
}

function AssociatedDataEditorDialog({ editor, toolkit, onClose }: {
  editor: AssociatedDataEditor | null;
  toolkit: string;
  onClose: () => void;
}) {
  const titles: Record<AssociatedDataEditor, string> = {
    team: "Team Setup",
    tms: "Embedded TMS",
    support: "Production Support",
    calendar: "Calendar And Holidays",
    volume: "Volume Input",
  };
  const title = editor ? titles[editor] : "";

  const saveAndClose = () => {
    toast.success(`${title} saved.`);
    onClose();
  };

  return (
    <Dialog.Root open={editor !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.42)", zIndex: 300 }} />
        <Dialog.Content style={{ position: "fixed", top: "4vh", left: "50%", transform: "translateX(-50%)", background: bg, borderRadius: 10, boxShadow: "0 12px 48px rgba(0,0,0,.22)", width: 1180, maxWidth: "94vw", height: "92vh", zIndex: 301, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ padding: "18px 22px 14px", borderBottom: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <Dialog.Title style={{ margin: "0 0 3px", fontSize: 17, fontWeight: 700, color: ink }}>{title}</Dialog.Title>
              <Dialog.Description style={{ margin: 0, fontSize: 12, color: muted }}>
                {editor === "volume" ? "View and maintain the associated volume input data." : "Edit the exercise Associated Data, then save your changes."}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 22, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
          </div>
          <div style={{ flex: 1, overflow: "auto", padding: 18 }}>
            {editor === "team" && <SupSetup toolkit={toolkit} onToolkitChange={() => {}} hidePageActions />}
            {editor === "tms" && <SupTMS toolkit={toolkit} hidePageActions />}
            {editor === "support" && <SupSupport toolkit={toolkit} onToolkitChange={() => {}} hidePageActions />}
            {editor === "calendar" && <SupCalendar toolkit={toolkit} hidePageActions />}
            {editor === "volume" && <SupVolume toolkit={toolkit} hidePageActions />}
          </div>
          <div style={{ padding: "12px 18px", borderTop: `1px solid ${line}`, background: "#fff", display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Dialog.Close asChild><Btn>{editor === "volume" ? "Close" : "Cancel"}</Btn></Dialog.Close>
            {editor !== "volume" && <Btn variant="primary" onClick={saveAndClose}>Save</Btn>}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SizingSimulationCharts() {
  const chartBox: React.CSSProperties = {
    height: 220,
    border: `1px solid ${line}`,
    borderRadius: 8,
    background: "#fff",
    position: "relative",
    overflow: "hidden",
  };
  const legend = (items: { color: string; label: string; line?: boolean }[]) => (
    <div style={{ display: "flex", gap: 16, marginTop: 10, flexWrap: "wrap" }}>
      {items.map((item) => (
        <span key={item.label} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: muted }}>
          <span style={{ width: 18, height: item.line ? 3 : 8, borderRadius: 2, background: item.color, display: "inline-block" }} />
          {item.label}
        </span>
      ))}
    </div>
  );

  return (
    <Panel>
      <PanelH3>Sizing Simulation Result</PanelH3>
      <section>
        <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700 }}>Monthly Volume vs Overtime</h4>
        <div style={chartBox}>
          <svg style={{ position: "absolute", inset: "12px 16px 16px" }} viewBox="0 0 1000 196" preserveAspectRatio="none" aria-label="Monthly volume and overtime chart">
            <g stroke="#e4e8ec" strokeWidth="1">
              {[24, 68, 112, 156].map((y) => <line key={y} x1="0" y1={y} x2="1000" y2={y} />)}
            </g>
            <line x1="48" y1="58" x2="970" y2="58" stroke={ink} strokeDasharray="6 5" strokeWidth="2" />
            <line x1="48" y1="102" x2="970" y2="102" stroke={good} strokeWidth="3" />
            {[
              { x: 110, y: 134, h: 32, c: good },
              { x: 270, y: 88, h: 78, c: good },
              { x: 430, y: 120, h: 46, c: bad },
              { x: 590, y: 139, h: 27, c: bad },
              { x: 750, y: 88, h: 78, c: bad },
              { x: 910, y: 104, h: 62, c: bad },
            ].map((bar, i) => <rect key={i} x={bar.x} y={bar.y} width="28" height={bar.h} rx="4" fill={bar.c} />)}
            <polyline points="60,103 220,82 380,56 540,143 700,104 860,105 960,112" fill="none" stroke={ink} strokeWidth="3" />
            {[[60, 103], [220, 82], [380, 56], [540, 143], [700, 104], [860, 105], [960, 112]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" fill={ink} />)}
          </svg>
        </div>
        {legend([
          { color: bad, label: "Overcapacity" },
          { color: good, label: "Weekday overtime" },
          { color: ink, label: "Volume", line: true },
        ])}
      </section>

      <section style={{ marginTop: 20, paddingTop: 18, borderTop: `1px solid ${line}` }}>
        <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700 }}>Daily Volume vs Backlog Aging - Full Period</h4>
        <div style={chartBox}>
          <svg style={{ position: "absolute", inset: "12px 16px 16px" }} viewBox="0 0 1000 196" preserveAspectRatio="none" aria-label="Daily volume and backlog aging chart">
            <g stroke="#e4e8ec" strokeWidth="1">
              {[24, 68, 112, 156].map((y) => <line key={y} x1="0" y1={y} x2="1000" y2={y} />)}
            </g>
            <line x1="48" y1="158" x2="970" y2="158" stroke={ink} strokeDasharray="6 5" strokeWidth="2" />
            {[
              { x: 85, y: 96, h: 72, c: ink }, { x: 205, y: 36, h: 132, c: ink },
              { x: 325, y: 138, h: 30, c: ink }, { x: 445, y: 48, h: 120, c: "#c9ced4" },
              { x: 565, y: 72, h: 96, c: "#c9ced4" }, { x: 685, y: 36, h: 132, c: "#c9ced4" },
              { x: 805, y: 58, h: 110, c: "#c9ced4" }, { x: 925, y: 43, h: 125, c: "#c9ced4" },
            ].map((bar, i) => <rect key={i} x={bar.x} y={bar.y} width="28" height={bar.h} rx="4" fill={bar.c} />)}
            <polyline points="80,44 180,44 220,148 300,148 330,92 440,92 465,148 530,92 575,148 640,92 740,92 785,148 880,92 955,92" fill="none" stroke="#25b874" strokeWidth="4" />
            {[[80, 44], [180, 44], [220, 148], [330, 92], [465, 148], [530, 92], [785, 148], [955, 92]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" fill={y < 100 ? "#ed1c24" : "#25b874"} />)}
          </svg>
        </div>
        {legend([
          { color: ink, label: "Actual volume" },
          { color: "#c9ced4", label: "Forecast" },
          { color: "#25b874", label: "Backlog OK", line: true },
          { color: "#ed1c24", label: "Backlog KO" },
        ])}
      </section>

      <section style={{ marginTop: 20, paddingTop: 18, borderTop: `1px solid ${line}` }}>
        <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700 }}>Monthly SLA% vs Goal</h4>
        <div style={{ ...chartBox, height: 180 }}>
          <svg style={{ position: "absolute", inset: "12px 16px 16px" }} viewBox="0 0 1000 156" preserveAspectRatio="none" aria-label="Monthly SLA versus goal chart">
            <g stroke="#e4e8ec" strokeWidth="1">
              {[35, 78, 121].map((y) => <line key={y} x1="0" y1={y} x2="1000" y2={y} />)}
            </g>
            <line x1="55" y1="82" x2="950" y2="82" stroke={ink} strokeDasharray="6 5" strokeWidth="2" />
            <polyline points="120,48 500,72 880,48" fill="none" stroke={ink} strokeWidth="3" />
            {[[120, 48], [500, 72], [880, 48]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill={ink} />)}
            <g fill={ink} fontSize="13" textAnchor="middle">
              <text x="120" y="34">100%</text><text x="500" y="58">94%</text><text x="880" y="34">100%</text>
              <text x="120" y="145">Jul</text><text x="500" y="145">Aug</text><text x="880" y="145">Sep</text>
            </g>
          </svg>
        </div>
        {legend([
          { color: ink, label: "SLA Goal", line: true },
          { color: ink, label: "SLA%", line: true },
        ])}
      </section>
    </Panel>
  );
}

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SLOT_WEEK_OPTIONS = Array.from({ length: 12 }, (_, i) => String(i + 1));

function shiftYearMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
}

function formatYearMonthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTH_SHORT[m - 1]} ${y}`;
}

function formatDateLabel(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${String(d).padStart(2, "0")} ${MONTH_SHORT[m - 1]} ${y}`;
}

function monthDayRangeLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return `01 ${MONTH_SHORT[m - 1]} ${y} – ${String(last).padStart(2, "0")} ${MONTH_SHORT[m - 1]} ${y}`;
}

function addDaysISO(iso: string, days: number): string {
  const dt = new Date(`${iso}T00:00:00`);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

function deriveSizingWindows(sizingMonth: string) {
  return {
    monthTrain: `${formatYearMonthLabel(shiftYearMonth(sizingMonth, -2))} – ${formatYearMonthLabel(sizingMonth)}`,
    monthForecast: `${formatYearMonthLabel(shiftYearMonth(sizingMonth, 1))} – ${formatYearMonthLabel(shiftYearMonth(sizingMonth, 3))}`,
    dailyTrain: monthDayRangeLabel(sizingMonth),
    dailyForecast: monthDayRangeLabel(shiftYearMonth(sizingMonth, 1)),
  };
}

function deriveSlotPeriodLabel(startDate: string, weeks: number) {
  const end = addDaysISO(startDate, weeks * 7 - 1);
  return `${formatDateLabel(startDate)} – ${formatDateLabel(end)} (${weeks} week${weeks > 1 ? "s" : ""})`;
}

function ScenarioSizingDerivedHint({ sizingMonth }: { sizingMonth: string }) {
  const w = deriveSizingWindows(sizingMonth);
  return (
    <DerivedHintBox
      lines={[
        { label: "Month train", note: "Sizing Month + prior 2 months", value: w.monthTrain },
        { label: "Month forecast", note: "next 3 months", value: w.monthForecast },
        { label: "Daily train", note: "all days in Sizing Month", value: w.dailyTrain },
        { label: "Daily forecast", note: "all days in next month", value: w.dailyForecast },
      ]}
    />
  );
}

function ScenarioSlotDerivedHint({ startDate, weeks }: { startDate: string; weeks: number }) {
  return (
    <DerivedHintBox
      lines={[
        { label: "Resolved window", note: "start date + selected weeks", value: deriveSlotPeriodLabel(startDate, weeks) },
      ]}
    />
  );
}

function SupScenarioForm({
  onNav,
  toolkit,
  createParams,
  exerciseNo = "RST-Q3-CHN-001",
  scenarioId = null,
  onDeleteScenario,
}: {
  onNav: (s: SupScreen) => void;
  toolkit: string;
  createParams?: ExerciseCreateParams;
  exerciseNo?: string;
  scenarioId?: string | null;
  onDeleteScenario?: () => void;
}) {
  const isEdit = Boolean(scenarioId);
  const scenarioNo = scenarioId ?? "S6";
  const params = createParams ?? { ...DEFAULT_EXERCISE_CREATE_PARAMS, toolkit: toolkit || DEFAULT_EXERCISE_CREATE_PARAMS.toolkit };
  const meta = toolkitMeta[toolkit] ?? null;
  const [simTab, setSimTab] = useState<"sizing" | "slot">("sizing");
  const [officialOpen, setOfficialOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [toolkitInfoOpen, setToolkitInfoOpen] = useState(false);
  const [sizingCompleted, setSizingCompleted] = useState(false);
  const [slotCompleted, setSlotCompleted] = useState(false);
  const [shiftCount, setShiftCount] = useState(3);
  const sizingWindows = deriveSizingWindows(params.sizingMonth);
  const slotPeriodLabel = deriveSlotPeriodLabel(params.slotStartDate, Number(params.slotWeeks) || 1);

  // Shift Inputs: editable cell state
  const [shiftVals, setShiftVals] = useState<Record<string, string>>({
    "0-1": "09:00", "0-2": "--", "0-3": "--",
    "1-1": "9.0h",  "1-2": "--", "1-3": "--",
    "2-1": "10.0",  "2-2": "--", "2-3": "--",
    "3-1": "1",     "3-2": "--", "3-3": "--",
  });
  const [editingCell, setEditingCell] = useState<string | null>(null);
  const [editCellVal, setEditCellVal] = useState("");

  const startCellEdit = (key: string) => { setEditingCell(key); setEditCellVal(shiftVals[key] ?? ""); };
  const saveCellEdit  = (key: string) => {
    setShiftVals((p) => ({ ...p, [key]: editCellVal }));
    setEditingCell(null);
    setSlotCompleted(false);
  };

  const tabStyle = (active: boolean): React.CSSProperties => ({
    border: "none", background: "none", cursor: "pointer", fontFamily: "inherit",
    fontSize: 13, fontWeight: active ? 700 : 400,
    color: active ? teal : muted,
    padding: "10px 18px",
    borderBottom: active ? `2px solid ${teal}` : "2px solid transparent",
    marginBottom: -1,
  });

  const shiftRowLabels = ["Start", "Duration", "Capacity FTE", "Weekend"];
  const addShift = () => {
    const nextShift = shiftCount + 1;
    setShiftVals((current) => ({
      ...current,
      ...Object.fromEntries(shiftRowLabels.map((_, rowIndex) => [`${rowIndex}-${nextShift}`, "--"])),
    }));
    setShiftCount(nextShift);
    setSlotCompleted(false);
  };
  const removeShift = () => {
    if (shiftCount <= 1) return;
    setShiftVals((current) => Object.fromEntries(
      Object.entries(current).filter(([key]) => !key.endsWith(`-${shiftCount}`))
    ));
    setShiftCount((count) => count - 1);
    setSlotCompleted(false);
  };
  return (
    <>
      <PageHead
        left={<Btn variant="link" onClick={() => onNav("exercise-info")}>← Back to Exercise</Btn>}
        right={
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {isEdit && <Btn variant="danger" onClick={() => setDeleteOpen(true)}>Delete Scenario</Btn>}
            <Btn variant="primary" onClick={() => toast.success("Scenario saved (prototype).")}>Save Scenario</Btn>
          </div>
        }
      />

      <Panel style={{ marginBottom: 14 }}>
        <PanelH3>Scenario Info</PanelH3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <tbody>
            <tr>
              <Td style={{ color: muted, width: "20%" }}>Toolkit</Td>
              <Td>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 7, color: ink, fontWeight: 600 }}>
                  {toolkit || "—"}
                  <button onClick={() => setToolkitInfoOpen(true)} title="Toolkit info" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", border: "none", background: "transparent", color: teal, padding: 2, cursor: "pointer" }}>
                    <Info size={14} />
                  </button>
                </span>
              </Td>
            </tr>
            <tr>
              <Td style={{ color: muted }}>Exercise No</Td>
              <Td style={{ color: ink }}>{exerciseNo}</Td>
            </tr>
            <tr>
              <Td style={{ color: muted }}>Scenario No.</Td>
              <Td style={{ color: ink }}>{scenarioNo}</Td>
            </tr>
          </tbody>
        </table>
        <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 7, background: bg, border: `1px solid ${line}`, fontSize: 12, color: muted, lineHeight: 1.45 }}>
          Sizing Month, Slot Period, TMS period, and Associated Data are maintained on the Exercise
          ({formatYearMonthLabel(params.sizingMonth)} · {slotPeriodLabel}). This scenario only adjusts assumptions and runs simulation.
        </div>
      </Panel>

      <ToolkitInfoDialog open={toolkitInfoOpen} onOpenChange={setToolkitInfoOpen} toolkit={toolkit} />

      {/* Tabbed Simulation Panel */}
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 3fr) minmax(240px, 1fr)", gap: 14, alignItems: "start" }}>
      <Panel style={{ marginBottom: 0, minWidth: 0 }}>
        <PanelH3>Forcast &amp; Simulation</PanelH3>
        <div style={{ display: "flex", borderBottom: `1px solid ${line}`, padding: "0 16px" }}>
          <button style={tabStyle(simTab === "sizing")} onClick={() => setSimTab("sizing")}>1. Sizing Simulation</button>
          <button
            disabled={!sizingCompleted}
            style={{ ...tabStyle(simTab === "slot"), cursor: sizingCompleted ? "pointer" : "not-allowed", opacity: sizingCompleted ? 1 : 0.45 }}
            onClick={() => { if (sizingCompleted) setSimTab("slot"); }}
            title={sizingCompleted ? undefined : "Run Sizing Simulation first"}
          >
            2. Slot Simulation
          </button>
        </div>

        <div style={{ padding: 16 }}>

          {/* ── Sizing Simulation ─────────────────────────────────────────── */}
          {simTab === "sizing" && (
            <>
              {/* Input panel first */}
              <Panel style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Sizing Inputs</h3>
                  <Btn variant="primary" onClick={() => { setSizingCompleted(true); setSlotCompleted(false); toast.success("Sizing simulation completed."); }}>Run Simulation</Btn>
                </div>
                <FieldGrid cols={2}>
                  <F label="Right Sizing HC"><Input value="8.6" /></F>
                </FieldGrid>
              </Panel>

              {sizingCompleted ? (
                <SizingSimulationCharts />
              ) : (
                <div style={{ padding: "36px 20px", textAlign: "center", color: muted, fontSize: 13, border: `1px dashed ${line}`, borderRadius: 8 }}>
                  Run Sizing Simulation to generate forecast and simulation results.
                </div>
              )}
            </>
          )}

          {/* ── Slot Simulation ───────────────────────────────────────────── */}
          {simTab === "slot" && (
            <>
              {/* Input panel first — with inline-editable cells */}
              <Panel style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Shift Inputs</h3>
                  <Btn variant="primary" onClick={() => { setSlotCompleted(true); toast.success("Slot simulation completed."); }}>Run Simulation</Btn>
                </div>
                <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                  <Btn onClick={addShift}>Add</Btn>
                  <Btn onClick={removeShift} disabled={shiftCount <= 1}>Remove</Btn>
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr>
                      <Th></Th>
                      {Array.from({ length: shiftCount }, (_, index) => <Th key={index}>Shift {index + 1}</Th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {shiftRowLabels.map((rowLabel, ri) => (
                      <tr key={ri}>
                        <Td style={{ color: muted, width: "22%" }}>{rowLabel}</Td>
                        {Array.from({ length: shiftCount }, (_, index) => index + 1).map((ci) => {
                          const key = `${ri}-${ci}`;
                          const val = shiftVals[key] ?? "--";
                          const isEditing = editingCell === key;
                          return (
                            <Td key={ci}>
                              {isEditing ? (
                                <input
                                  autoFocus
                                  value={editCellVal}
                                  onChange={(e) => setEditCellVal(e.target.value)}
                                  onBlur={() => saveCellEdit(key)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") saveCellEdit(key);
                                    if (e.key === "Escape") setEditingCell(null);
                                  }}
                                  style={{
                                    width: "100%", border: `1px solid ${teal}`, borderRadius: 4,
                                    padding: "3px 7px", fontSize: 13, fontFamily: "inherit",
                                    outline: "none", background: teal2,
                                  }}
                                />
                              ) : (
                                <span
                                  onClick={() => startCellEdit(key)}
                                  title="Click to edit"
                                  style={{
                                    display: "inline-block", minWidth: 56, padding: "2px 7px",
                                    borderRadius: 4, border: `1px solid transparent`, cursor: "text",
                                    color: val === "--" ? muted : ink, transition: "border-color .12s",
                                  }}
                                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = line; }}
                                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "transparent"; }}
                                >
                                  {val}
                                </span>
                              )}
                            </Td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Panel>

              {slotCompleted && (
                <Panel>
                  <PanelH3>Slot Simulation Result</PanelH3>
                  <Grid cols="4" style={{ marginBottom: 18 }}>
                    <Metric label="TAT on period"          value={<span style={{ color: bad }}>28.82%</span>} hint="Target 90%" />
                    <Metric label="Actual vs theoretical"  value="109%"  hint="Capacity exists, timing fails" />
                    <Metric label="Shift setup"            value="1"     hint="09:00, 9 hours" />
                    <Metric label="Applicability"          value="On"    hint="Calendar SLA <= 24h or business-hours SLA <= 8h" />
                  </Grid>

                  <div style={{ paddingTop: 18, borderTop: `1px solid ${line}` }}>
                    <h4 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700 }}>Per-Shift FTE Available vs Theoretical FTE Needed</h4>
                <div style={{ height: 220, border: `1px solid ${line}`, borderRadius: 8, background: "#fff", position: "relative", overflow: "hidden" }}>
                  <svg style={{ position: "absolute", inset: "12px 12px 12px 12px" }} viewBox="0 0 1000 196" preserveAspectRatio="none" aria-hidden="true">
                    <g stroke="#e4e8ec" strokeWidth="1">
                      {[16, 56, 96, 136, 176].map((y) => <line key={y} x1="0" y1={y} x2="1000" y2={y} />)}
                    </g>
                    <g opacity=".85">
                      {[
                        [24, 90, 54, 90], [78, 90, 54, 90], [150, 90, 54, 90], [204, 90, 54, 90],
                        [352, 90, 54, 90], [406, 40, 26, 136], [432, 90, 54, 90],
                        [552, 90, 54, 90], [606, 40, 26, 136], [632, 90, 54, 90],
                        [752, 90, 54, 90], [806, 40, 26, 136], [832, 90, 54, 90],
                        [930, 90, 54, 90],
                      ].map(([x, y, w, h], i) => (
                        <rect key={i} x={x} y={y} width={w} height={h} fill={i % 2 === 1 ? "#eec7eb" : "#bceaf5"} />
                      ))}
                    </g>
                    <polyline points="0,6 120,6 240,6 360,6 480,6 600,6 720,6 840,6 920,7 950,9 980,9 1000,7" fill="none" stroke="#0b4e25" strokeWidth="3" />
                    <polyline points="10,172 34,68 52,80 72,110 92,178 126,180 148,180 166,150 184,32 196,88 214,58 236,116 258,180 310,180 328,166 350,180 374,138 398,78 418,132 442,84 466,144 488,180 528,180 548,160 568,98 588,68 608,36 628,70 648,84 668,110 688,180 730,180 752,106 772,82 792,68 812,36 832,74 852,70 872,116 892,180 930,180 950,160 970,120 990,78 1000,136" fill="none" stroke={ink} strokeWidth="1.5" strokeDasharray="3 3" />
                  </svg>
                </div>
                <div style={{ display: "flex", gap: 14, marginTop: 10, flexWrap: "wrap" }}>
                  {[{ c: "#bceaf5", l: "Shift 1 FTE" }, { c: "#eec7eb", l: "Shift 2 FTE" }, { c: ink, l: "Theoretical FTE" }, { c: "#0b4e25", l: "Cumulative daily TAT" }].map((k) => (
                    <span key={k.l} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: muted }}>
                      <span style={{ width: 18, height: 8, borderRadius: 2, background: k.c, display: "inline-block" }} />{k.l}
                    </span>
                  ))}
                </div>
                  </div>
                </Panel>
              )}
            </>
          )}

        </div>
      </Panel>
      <Panel style={{ marginBottom: 0 }}>
        <PanelH3>Results</PanelH3>
        {sizingCompleted ? (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th>Result</Th><Th>Value</Th></tr></thead>
            <tbody>
              <tr><Td>Actual size</Td><Td>10.0</Td></tr>
              <tr><Td>SLA Turntime</Td><Td>8 business hours</Td></tr>
              <tr><Td>SLA Target %</Td><Td>90%</Td></tr>
              <tr><Td>Shift Setup</Td><Td>1 shift</Td></tr>
              <tr><Td>Median Cycle Time</Td><Td>142s</Td></tr>
              <tr><Td>Median source</Td><Td>From Exercise Associated Data</Td></tr>
              <tr><Td>Production support</Td><Td>1.3</Td></tr>
              <tr><Td>Right size HC</Td><Td>8.6</Td></tr>
              <tr><Td>Capacity Creation</Td><Td><span style={{ color: good, fontWeight: 700 }}>+0.1</span></Td></tr>
            </tbody>
          </table>
        ) : (
          <div style={{ padding: "28px 12px", textAlign: "center", color: muted, fontSize: 13 }}>
            Run Sizing Simulation to populate results.
          </div>
        )}
      </Panel>
      </div>

      {/* Save Official Scenario confirmation dialog */}
      <Dialog.Root open={officialOpen} onOpenChange={setOfficialOpen}>
        <Dialog.Portal>
          <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 200 }} />
          <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 520, maxWidth: "92vw", zIndex: 201, overflow: "hidden" }}>
            <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <Dialog.Title style={{ margin: "0 0 3px", fontSize: 15, fontWeight: 700, color: ink }}>Save Official Scenario</Dialog.Title>
                <div style={{ fontSize: 12, color: muted }}>Review the package below and confirm to mark this as the official scenario.</div>
              </div>
              <Dialog.Description style={{ display: "none" }}>Confirm saving this scenario as official.</Dialog.Description>
              <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
            </div>
            <div style={{ padding: "20px 24px 24px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 20 }}>
                <tbody>
                  {([
                    ["Scenario",                 scenarioNo],
                    ["Exercise",                 exerciseNo],
                    ["PL3",                      meta?.pl3 ?? "—"],
                    ["Toolkit name",             toolkit || "—"],
                    ["Sizing Month (Exercise)",  formatYearMonthLabel(params.sizingMonth)],
                    ["Month train",              sizingWindows.monthTrain],
                    ["Month forecast",           sizingWindows.monthForecast],
                    ["Slot Period (Exercise)",   slotPeriodLabel],
                    ["Right Sizing HC",          "8.6"],
                    ["Production Support",       "1.3"],
                    ["Capacity Creation",        "+0.1"],
                    ["Risk",                     "TMS sample coverage"],
                  ] as [string, string][]).map(([k, v]) => (
                    <tr key={k} style={{ borderBottom: `1px solid ${line}` }}>
                      <td style={{ padding: "9px 0", color: muted, width: "44%", fontSize: 13 }}>{k}</td>
                      <td style={{ padding: "9px 0", color: ink, fontWeight: k === "Scenario" ? 700 : 400, fontSize: 13 }}>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
                <Btn variant="primary" onClick={() => { setOfficialOpen(false); toast.success(`${scenarioNo} saved as the official scenario.`); }}>Confirm as Official</Btn>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={deleteOpen} onOpenChange={setDeleteOpen}>
        <Dialog.Portal>
          <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 200 }} />
          <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 470, maxWidth: "90vw", zIndex: 201, overflow: "hidden" }}>
            <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Dialog.Title style={{ margin: 0, fontSize: 16, fontWeight: 700, color: ink }}>Delete Scenario</Dialog.Title>
              <Dialog.Description style={{ display: "none" }}>Confirm permanent deletion of this scenario.</Dialog.Description>
              <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
            </div>
            <div style={{ padding: "18px 24px 24px" }}>
              <p style={{ margin: "0 0 14px", color: bad, fontSize: 13, fontWeight: 600 }}>
                This action cannot be undone. Assumptions and simulation results for this scenario will be removed from the exercise.
              </p>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 18 }}>
                <tbody>
                  <tr><Td style={{ color: muted, width: "42%" }}>Scenario</Td><Td style={{ fontWeight: 600 }}>{scenarioNo}</Td></tr>
                  <tr><Td style={{ color: muted }}>Exercise</Td><Td>{exerciseNo}</Td></tr>
                  <tr><Td style={{ color: muted }}>Toolkit</Td><Td>{toolkit || "—"}</Td></tr>
                </tbody>
              </table>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
                <Btn variant="danger" onClick={() => {
                  setDeleteOpen(false);
                  toast.success(`${scenarioNo} deleted.`);
                  onDeleteScenario?.();
                }}>Delete Scenario</Btn>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function SupConfig({
  onNav,
  onAddToolkit,
  onEditToolkit,
  onCreateExercise,
}: {
  onNav: (s: SupScreen) => void;
  onAddToolkit: () => void;
  onEditToolkit: (toolkitName: string) => void;
  onCreateExercise: (toolkitName: string) => void;
}) {
  return (
    <>
      <PageHead
        right={
          <div style={{ display: "flex", gap: 8 }}>
            <Btn variant="primary" onClick={onAddToolkit}>Add Toolkit</Btn>
          </div>
        }
      />
      <Panel>
        <PanelH3>Manage All Toolkits</PanelH3>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr>
              <Th>Toolkit Name</Th><Th>GBS Center</Th><Th>Domain</Th>
              <Th>Process Level 1</Th><Th>Process Level 2</Th><Th>Process Level 3</Th>
              <Th>Subtasks</Th><Th>Action</Th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(toolkitMeta).map(([name, m]) => (
              <tr key={name}>
                <Td style={{ fontWeight: 600 }}>{name}</Td>
                <Td>{m.gbsCenter}</Td>
                <Td>{m.domain}</Td>
                <Td>{m.pl1}</Td>
                <Td>{m.pl2}</Td>
                <Td>{m.pl3}</Td>
                <Td>{m.subtasks.length ? m.subtasks.join("; ") : "—"}</Td>
                <Td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <Btn variant="primary" onClick={() => onCreateExercise(name)}>Create Exercise</Btn>
                    <Btn onClick={() => onEditToolkit(name)}>Edit</Btn>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </>
  );
}

type Subtask = { id: number; name: string };

const ALL_COUNTRIES = ["Australia", "New Zealand", "Middle East", "South East Asia", "North Asia", "Europe", "Americas", "India", "Africa"];

const kpiByCountry: Record<string, KPILine[]> = {
  "Australia":      kpiPool.filter((k) => k.kpiLine === "AUSTRALIA"),
  "New Zealand":    kpiPool.filter((k) => k.kpiLine === "NEW ZEALAND"),
  "Middle East":    kpiPool.filter((k) => k.kpiLine === "MIDDLE EAST"),
  "South East Asia": kpiPool.filter((k) => k.kpiLine === "SOUTH EAST ASIA"),
  "North Asia":     kpiPool.filter((k) => k.kpiLine === "NORTH ASIA"),
};

function SupToolkitForm({
  onNav,
  mode = "add",
  toolkitName = "",
}: {
  onNav: (s: SupScreen) => void;
  mode?: "add" | "edit";
  toolkitName?: string;
}) {
  const isEdit = mode === "edit";
  const meta = toolkitName ? toolkitMeta[toolkitName] : null;
  const [name, setName] = useState(isEdit ? toolkitName : "");
  const [pl1, setPl1] = useState(meta?.pl1 ?? "Record to Report");
  const [pl2, setPl2] = useState(meta?.pl2 ?? "Bank Reconciliation");
  const [subtasks, setSubtasks] = useState<Subtask[]>(() =>
    (meta?.subtasks?.length ? meta.subtasks : ["Manual match", "RFI follow-up", "Posting check"])
      .map((item, index) => ({ id: index + 1, name: item }))
  );
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editVal, setEditVal] = useState("");
  const [adding, setAdding] = useState(false);
  const [addVal, setAddVal] = useState("");
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [combineSubtasksTime, setCombineSubtasksTime] = useState(false);
  const [kpiOpen, setKpiOpen] = useState(false);
  const [selectedKPIs, setSelectedKPIs] = useState<KPILine[]>([]);
  const [dialogChecked, setDialogChecked] = useState<Set<string>>(new Set());
  const [deleteOpen, setDeleteOpen] = useState(false);

  const availableKPIs = selectedCountries.flatMap((c) => kpiByCountry[c] ?? []);
  const toggleDialog = (id: string) =>
    setDialogChecked((prev) => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });
  const confirmKPISelection = () => {
    setSelectedKPIs(availableKPIs.filter((k) => dialogChecked.has(k.id)));
    setKpiOpen(false);
  };
  const removeKPI = (id: string) => {
    setSelectedKPIs((prev) => prev.filter((k) => k.id !== id));
    setDialogChecked((prev) => { const s = new Set(prev); s.delete(id); return s; });
  };
  const totalHC = selectedKPIs.reduce((sum, k) => sum + parseFloat(k.deliveryHC), 0).toFixed(2);
  const nextId = () => Math.max(0, ...subtasks.map((s) => s.id)) + 1;

  const pl1Options = ["Accounts Payable", "Record to Report", "Procure to Pay", "Booking", "Documentation"];
  const pl2ByPl1: Record<string, string[]> = {
    "Accounts Payable": ["AP Classification", "Invoice Processing", "Vendor Payments"],
    "Record to Report": ["Bank Reconciliation", "Month-end Close", "Intercompany"],
    "Procure to Pay": ["Purchase Orders", "GR/IR Clearing"],
    "Booking": ["Booking Amendments", "Booking Confirmation"],
    "Documentation": ["Blank Forms", "BL Issuance"],
  };
  const pl3ByPl2: Record<string, string[]> = {
    "Bank Reconciliation": ["BANK RECONCILIATION", "BANK REC - MANUAL", "BANK REC - AUTO EXCEPTION"],
    "AP Classification": ["AP CLASSIFICATION", "AP BOOKING"],
    "Invoice Processing": ["INVOICE PROCESSING"],
    "Month-end Close": ["MONTH-END CLOSE"],
    "Intercompany": ["INTERCOMPANY RECONCILIATION"],
    "Purchase Orders": ["PURCHASE ORDERS"],
    "GR/IR Clearing": ["GR/IR CLEARING"],
    "Booking Amendments": ["BOOKING AMENDMENTS"],
    "Booking Confirmation": ["BOOKING CONFIRMATION"],
    "Blank Forms": ["BLANK FORMS"],
    "BL Issuance": ["BL ISSUANCE"],
    "Vendor Payments": ["VENDOR PAYMENTS"],
  };

  const pl2Options = pl2ByPl1[pl1] ?? [];
  const pl3Options = pl3ByPl2[pl2] ?? [];

  const startEdit = (s: Subtask) => { setEditingId(s.id); setEditVal(s.name); };
  const saveEdit = () => {
    if (editVal.trim()) setSubtasks((prev) => prev.map((s) => s.id === editingId ? { ...s, name: editVal.trim() } : s));
    setEditingId(null);
  };
  const deleteRow = (id: number) => setSubtasks((prev) => prev.filter((s) => s.id !== id));
  const confirmAdd = () => {
    if (addVal.trim()) setSubtasks((prev) => [...prev, { id: nextId(), name: addVal.trim() }]);
    setAddVal(""); setAdding(false);
  };

  const cellStyle: React.CSSProperties = { padding: "8px 10px", borderBottom: `1px solid ${line}`, fontSize: 13 };
  const inputStyle: React.CSSProperties = { width: "100%", border: `1px solid ${line}`, borderRadius: 5, padding: "5px 8px", fontSize: 13, fontFamily: "inherit", outline: "none" };
  const processControlStyle: React.CSSProperties = { width: "100%", height: 36, boxSizing: "border-box", border: `1px solid ${line}`, borderRadius: 6, padding: "0 9px", fontSize: 13, fontFamily: "inherit", color: ink, background: "#fff" };

  return (
    <>
      <PageHead right={
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {isEdit && <Btn variant="danger" onClick={() => setDeleteOpen(true)}>Delete Toolkit</Btn>}
          <Btn onClick={() => onNav("config")}>Cancel</Btn>
          <Btn variant="primary" onClick={() => {
            toast.success(isEdit ? `${name || toolkitName} saved.` : "Toolkit created.");
            onNav("config");
          }}>Save Toolkit</Btn>
        </div>
      } />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <Panel>
          <PanelH3>Process Mapping</PanelH3>
          <FieldGrid>
            <F label="Toolkit name">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Bank Rec Manual Check"
                style={processControlStyle}
              />
            </F>
            <F label="GBS Center">
              <select defaultValue={meta?.gbsCenter ?? "GBS China"} style={processControlStyle}>
                {["GBS China", "GBS India", "GBS Philippines", "GBS Americas", "GBS Lebanon", "GBS Estonia", "GBS Portugal"].map((option) => <option key={option}>{option}</option>)}
              </select>
            </F>
            <F label="Domain">
              <select defaultValue={meta?.domain ?? "Finance"} style={processControlStyle}>
                {["Finance", "HR", "Procurement", "Customer Care"].map((option) => <option key={option}>{option}</option>)}
              </select>
            </F>
            <F label="Process Level 1">
              <select value={pl1} onChange={(e) => { setPl1(e.target.value); setPl2(""); }} style={{ ...processControlStyle, cursor: "pointer" }}>
                {pl1Options.map((o) => <option key={o}>{o}</option>)}
              </select>
            </F>
            <F label="Process Level 2">
              <select value={pl2} onChange={(e) => setPl2(e.target.value)} style={{ ...processControlStyle, background: pl2Options.length ? "#fff" : bg, cursor: pl2Options.length ? "pointer" : "not-allowed" }} disabled={!pl2Options.length}>
                {pl2Options.length === 0 && <option value="">— select PL1 first —</option>}
                {pl2Options.map((o) => <option key={o}>{o}</option>)}
              </select>
            </F>
            <F label="Process Level 3">
              <select style={{ ...processControlStyle, background: pl3Options.length ? "#fff" : bg, cursor: pl3Options.length ? "pointer" : "not-allowed" }} disabled={!pl3Options.length}>
                {pl3Options.length === 0 && <option value="">— select PL2 first —</option>}
                {pl3Options.map((o) => <option key={o}>{o}</option>)}
              </select>
            </F>
          </FieldGrid>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14, alignItems: "start" }}>
            <div>
              <FieldLabel>Customer Country</FieldLabel>
              <CheckboxMultiSelect options={ALL_COUNTRIES} value={selectedCountries} onChange={setSelectedCountries} placeholder="Select customer countries" width="100%" />
            </div>
            <F label="Combine subtasks time">
              <div style={{ display: "flex", alignItems: "center", gap: 16, height: 36 }}>
                {([
                  { value: false, label: "No" },
                  { value: true, label: "Yes" },
                ] as const).map((option) => (
                  <label key={option.label} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: ink, cursor: "pointer", fontFamily: "inherit" }}>
                    <input
                      type="radio"
                      name="combine-subtasks-time-page"
                      checked={combineSubtasksTime === option.value}
                      onChange={() => setCombineSubtasksTime(option.value)}
                      style={{ accentColor: teal, cursor: "pointer" }}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </F>
          </div>
        </Panel>

        <Panel>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Subtasks</h3>
            <Btn onClick={() => { setAdding(true); setAddVal(""); }}>+ Add Subtask</Btn>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: bg }}>
                <th style={{ ...cellStyle, fontWeight: 600, textAlign: "left" }}>#</th>
                <th style={{ ...cellStyle, fontWeight: 600, textAlign: "left" }}>Subtask name</th>
                <th style={{ ...cellStyle, fontWeight: 600, textAlign: "left", width: 100 }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {subtasks.map((s, i) => (
                <tr key={s.id}>
                  <td style={{ ...cellStyle, color: muted, width: 32 }}>{i + 1}</td>
                  <td style={cellStyle}>
                    {editingId === s.id ? (
                      <input autoFocus value={editVal} onChange={(e) => setEditVal(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); if (e.key === "Escape") setEditingId(null); }}
                        style={inputStyle} />
                    ) : s.name}
                  </td>
                  <td style={cellStyle}>
                    {editingId === s.id ? (
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn onClick={saveEdit}>Save</Btn>
                        <Btn onClick={() => setEditingId(null)}>✕</Btn>
                      </div>
                    ) : (
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn onClick={() => startEdit(s)}>Edit</Btn>
                        <Btn onClick={() => deleteRow(s.id)}>Delete</Btn>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {adding && (
                <tr>
                  <td style={{ ...cellStyle, color: muted }}>{subtasks.length + 1}</td>
                  <td style={cellStyle}>
                    <input autoFocus value={addVal} onChange={(e) => setAddVal(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") confirmAdd(); if (e.key === "Escape") setAdding(false); }}
                      placeholder="Enter subtask name…"
                      style={inputStyle} />
                  </td>
                  <td style={{ ...cellStyle, textAlign: "right" }}>
                    <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                      <Btn onClick={confirmAdd}>Add</Btn>
                      <Btn onClick={() => setAdding(false)}>✕</Btn>
                    </div>
                  </td>
                </tr>
              )}
              {subtasks.length === 0 && !adding && (
                <tr><td colSpan={3} style={{ ...cellStyle, color: muted, textAlign: "center", padding: "20px 0" }}>No subtasks defined — click "Add Subtask" to begin.</td></tr>
              )}
            </tbody>
          </table>
        </Panel>
      </div>

      <Panel style={{ marginTop: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Shared KPI Scope Split</h3>
          <Btn onClick={() => setKpiOpen(true)} disabled={selectedCountries.length === 0}>Select KPI Lines</Btn>
        </div>
        {selectedCountries.length === 0 ? (
          <div style={{ color: muted, fontSize: 13, fontStyle: "italic" }}>Select Customer Country above to enable KPI line selection.</div>
        ) : selectedKPIs.length === 0 ? (
          <div style={{ color: muted, fontSize: 13, fontStyle: "italic" }}>No KPI lines selected — click "Select KPI Lines" to add.</div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th>Carrier</Th><Th>GBS Site</Th><Th>Shared KPI Line</Th><Th>Delivery HC</Th><Th>Distribution</Th><Th>Action</Th></tr></thead>
            <tbody>
              {selectedKPIs.map((k) => (
                <tr key={k.id}>
                  <Td>{k.carrier}</Td><Td>{k.site}</Td><Td>{k.kpiLine}</Td><Td>{k.deliveryHC}</Td><Td>{k.distribution}</Td>
                  <Td><Btn onClick={() => removeKPI(k.id)}>Remove</Btn></Td>
                </tr>
              ))}
              <tr style={{ fontWeight: 600, background: bg }}>
                <Td>Total</Td><Td /><Td /><Td>{totalHC}</Td><Td>100%</Td><Td />
              </tr>
            </tbody>
          </table>
        )}
      </Panel>

      <Dialog.Root open={kpiOpen} onOpenChange={setKpiOpen}>
        <Dialog.Portal>
          <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 100 }} />
          <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 720, maxWidth: "92vw", maxHeight: "80vh", display: "flex", flexDirection: "column", zIndex: 101 }}>
            <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: ink }}>Select Shared KPI Lines</div>
                <div style={{ fontSize: 12, color: muted, marginTop: 2 }}>{dialogChecked.size} selected · filtered by: {selectedCountries.join(", ")}</div>
              </div>
              <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
            </div>
            <Dialog.Title style={{ display: "none" }}>Select Shared KPI Lines</Dialog.Title>
            <Dialog.Description style={{ display: "none" }}>Choose KPI lines filtered by the selected customer countries.</Dialog.Description>
            <div style={{ overflowY: "auto", flex: 1, padding: "0 24px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead style={{ position: "sticky", top: 0, background: "#fff", zIndex: 1 }}>
                  <tr><Th style={{ paddingLeft: 0, width: 36 }}></Th><Th>Carrier</Th><Th>GBS Site</Th><Th>Shared KPI Line</Th><Th>Delivery HC</Th><Th>Distribution</Th></tr>
                </thead>
                <tbody>
                  {availableKPIs.length === 0 ? (
                    <tr><td colSpan={6} style={{ padding: "20px", textAlign: "center", color: muted, fontSize: 13, fontStyle: "italic" }}>No KPI lines available for the selected countries.</td></tr>
                  ) : availableKPIs.map((k) => (
                    <tr key={k.id} onClick={() => toggleDialog(k.id)} style={{ cursor: "pointer", background: dialogChecked.has(k.id) ? teal2 : "transparent" }}>
                      <Td style={{ paddingLeft: 0 }}>
                        <input type="checkbox" checked={dialogChecked.has(k.id)} onChange={() => toggleDialog(k.id)} style={{ cursor: "pointer", accentColor: teal }} />
                      </Td>
                      <Td>{k.carrier}</Td><Td>{k.site}</Td><Td>{k.kpiLine}</Td><Td>{k.deliveryHC}</Td><Td>{k.distribution}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ padding: "16px 24px", borderTop: `1px solid ${line}`, display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
              <Btn variant="primary" onClick={confirmKPISelection}>Confirm Selection</Btn>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={deleteOpen} onOpenChange={setDeleteOpen}>
        <Dialog.Portal>
          <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 200 }} />
          <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 470, maxWidth: "90vw", zIndex: 201, overflow: "hidden" }}>
            <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Dialog.Title style={{ margin: 0, fontSize: 16, fontWeight: 700, color: ink }}>Delete Toolkit</Dialog.Title>
              <Dialog.Description style={{ display: "none" }}>Confirm permanent deletion of this toolkit.</Dialog.Description>
              <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
            </div>
            <div style={{ padding: "18px 24px 24px" }}>
              <p style={{ margin: "0 0 14px", color: bad, fontSize: 13, fontWeight: 600 }}>
                This action cannot be undone. Exercises and scenarios linked to this toolkit will no longer be available in the workspace.
              </p>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 18 }}>
                <tbody>
                  <tr><Td style={{ color: muted, width: "42%" }}>Toolkit</Td><Td style={{ fontWeight: 600 }}>{name || toolkitName}</Td></tr>
                </tbody>
              </table>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
                <Btn variant="danger" onClick={() => {
                  setDeleteOpen(false);
                  toast.success(`${name || toolkitName} deleted.`);
                  onNav("config");
                }}>Delete Toolkit</Btn>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function SupDashboard({ onNav }: { onNav: (s: SupScreen) => void }) {
  const [officialOpen, setOfficialOpen] = useState(false);

  return (
    <>
      <PageHead
        left={<Btn variant="link" onClick={() => onNav("exercise-info")}>← Back to Exercise Info</Btn>}
        right={<Btn onClick={() => setOfficialOpen(true)}>Save Official Scenario</Btn>}
      />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 14 }}>
        <Metric label="Right Sizing HC" value="10.4" hint="Scenario output from monthly capacity model" />
        <Metric label="Delivery HC" value="10.0" hint="Current delivery staffing baseline" />
        <Metric label="Production Support" value="1.3" hint="FTE deducted from capacity" />
        <Metric label="Slot SLA" value={<span style={{ color: bad }}>28.8%</span>} hint="Target 90%" />
        <Metric label="Monthly Volume" value="61,223" hint="Latest actual month" />
        <Metric label="Median Cycle Time" value="142s" hint="TMS, last 30 days" />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1.45fr .8fr", gap: 14, marginTop: 14 }}>
        <Panel>
          <PanelH3>Capacity And SLA Summary</PanelH3>
          <div style={{ height: 200, border: `1px solid ${line}`, borderRadius: 8, position: "relative", overflow: "hidden", background: "#fff" }}>
            <div style={{ position: "absolute", left: 46, right: 28, bottom: 32, height: 140, display: "flex", alignItems: "flex-end", justifyContent: "space-around", gap: 8 }}>
              {[
                { h: 48, green: true }, { h: 96, green: true }, { h: 34, green: false },
                { h: 24, green: false }, { h: 66, green: false }, { h: 58, green: false },
              ].map((b, i) => (
                <div key={i} style={{ flex: 1, background: b.green ? "#12aa57" : "#ff4b3e", borderRadius: "4px 4px 0 0", height: b.h }} />
              ))}
            </div>
            <div style={{ position: "absolute", left: 46, right: 28, top: 60, height: 2, background: teal }} />
            <div style={{ position: "absolute", left: 46, right: 28, top: 44, borderTop: "2px dashed #111", height: 0 }} />
            <svg style={{ position: "absolute", inset: "18px 22px 28px 40px" }} viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">
              <polyline points="20,82 140,52 260,118 380,86 500,88 580,90" fill="none" stroke="#111" strokeWidth="3" />
            </svg>
          </div>
          <div style={{ display: "flex", gap: 14, marginTop: 10, flexWrap: "wrap" }}>
            {[
              { c: "#111", l: "Volume" }, { c: "#0f9f58", l: "Right-size HC" }, { c: "#ff4b3e", l: "Overcapacity" },
            ].map((k) => (
              <span key={k.l} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: muted }}>
                <span style={{ width: 18, height: 8, borderRadius: 2, background: k.c, display: "inline-block" }} />{k.l}
              </span>
            ))}
          </div>
        </Panel>
        <Panel>
          <PanelH3>Decision Signals</PanelH3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <tbody>
              {[
                ["Monthly aggregate capacity", <Status v="good">OK</Status>],
                ["Production support FTE", "1.3"],
                ["Daily backlog risk", <Status v="warn">Watch</Status>],
                ["Per-slot SLA", <Status v="bad">Fail</Status>],
                ["Historical volume basis", <Status v="neutral">12 weeks</Status>],
                ["Official version", "Q2 2026 archived"],
              ].map(([k, v], i) => <tr key={i}><Td style={{ color: muted }}>{k}</Td><Td>{v}</Td></tr>)}
            </tbody>
          </table>
          <div style={{ marginTop: 14 }}>
            <Callout>Per-slot simulation adds timing constraints. A team can pass aggregate capacity but fail SLA if capacity is not available when volume arrives.</Callout>
          </div>
        </Panel>
      </div>

      {/* Save Official Scenario confirmation dialog */}
      <Dialog.Root open={officialOpen} onOpenChange={setOfficialOpen}>
        <Dialog.Portal>
          <Dialog.Overlay style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 200 }} />
          <Dialog.Content style={{ position: "fixed", top: "50%", left: "50%", transform: "translate(-50%,-50%)", background: "#fff", borderRadius: 10, boxShadow: "0 8px 40px rgba(0,0,0,.18)", width: 520, maxWidth: "92vw", zIndex: 201, overflow: "hidden" }}>
            <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${line}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <Dialog.Title style={{ margin: "0 0 3px", fontSize: 15, fontWeight: 700, color: ink }}>Save Official Scenario</Dialog.Title>
                <div style={{ fontSize: 12, color: muted }}>Review the package below and confirm to mark this as the official scenario.</div>
              </div>
              <Dialog.Description style={{ display: "none" }}>Confirm saving this scenario as official.</Dialog.Description>
              <Dialog.Close asChild><button style={{ border: "none", background: "none", fontSize: 20, cursor: "pointer", color: muted, lineHeight: 1 }}>×</button></Dialog.Close>
            </div>
            <div style={{ padding: "20px 24px 24px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginBottom: 20 }}>
                <tbody>
                  {([
                    ["Scenario",                 "S1"],
                    ["Exercise",                 "RST-Q3-CHN-001"],
                    ["PL3",                      "BANK RECONCILIATION"],
                    ["Toolkit name",             "Bank Rec Manual Check"],
                    ["Sizing Month",             "Jul 2026"],
                    ["Month forecast",           deriveSizingWindows("2026-07").monthForecast],
                    ["Slot Period",              deriveSlotPeriodLabel("2026-07-01", 4)],
                    ["Right Sizing HC",          "10.4"],
                    ["Production Support",       "1.3"],
                    ["Capacity Creation",        "+0.1"],
                    ["Risk",                     "TMS sample coverage"],
                  ] as [string, string][]).map(([k, v]) => (
                    <tr key={k} style={{ borderBottom: `1px solid ${line}` }}>
                      <td style={{ padding: "9px 0", color: muted, width: "44%", fontSize: 13 }}>{k}</td>
                      <td style={{ padding: "9px 0", color: ink, fontWeight: k === "Scenario" ? 700 : 400, fontSize: 13 }}>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Dialog.Close asChild><Btn>Cancel</Btn></Dialog.Close>
                <Btn variant="primary" onClick={() => { setOfficialOpen(false); toast.success("S1 saved as the official scenario."); }}>Confirm as Official</Btn>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function SupSetup({ toolkit, onToolkitChange, hidePageActions = false, readOnly = false }: {
  toolkit: string;
  onToolkitChange: (v: string) => void;
  hidePageActions?: boolean;
  readOnly?: boolean;
}) {
  const meta = toolkitMeta[toolkit] ?? null;

  if (!meta) {
    return (
      <>
        {!hidePageActions && <PageHead />}
        <ToolkitRequiredState />
      </>
    );
  }

  return (
    <>
      {!hidePageActions && (
        <PageHead right={
          <div style={{ display: "flex", gap: 8 }}>
            <Btn>Reset</Btn>
            <Btn variant="primary">Save</Btn>
          </div>
        } />
      )}

      <Grid cols="4" style={{ marginBottom: 14 }}>
        <Metric label="Cycle time" value="142s" hint="TMS-fed, override available" />
        <Metric label="Production support" value="1.3" hint="FTE from support registry" />
        <Metric label="Daily capacity / agent" value="182" hint="Calculated from baseline inputs" />
        <Metric label="Working days" value="248" hint="Calendar and holiday adjusted" />
      </Grid>

      <Panel>
        <Grid cols="2">
          <Panel>
            <PanelH3>Basic Info And Headcount</PanelH3>
            <FieldGrid>
              <F label="Agents &lt;6 months"><Input defaultValue="1" readOnly={readOnly} /></F>
              <F label="Agents 6–24 months"><Input defaultValue="4" readOnly={readOnly} /></F>
              <F label="Agents 24–48 months"><Input defaultValue="3" readOnly={readOnly} /></F>
              <F label="Agents &gt;48 months"><Input defaultValue="2" readOnly={readOnly} /></F>
            </FieldGrid>
            <CalcTable rows={[["Total agents", "10"], ["Average tenure", "2.1 years"]]} />
          </Panel>
          <Panel>
            <PanelH3>SLA And Working Hours</PanelH3>
            <FieldGrid>
              <F label="SLA turntime"><Input defaultValue="36 hours" readOnly={readOnly} /></F>
              <F label="SLA target"><Input defaultValue="90%" readOnly={readOnly} /></F>
              <F label="SLA type"><Select options={["Working Hours", "Calendar Hours"]} defaultValue="Working Hours" readOnly={readOnly} /></F>
              <F label="Weekend code"><Select options={["Sat-Sun off", "Sun off only", "No weekend"]} defaultValue="Sat-Sun off" readOnly={readOnly} /></F>
              <F label="SLA clock start"><Input defaultValue="09:00" readOnly={readOnly} /></F>
              <F label="SLA clock end"><Input defaultValue="18:00" readOnly={readOnly} /></F>
              <F label="Working hours / day"><Input defaultValue="9.0" readOnly={readOnly} /></F>
              <F label="Availability ratio"><Input defaultValue="80%" readOnly={readOnly} /></F>
              <F label="Skeleton coverage"><Input defaultValue="15%" readOnly={readOnly} /></F>
            </FieldGrid>
          </Panel>
          <Panel>
            <PanelH3>Capacity Inputs</PanelH3>
            <FieldGrid>
              <F label="Paid leave / year"><Input defaultValue="18 days" readOnly={readOnly} /></F>
              <F label="Other leave / year"><Input defaultValue="5 days" readOnly={readOnly} /></F>
              <F label="Max daily overtime"><Input defaultValue="60 mins" readOnly={readOnly} /></F>
              <F label="Weekend shift FTE"><Input defaultValue="1.0" readOnly={readOnly} /></F>
              <F label="Automation ratio"><Input defaultValue="8%" readOnly={readOnly} /></F>
            </FieldGrid>
            <CalcTable rows={[["Working days / year", "248"], ["Max capacity days", "225"], ["Production support FTE", "1.3"], ["Daily capacity / agent", "182 transactions"]]} />
          </Panel>
        </Grid>
      </Panel>
    </>
  );
}

function volumeDisplayDateValue(label: string): string {
  const months: Record<string, string> = {
    Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06",
    Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12",
  };
  const match = label.match(/^(\d{2}) (\w{3}) (\d{4})$/);
  if (!match) return "";
  const month = months[match[2]];
  return month ? `${match[3]}-${month}-${match[1]}` : "";
}

function ReadonlyAssociatedVolumePanel() {
  type VolumeTab = "Monthly" | "Daily" | "Per-slot";
  const [tab, setTab] = useState<VolumeTab>("Monthly");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [draftDateFrom, setDraftDateFrom] = useState("");
  const [draftDateTo, setDraftDateTo] = useState("");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const controlStyle: React.CSSProperties = { height: 36, boxSizing: "border-box", border: `1px solid ${line}`, borderRadius: 7, padding: "0 10px", fontFamily: "inherit", fontSize: 13, color: ink, background: "#fff" };
  const sections: Record<VolumeTab, { title: string; columns: string[]; rows: string[][] }> = {
    Monthly: {
      title: "Monthly Volume View",
      columns: ["Month", "Actual Volume"],
      rows: [
        ["Jul 2026", "49,800"],
        ["Aug 2026", "51,200"],
        ["Sep 2026", "58,900"],
        ["Oct 2026", "61,400"],
      ],
    },
    Daily: {
      title: "Daily Volume View",
      columns: ["Date", "Day", "Actual Volume"],
      rows: [
        ["09 Mar 2026", "Monday", "7,860"],
        ["10 Mar 2026", "Tuesday", "8,240"],
        ["11 Mar 2026", "Wednesday", "7,980"],
        ["12 Mar 2026", "Thursday", "8,105"],
        ["13 Mar 2026", "Friday", "7,920"],
        ["16 Mar 2026", "Monday", "8,050"],
      ],
    },
    "Per-slot": {
      title: "Per-slot Volume View",
      columns: ["Date", "Slot", "Actual Volume"],
      rows: [
        ["09 Mar 2026", "09:00-09:30", "1,245"],
        ["09 Mar 2026", "09:30-10:00", "1,046"],
        ["09 Mar 2026", "10:00-10:30", "980"],
        ["09 Mar 2026", "10:30-11:00", "1,102"],
        ["10 Mar 2026", "09:00-09:30", "1,180"],
        ["10 Mar 2026", "09:30-10:00", "1,010"],
      ],
    },
  };
  const section = sections[tab];
  const supportsDateFilter = tab === "Daily" || tab === "Per-slot";
  const dateIndex = section.columns.indexOf("Date");
  const filteredRows = section.rows.filter((row) => {
    if (supportsDateFilter && dateIndex >= 0) {
      const rowDate = volumeDisplayDateValue(row[dateIndex] ?? "");
      if (dateFrom && (!rowDate || rowDate < dateFrom)) return false;
      if (dateTo && (!rowDate || rowDate > dateTo)) return false;
    }
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const visibleRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);
  const advancedFilterCount = supportsDateFilter ? Number(Boolean(dateFrom || dateTo)) : 0;
  const hasActiveFilters = Boolean(dateFrom || dateTo);
  const switchTab = (next: VolumeTab) => {
    setTab(next);
    setDateFrom("");
    setDateTo("");
    setDraftDateFrom("");
    setDraftDateTo("");
    setMoreFiltersOpen(false);
    setPage(1);
  };
  const toggleMoreFilters = () => {
    if (!moreFiltersOpen) {
      setDraftDateFrom(dateFrom);
      setDraftDateTo(dateTo);
    }
    setMoreFiltersOpen((current) => !current);
  };
  const clearAdvancedDraft = () => {
    setDraftDateFrom("");
    setDraftDateTo("");
  };
  const applyAdvancedFilters = () => {
    setDateFrom(draftDateFrom);
    setDateTo(draftDateTo);
    setPage(1);
    setMoreFiltersOpen(false);
  };
  const clearAllFilters = () => {
    setDateFrom("");
    setDateTo("");
    setDraftDateFrom("");
    setDraftDateTo("");
    setPage(1);
  };

  return (
    <>
      <div style={{ display: "flex", borderBottom: `1px solid ${line}`, marginBottom: 14 }}>
        {(["Monthly", "Daily", "Per-slot"] as const).map((item) => (
          <button
            key={item}
            onClick={() => switchTab(item)}
            style={{
              border: "none",
              borderBottom: tab === item ? `2px solid ${teal}` : "2px solid transparent",
              background: "transparent",
              color: tab === item ? teal : muted,
              fontFamily: "inherit",
              fontSize: 13,
              fontWeight: tab === item ? 700 : 400,
              padding: "9px 14px",
              cursor: "pointer",
            }}
          >
            {item}
          </button>
        ))}
      </div>
      <Panel>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{section.title}</h3>
            <span style={{ color: muted, fontSize: 12 }}>{filteredRows.length} records</span>
          </div>
          {hasActiveFilters && <button onClick={clearAllFilters} style={{ border: "none", background: "transparent", color: teal, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Clear All</button>}
        </div>
        {supportsDateFilter && (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
            <Btn onClick={toggleMoreFilters} style={{ height: 36, minHeight: 36 }}>
              <Filter size={14} />More Filters{advancedFilterCount ? ` (${advancedFilterCount})` : ""}
            </Btn>
          </div>
        )}
        {supportsDateFilter && moreFiltersOpen && (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, marginBottom: 12, border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
            <F label="Date From">
              <input type="date" value={draftDateFrom} onChange={(e) => setDraftDateFrom(e.target.value)} style={{ ...controlStyle, width: 180 }} />
            </F>
            <F label="Date To">
              <input type="date" value={draftDateTo} onChange={(e) => setDraftDateTo(e.target.value)} style={{ ...controlStyle, width: 180 }} />
            </F>
            <Btn onClick={clearAdvancedDraft} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
            <Btn variant="primary" onClick={applyAdvancedFilters} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
          </div>
        )}
        {advancedFilterCount > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            {dateFrom && <button onClick={() => { setDateFrom(""); setDraftDateFrom(""); setPage(1); }} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Date after: {dateFrom} ×</button>}
            {dateTo && <button onClick={() => { setDateTo(""); setDraftDateTo(""); setPage(1); }} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Date before: {dateTo} ×</button>}
          </div>
        )}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr>{section.columns.map((column) => <Th key={column}>{column}</Th>)}</tr></thead>
            <tbody>
              {visibleRows.length === 0 ? (
                <tr><td colSpan={section.columns.length} style={{ padding: 16, textAlign: "center", color: muted, fontSize: 13 }}>No volume rows found.</td></tr>
              ) : visibleRows.map((row, index) => (
                <tr key={`${tab}-${index}-${row[0]}-${row[1]}`}>
                  {row.map((cell, cellIndex) => (
                    <Td key={`${cell}-${cellIndex}`}>{cell}</Td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <VolumePager
          total={filteredRows.length}
          label={`${tab} rows`}
          page={Math.min(page, totalPages)}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        />
      </Panel>
    </>
  );
}

const MANUAL_MEDIAN_DEMO_FILES: SupportFileItem[] = [
  { id: "sf-1", name: "timing-study-summary.pdf", size: "240 KB", progress: 100, status: "done" },
  { id: "sf-2", name: "supervisor-override-note.xlsx", size: "86 KB", progress: 100, status: "done" },
];

type MedianSnapshot = {
  source: MedianSourceMode;
  systemMedian: string;
  manualMedian: string;
  reason: string;
  supportFiles: SupportFileItem[];
};

/** Per-scenario TMS median mock — mix of System / Manual so Associated Data is not identical. */
function scenarioMedianSnapshot(scenarioId?: string): MedianSnapshot {
  switch (scenarioId) {
    case "S1":
      return { source: "system", systemMedian: "168", manualMedian: "", reason: "", supportFiles: [] };
    case "S2":
      return { source: "system", systemMedian: "141", manualMedian: "", reason: "", supportFiles: [] };
    case "S3":
      return {
        source: "manual",
        systemMedian: "142",
        manualMedian: "155",
        reason: "System sample under-represents complex RFI cases in this period; timed study used instead.",
        supportFiles: MANUAL_MEDIAN_DEMO_FILES,
      };
    case "S4":
      return {
        source: "manual",
        systemMedian: "146",
        manualMedian: "168",
        reason: "System median depressed by cycle-time outliers on exception handling; timed study used for this scenario.",
        supportFiles: MANUAL_MEDIAN_DEMO_FILES,
      };
    case "S6":
      return {
        source: "manual",
        systemMedian: "140",
        manualMedian: "152",
        reason: "Weekend-shift mix not reflected in rolling TMS median; supervisor override with supporting evidence.",
        supportFiles: [MANUAL_MEDIAN_DEMO_FILES[0]],
      };
    case "S5":
    default:
      return { source: "system", systemMedian: "142", manualMedian: "", reason: "", supportFiles: [] };
  }
}

function medianSnapshotDisplay(snap: MedianSnapshot): string {
  return snap.source === "manual"
    ? `${snap.manualMedian.trim() || "—"}s`
    : `${snap.systemMedian.trim() || "—"}s`;
}

type SubmissionDemo = {
  exerciseNo: string;
  scenarioId: string;
  toolkit: string;
  submittedBy: string;
  submittedOn: string;
  capacityCreation: string;
  rsHC: string;
  risk: string;
  reviewStage: string;
  reviewer: string;
  previousStep: string;
};

function getSubmissionDemo(exerciseNo?: string): SubmissionDemo {
  const demos: Record<string, SubmissionDemo> = {
    "RST-Q3-CHN-001": {
      exerciseNo: "RST-Q3-CHN-001", scenarioId: "S5", toolkit: "Bank Rec Manual Check",
      submittedBy: "Chen Wei", submittedOn: "22 Jul 2026", capacityCreation: "+0.1", rsHC: "8.6",
      risk: "TMS sample coverage", reviewStage: "Manager Review", reviewer: "Grace Li", previousStep: "Submitted",
    },
    "RST-Q3-CHN-004": {
      exerciseNo: "RST-Q3-CHN-004", scenarioId: "S3", toolkit: "Booking Amendment Desk",
      submittedBy: "Mei Lin", submittedOn: "17 Jul 2026", capacityCreation: "-8.5", rsHC: "10.0",
      risk: "SLA risk", reviewStage: "Manager Review", reviewer: "Grace Li", previousStep: "Submitted",
    },
    "RST-Q3-CHN-007": {
      exerciseNo: "RST-Q3-CHN-007", scenarioId: "S1", toolkit: "AP Classification Desk",
      submittedBy: "Zhang Wei", submittedOn: "23 Jul 2026", capacityCreation: "+0.5", rsHC: "10.0",
      risk: "Volume mismatch", reviewStage: "Manager Review", reviewer: "Grace Li", previousStep: "Submitted",
    },
    "RST-Q3-CHN-011": {
      exerciseNo: "RST-Q3-CHN-011", scenarioId: "S4", toolkit: "Bank Rec Auto Exception",
      submittedBy: "Liu Yan", submittedOn: "19 Jul 2026", capacityCreation: "+0.3", rsHC: "8.5",
      risk: "Cycle-time outlier", reviewStage: "Center Delivery Head Review", reviewer: "Ramesh Kumar", previousStep: "Manager approved",
    },
    "RST-Q3-CHN-014": {
      exerciseNo: "RST-Q3-CHN-014", scenarioId: "S6", toolkit: "Bank Rec Manual Check",
      submittedBy: "Wang Hui", submittedOn: "20 Jul 2026", capacityCreation: "+0.2", rsHC: "8.6",
      risk: "No material risk", reviewStage: "Local Transformation Head Review", reviewer: "Allen HE", previousStep: "Center Delivery Head approved",
    },
    "RST-Q3-CHN-018": {
      exerciseNo: "RST-Q3-CHN-018", scenarioId: "S2", toolkit: "Booking Amendment Desk",
      submittedBy: "Sun Li", submittedOn: "21 Jul 2026", capacityCreation: "-1.2", rsHC: "16.5",
      risk: "Forecast variance", reviewStage: "Manager Review", reviewer: "Grace Li", previousStep: "Submitted",
    },
    "RST-Q3-CHN-009": {
      exerciseNo: "RST-Q3-CHN-009", scenarioId: "S3", toolkit: "Bank Rec Manual Check",
      submittedBy: "Chen Wei", submittedOn: "23 Jul 2026", capacityCreation: "-1.3", rsHC: "10.0",
      risk: "SLA fail", reviewStage: "Manager Review", reviewer: "Grace Li", previousStep: "Submitted",
    },
    "RST-Q2-CHN-003": {
      exerciseNo: "RST-Q2-CHN-003", scenarioId: "S4", toolkit: "Bank Rec Manual Check",
      submittedBy: "Chen Wei", submittedOn: "12 May 2026", capacityCreation: "+0.3", rsHC: "8.5",
      risk: "Cycle-time outlier", reviewStage: "Validated", reviewer: "Allen HE", previousStep: "Local Transformation Head approved",
    },
    "RST-Q2-CHN-009": {
      exerciseNo: "RST-Q2-CHN-009", scenarioId: "S3", toolkit: "Bank Rec Manual Check",
      submittedBy: "Mei Lin", submittedOn: "28 May 2026", capacityCreation: "-1.3", rsHC: "10.0",
      risk: "SLA risk", reviewStage: "Rejected", reviewer: "Allen HE", previousStep: "Returned",
    },
    "RST-Q1-CHN-015": {
      exerciseNo: "RST-Q1-CHN-015", scenarioId: "S5", toolkit: "Bank Rec Manual Check",
      submittedBy: "Zhang Wei", submittedOn: "10 Feb 2026", capacityCreation: "+0.1", rsHC: "8.6",
      risk: "TMS sample coverage", reviewStage: "Validated", reviewer: "Allen HE", previousStep: "Local Transformation Head approved",
    },
  };
  return demos[exerciseNo ?? ""] ?? demos["RST-Q3-CHN-011"];
}

/** Read-only TMS detail: same layout as editable Edit modal (sessions) for System; Manual form for Manual. */
function ReadonlyAssociatedTMSDetail({ scenarioId }: { scenarioId?: string }) {
  const snapshot = scenarioMedianSnapshot(scenarioId);
  const [supportFiles, setSupportFiles] = useState<SupportFileItem[]>(snapshot.supportFiles);
  useEffect(() => {
    setSupportFiles(scenarioMedianSnapshot(scenarioId).supportFiles);
  }, [scenarioId]);

  if (snapshot.source === "manual") {
    return (
      <ScenarioTMSTabContent
        readOnly
        source={snapshot.source}
        manualMedian={snapshot.manualMedian}
        reason={snapshot.reason}
        supportFiles={supportFiles}
        onFilesChange={setSupportFiles}
        radioName={`readonly-tms-detail-${scenarioId ?? "default"}`}
      />
    );
  }

  return <ReadonlyAssociatedTMSSessionsPanel />;
}

function ReadonlyAssociatedTMSSessionsPanel() {
  const subtaskOptions = ["Manual match", "RFI follow-up", "Posting check"];
  const [sessionFilter, setSessionFilter] = useState("");
  const [referenceFilter, setReferenceFilter] = useState("");
  const [selectedSubtasks, setSelectedSubtasks] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [draftDateFrom, setDraftDateFrom] = useState("");
  const [draftDateTo, setDraftDateTo] = useState("");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const controlStyle: React.CSSProperties = { height: 36, boxSizing: "border-box", border: `1px solid ${line}`, borderRadius: 7, padding: "0 10px", fontFamily: "inherit", fontSize: 13, color: ink, background: "#fff" };
  const filtered = SUPERVISOR_TMS_SESSIONS.filter((row) => {
    const sessionDate = tmsSessionDateValue(row);
    return row.id.toLowerCase().includes(sessionFilter.toLowerCase()) &&
      row.ref.toLowerCase().includes(referenceFilter.toLowerCase()) &&
      (selectedSubtasks.length === 0 || selectedSubtasks.includes(row.pl4)) &&
      (!dateFrom || sessionDate >= dateFrom) &&
      (!dateTo || sessionDate <= dateTo);
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const advancedFilterCount = Number(Boolean(dateFrom || dateTo));
  const hasActiveFilters = Boolean(sessionFilter || referenceFilter || selectedSubtasks.length > 0 || dateFrom || dateTo);
  const toggleMoreFilters = () => {
    if (!moreFiltersOpen) {
      setDraftDateFrom(dateFrom);
      setDraftDateTo(dateTo);
    }
    setMoreFiltersOpen((current) => !current);
  };
  const clearAdvancedDraft = () => {
    setDraftDateFrom("");
    setDraftDateTo("");
  };
  const applyAdvancedFilters = () => {
    setDateFrom(draftDateFrom);
    setDateTo(draftDateTo);
    setPage(1);
    setMoreFiltersOpen(false);
  };
  const clearAllFilters = () => {
    setSessionFilter("");
    setReferenceFilter("");
    setSelectedSubtasks([]);
    setDateFrom("");
    setDateTo("");
    setDraftDateFrom("");
    setDraftDateTo("");
    setPage(1);
  };

  return (
    <Panel style={{ marginBottom: 0 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>TMS Sessions</h3>
          <span style={{ color: muted, fontSize: 12 }}>{filtered.length} records</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {hasActiveFilters && <button onClick={clearAllFilters} style={{ border: "none", background: "transparent", color: teal, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Clear All</button>}
          <Btn>Download Raw Granular TMS Data</Btn>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <F label="Subtask">
          <CheckboxMultiSelect
            options={subtaskOptions}
            value={selectedSubtasks}
            onChange={(value) => { setSelectedSubtasks(value); setPage(1); }}
            placeholder="All subtasks"
            width={220}
            formatValue={(value) => `${value.length} subtask${value.length > 1 ? "s" : ""} selected`}
          />
        </F>
        <F label="Session No">
          <input value={sessionFilter} onChange={(e) => { setSessionFilter(e.target.value); setPage(1); }} style={{ ...controlStyle, width: 200 }} />
        </F>
        <F label="Reference">
          <input value={referenceFilter} onChange={(e) => { setReferenceFilter(e.target.value); setPage(1); }} style={{ ...controlStyle, width: 180 }} />
        </F>
        <Btn onClick={toggleMoreFilters} style={{ height: 36, minHeight: 36 }}><Filter size={14} />More Filters{advancedFilterCount ? ` (${advancedFilterCount})` : ""}</Btn>
      </div>
      {moreFiltersOpen && (
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, marginBottom: 12, border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
          <F label="Session Date From">
            <input type="date" value={draftDateFrom} onChange={(e) => setDraftDateFrom(e.target.value)} style={{ ...controlStyle, width: 180 }} />
          </F>
          <F label="Session Date To">
            <input type="date" value={draftDateTo} onChange={(e) => setDraftDateTo(e.target.value)} style={{ ...controlStyle, width: 180 }} />
          </F>
          <Btn onClick={clearAdvancedDraft} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
          <Btn variant="primary" onClick={applyAdvancedFilters} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
        </div>
      )}
      {advancedFilterCount > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          {dateFrom && <button onClick={() => { setDateFrom(""); setDraftDateFrom(""); setPage(1); }} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Date after: {dateFrom} ×</button>}
          {dateTo && <button onClick={() => { setDateTo(""); setDraftDateTo(""); setPage(1); }} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Date before: {dateTo} ×</button>}
        </div>
      )}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, minWidth: 1080 }}>
          <thead>
            <tr>
              <Th>Session No</Th><Th>Agent</Th><Th>Toolkit</Th><Th>Subtask</Th><Th>Start</Th><Th>End</Th>
              <Th>Duration</Th><Th>Cycle Time</Th><Th>Reference</Th><Th>Volume</Th><Th>Remarks</Th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.length === 0 ? (
              <tr><td colSpan={11} style={{ padding: 16, textAlign: "center", color: muted, fontSize: 13 }}>No sessions found.</td></tr>
            ) : visibleRows.map((row) => (
              <tr key={row.id}>
                <Td style={{ fontSize: 12 }}>{row.id}</Td>
                <Td>{row.agent}</Td>
                <Td>{row.toolkit}</Td>
                <Td>{row.pl4}</Td>
                <Td>{row.start}</Td>
                <Td>{row.end}</Td>
                <Td>{row.dur}</Td>
                <Td>{row.ct}</Td>
                <Td>{row.ref}</Td>
                <Td>{row.vol}</Td>
                <Td style={{ color: row.remarks ? ink : muted }}>{row.remarks || "—"}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <VolumePager
        total={filtered.length}
        label="TMS sessions"
        page={Math.min(page, totalPages)}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
      />
    </Panel>
  );
}

function AssociatedTMSData({
  toolkit: _,
  onEdit,
  embedded = false,
}: {
  toolkit?: string;
  onEdit?: () => void;
  embedded?: boolean;
}) {
  const metrics = (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>TMS Metrics</h3>
        {onEdit && <Btn onClick={onEdit}>Edit</Btn>}
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr><Th>Metric</Th><Th>Value</Th><Th>Description</Th></tr>
        </thead>
        <tbody>
          {[
            ["Median cycle time", "142s", "Used for simulation"],
            ["Accepted records", "412", "After outlier exclusion"],
            ["Volume sampled", "76%", "Target >= 80% of week volume"],
            ["Sample week", "W11", "39.6k / 52.0k volume"],
          ].map((row) => (
            <tr key={row[0]}>
              <Td>{row[0]}</Td>
              <Td style={{ fontWeight: 600, color: row[0] === "Volume sampled" ? warn : ink }}>{row[1]}</Td>
              <Td style={{ color: muted }}>{row[2]}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
  const chart = (
    <>
      <PanelH3>Cycle Time Control Chart</PanelH3>
      <div style={{ height: 180, border: `1px solid ${line}`, borderRadius: 8, background: "#fff", position: "relative", overflow: "hidden" }}>
        <svg style={{ position: "absolute", inset: "12px 16px 16px 16px" }} viewBox="0 0 600 156" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" y1="30" x2="600" y2="30" stroke={bad} strokeDasharray="5 5" strokeWidth="2" />
          <line x1="0" y1="78" x2="600" y2="78" stroke={teal} strokeWidth="2" />
          <line x1="0" y1="126" x2="600" y2="126" stroke={bad} strokeDasharray="5 5" strokeWidth="2" />
          <polyline points="0,82 55,74 110,78 165,70 220,86 275,76 330,72 385,96 440,64 495,80 550,75 600,77" fill="none" stroke={ink} strokeWidth="3" />
          <circle cx="385" cy="96" r="5" fill={warn} />
          <circle cx="440" cy="64" r="5" fill={warn} />
        </svg>
      </div>
      <div style={{ display: "flex", gap: 14, marginTop: 10, flexWrap: "wrap" }}>
        {[{ c: ink, l: "Daily median" }, { c: teal, l: "Rolling median" }, { c: bad, l: "Control limit" }].map((k) => (
          <span key={k.l} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: muted }}>
            <span style={{ width: 18, height: 8, borderRadius: 2, background: k.c, display: "inline-block" }} />{k.l}
          </span>
        ))}
      </div>
    </>
  );

  if (embedded) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div>{metrics}</div>
        <div>{chart}</div>
      </div>
    );
  }

  return (
    <>
      <Panel style={{ marginBottom: 14 }}>{metrics}</Panel>
      <Panel style={{ marginTop: 14 }}>{chart}</Panel>
    </>
  );
}

function tmsSessionDateValue(row: TMSSessionRow): string {
  const match = row.id.match(/(\d{8})/);
  if (!match) return "";
  const raw = match[1];
  return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
}

function SupTMS({ toolkit, hidePageActions = false, readOnly = false, simulationNote }: { toolkit: string; hidePageActions?: boolean; readOnly?: boolean; simulationNote?: string }) {
  const toolkitReady = Boolean(toolkit && toolkitMeta[toolkit]);
  const agentOptions = ["Ravi Kumar", "Mei Lin", "Arjun Patel"];
  const subtaskOptions = ["Manual match", "RFI follow-up", "Posting check"];
  const [sessionFilter, setSessionFilter] = useState("");
  const [referenceFilter, setReferenceFilter] = useState("");
  const [selectedAgents, setSelectedAgents] = useState<string[]>([]);
  const [selectedSubtasks, setSelectedSubtasks] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [draftDateFrom, setDraftDateFrom] = useState("");
  const [draftDateTo, setDraftDateTo] = useState("");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [rows, setRows] = useState<TMSSessionRow[]>(SUPERVISOR_TMS_SESSIONS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  if (!toolkitReady) {
    return (
      <>
        {!hidePageActions && <PageHead />}
        <ToolkitRequiredState />
      </>
    );
  }

  const filtered = rows.filter((row) => {
    const sessionDate = tmsSessionDateValue(row);
    return row.id.toLowerCase().includes(sessionFilter.toLowerCase()) &&
      row.ref.toLowerCase().includes(referenceFilter.toLowerCase()) &&
      (selectedAgents.length === 0 || selectedAgents.includes(row.agent ?? "")) &&
      (selectedSubtasks.length === 0 || selectedSubtasks.includes(row.pl4)) &&
      (!dateFrom || sessionDate >= dateFrom) &&
      (!dateTo || sessionDate <= dateTo);
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const deleteRow = (id: string) => setRows((current) => current.filter((row) => row.id !== id));
  const controlStyle: React.CSSProperties = { height: 36, boxSizing: "border-box", border: `1px solid ${line}`, borderRadius: 7, padding: "0 10px", fontFamily: "inherit", fontSize: 13, color: ink, background: "#fff" };
  const advancedFilterCount = Number(Boolean(dateFrom || dateTo));
  const hasActiveFilters = Boolean(sessionFilter || referenceFilter || selectedAgents.length > 0 || selectedSubtasks.length > 0 || dateFrom || dateTo);
  const toggleMoreFilters = () => {
    if (!moreFiltersOpen) {
      setDraftDateFrom(dateFrom);
      setDraftDateTo(dateTo);
    }
    setMoreFiltersOpen((current) => !current);
  };
  const clearAdvancedDraft = () => {
    setDraftDateFrom("");
    setDraftDateTo("");
  };
  const applyAdvancedFilters = () => {
    setDateFrom(draftDateFrom);
    setDateTo(draftDateTo);
    setPage(1);
    setMoreFiltersOpen(false);
  };
  const clearAllFilters = () => {
    setSessionFilter("");
    setReferenceFilter("");
    setSelectedAgents([]);
    setSelectedSubtasks([]);
    setDateFrom("");
    setDateTo("");
    setDraftDateFrom("");
    setDraftDateTo("");
    setPage(1);
  };

  return (
    <>
      {!hidePageActions && <PageHead right={<Btn>Download Raw Granular TMS Data</Btn>} />}
      {simulationNote && (
        <div style={{ marginBottom: 14 }}>
          <Callout>{simulationNote}. Session list and control-chart evidence below are for reference only.</Callout>
        </div>
      )}
      <Grid cols="2" style={{ marginBottom: 14, maxWidth: 660 }}>
        <Metric label="Sessions" value={rows.length.toLocaleString()} hint="Timing entries for this toolkit" />
        <Metric label="Median cycle time" value="4.2 min" hint="Baseline used for simulation" />
      </Grid>
      <Panel>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>TMS Sessions</h3>
            <span style={{ color: muted, fontSize: 12 }}>{filtered.length} records</span>
          </div>
          {hasActiveFilters && <button onClick={clearAllFilters} style={{ border: "none", background: "transparent", color: teal, fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Clear All</button>}
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
          <F label="Agent">
            <CheckboxMultiSelect
              options={agentOptions}
              value={selectedAgents}
              onChange={(value) => { setSelectedAgents(value); setPage(1); }}
              placeholder="All agents"
              width={220}
              formatValue={(value) => `${value.length} agent${value.length > 1 ? "s" : ""} selected`}
            />
          </F>
          <F label="Subtask">
            <CheckboxMultiSelect
              options={subtaskOptions}
              value={selectedSubtasks}
              onChange={(value) => { setSelectedSubtasks(value); setPage(1); }}
              placeholder="All subtasks"
              width={220}
              formatValue={(value) => `${value.length} subtask${value.length > 1 ? "s" : ""} selected`}
            />
          </F>
          <F label="Session No">
            <input value={sessionFilter} onChange={(e) => { setSessionFilter(e.target.value); setPage(1); }} style={{ ...controlStyle, width: 200 }} />
          </F>
          <F label="Reference">
            <input value={referenceFilter} onChange={(e) => { setReferenceFilter(e.target.value); setPage(1); }} style={{ ...controlStyle, width: 180 }} />
          </F>
          <Btn onClick={toggleMoreFilters} style={{ height: 36, minHeight: 36 }}><Filter size={14} />More Filters{advancedFilterCount ? ` (${advancedFilterCount})` : ""}</Btn>
        </div>
        {moreFiltersOpen && <div style={{ display: "flex", alignItems: "flex-end", gap: 10, flexWrap: "wrap", padding: 12, marginBottom: 12, border: `1px solid ${line}`, borderRadius: 7, background: bg }}>
          <F label="Session Date From">
            <input type="date" value={draftDateFrom} onChange={(e) => setDraftDateFrom(e.target.value)} style={{ ...controlStyle, width: 180 }} />
          </F>
          <F label="Session Date To">
            <input type="date" value={draftDateTo} onChange={(e) => setDraftDateTo(e.target.value)} style={{ ...controlStyle, width: 180 }} />
          </F>
          <Btn onClick={clearAdvancedDraft} style={{ height: 36, minHeight: 36 }}>Clear</Btn>
          <Btn variant="primary" onClick={applyAdvancedFilters} style={{ height: 36, minHeight: 36 }}>Apply Filters</Btn>
        </div>}
        {advancedFilterCount > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            {dateFrom && <button onClick={() => { setDateFrom(""); setDraftDateFrom(""); setPage(1); }} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Date after: {dateFrom} ×</button>}
            {dateTo && <button onClick={() => { setDateTo(""); setDraftDateTo(""); setPage(1); }} style={{ border: `1px solid ${line}`, borderRadius: 999, padding: "5px 9px", background: "#fff", color: ink, fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>Date before: {dateTo} ×</button>}
          </div>
        )}
        <TMSSessionsTable rows={visibleRows} showAgent onDelete={deleteRow} readOnly={readOnly} />
        <VolumePager
          total={filtered.length}
          label="TMS sessions"
          page={Math.min(page, totalPages)}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
        />
      </Panel>
    </>
  );
}

const supportData: Record<string, string[][]> = {
  "Bank Rec Manual Check": [
    ["Quality Control", "Case audit", "Weekly", "80", "Cases", "12", "832", "0.51", "Rotational QA sampling"],
    ["Reporting", "SKPI pack", "Monthly", "4", "Packs", "180", "144", "0.09", "Includes leadership review prep"],
    ["Communication", "Client query support", "Daily", "12", "Queries", "15", "744", "0.46", "Business follow-up outside core production"],
    ["Training", "New joiner coaching", "Weekly", "6", "Sessions", "45", "234", "0.14", "Initial nesting support"],
  ],
  "Bank Rec Auto Exception": [
    ["Quality Control", "Exception review", "Daily", "40", "Cases", "8", "416", "0.26", "Auto-flagged exception sampling"],
    ["Reporting", "Daily exception report", "Daily", "1", "Reports", "30", "186", "0.11", "Sent to team lead"],
  ],
  "AP Classification Desk": [
    ["Communication", "Vendor query handling", "Daily", "20", "Queries", "10", "520", "0.32", "Inbound vendor escalations"],
    ["Training", "Classification guideline refresh", "Monthly", "1", "Sessions", "60", "12", "0.01", "Quarterly process updates"],
    ["Quality Control", "Invoice audit", "Weekly", "50", "Invoices", "10", "520", "0.32", "Sample-based audit"],
  ],
  "Booking Amendment Desk": [
    ["Communication", "Agent follow-up", "Daily", "15", "Cases", "12", "468", "0.29", "Amendment confirmation loop"],
    ["Reporting", "Amendment summary", "Weekly", "1", "Reports", "45", "117", "0.07", "Sent to operations manager"],
  ],
};

type SupportRow = { id: number; data: string[] };

function SupSupport({ toolkit, onToolkitChange: _, hidePageActions = false, readOnly = false }: {
  toolkit: string;
  onToolkitChange: (v: string) => void;
  hidePageActions?: boolean;
  readOnly?: boolean;
}) {
  const [rows, setRows] = useState<SupportRow[] | null>(
    toolkit ? (supportData[toolkit] ?? []).map((r, i) => ({ id: i + 1, data: r })) : null
  );
  const [addingId, setAddingId] = useState<number | null>(null);

  const addRow = () => {
    if (addingId !== null) return;
    const id = Date.now();
    setRows((prev) => prev ? [...prev, { id, data: ["", "", "", "", "", "", "", "", ""] }] : prev);
    setAddingId(id);
  };

  const deleteRow = (id: number) => setRows((prev) => prev ? prev.filter((r) => r.id !== id) : prev);
  const updateAddingCell = (index: number, value: string) => {
    setRows((prev) => prev?.map((row) => row.id === addingId
      ? { ...row, data: row.data.map((cell, i) => i === index ? value : cell) }
      : row) ?? prev);
  };
  const cancelAdd = () => {
    if (addingId !== null) deleteRow(addingId);
    setAddingId(null);
  };

  const totalFTE   = rows ? rows.reduce((s, r) => s + (parseFloat(r.data[7]) || 0), 0).toFixed(2) : "—";

  if (!rows) {
    return (
      <>
        {!hidePageActions && <PageHead />}
        <ToolkitRequiredState />
      </>
    );
  }

  return (
    <>
      {!hidePageActions && (
        <PageHead right={
          <Btn>Download</Btn>
        } />
      )}

      <div style={{ marginBottom: 14, maxWidth: 320 }}>
        <Metric label="Total support FTE" value={totalFTE} hint="Summed from registry" />
      </div>
      <Panel>
        <h3 style={{ margin: "0 0 12px", fontSize: 15, fontWeight: 700 }}>Workload Registry</h3>
        {!readOnly && (
          <div style={{ marginBottom: 10 }}>
            <Btn onClick={addRow}>Add Workload</Btn>
          </div>
        )}
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr><Th>Category</Th><Th>Activity</Th><Th>Frequency</Th><Th>Volume</Th><Th>UOM</Th><Th>Mins / unit</Th><Th>Hours / year</Th><Th>FTE</Th><Th>Comments</Th>{!readOnly && <Th>Action</Th>}</tr></thead>
          <tbody>
            {rows.map((row) => {
              const isAdding = !readOnly && addingId === row.id;
              return (
              <tr key={row.id} style={{ background: isAdding ? "#f8fbfc" : undefined }}>
                {row.data.map((c, j) => (
                  <Td key={j}>
                    {isAdding ? (
                      <input
                        value={c}
                        onChange={(e) => updateAddingCell(j, e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") setAddingId(null); if (e.key === "Escape") cancelAdd(); }}
                        placeholder={["Category","Activity","Frequency","Volume","UOM","Mins/unit","Hrs/yr","FTE","Comments"][j]}
                        style={{ width: "100%", border: `1px solid ${teal}`, borderRadius: 4, padding: "3px 6px", fontSize: 13, fontFamily: "inherit", outline: "none" }}
                      />
                    ) : c}
                  </Td>
                ))}
                {!readOnly && (
                  <Td>
                    {isAdding ? (
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn onClick={() => setAddingId(null)}>Confirm</Btn>
                        <Btn onClick={cancelAdd}>Cancel</Btn>
                      </div>
                    ) : (
                      <Btn onClick={() => deleteRow(row.id)}>Delete</Btn>
                    )}
                  </Td>
                )}
              </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan={readOnly ? 9 : 10} style={{ padding: "20px 10px", textAlign: "center", color: muted, fontSize: 13, fontStyle: "italic" }}>No support rows{readOnly ? "." : ' — click "Add Workload" to begin.'}</td></tr>
            )}
          </tbody>
        </table>
      </Panel>
    </>
  );
}

type HolidayRow = { id: number; date: string; description: string; country: string; source: "Auto" | "Custom"; treatment: string };
const INITIAL_HOLIDAYS: HolidayRow[] = [
  { id: 1, date: "01 May 2026", description: "Labor Day",             country: "China", source: "Auto",   treatment: "Non-working day" },
  { id: 2, date: "19 Jun 2026", description: "Dragon Boat Festival",  country: "China", source: "Auto",   treatment: "Non-working day" },
  { id: 3, date: "01 Oct 2026", description: "National Day",          country: "China", source: "Auto",   treatment: "Non-working day" },
  { id: 4, date: "15 Oct 2026", description: "Local site closure",    country: "China", source: "Custom", treatment: "Non-working day" },
];

/** Associated Data → Calendar tab summary (edit + read-only). */
function ScenarioAssociatedCalendarSummary({
  countryBaseline = "China auto-generated",
  holidayDays = INITIAL_HOLIDAYS.length,
  onEdit,
}: {
  countryBaseline?: string;
  holidayDays?: number;
  onEdit?: () => void;
}) {
  return (
    <>
      {onEdit && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 10 }}>
          <Btn onClick={onEdit}>Edit</Btn>
        </div>
      )}
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <tbody>
          <tr>
            <Td style={{ color: muted, width: "32%" }}>Country Baseline</Td>
            <Td>{countryBaseline}</Td>
          </tr>
          <tr>
            <Td style={{ color: muted }}>Holiday days</Td>
            <Td style={{ fontWeight: 600 }}>{holidayDays}</Td>
          </tr>
        </tbody>
      </table>
    </>
  );
}

function SupCalendar({ toolkit, hidePageActions = false, readOnly = false }: { toolkit: string; hidePageActions?: boolean; readOnly?: boolean }) {
  const toolkitReady = Boolean(toolkit && toolkitMeta[toolkit]);
  const [rows, setRows] = useState<HolidayRow[]>(INITIAL_HOLIDAYS);
  const [editId, setEditId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Partial<HolidayRow>>({});
  const nextId = () => Math.max(0, ...rows.map((r) => r.id)) + 1;

  const startEdit = (row: HolidayRow) => { setEditId(row.id); setDraft({ ...row }); };
  const cancelEdit = () => { setEditId(null); setDraft({}); };
  const commitEdit = () => {
    setRows((prev) => prev.map((r) => r.id === editId ? { ...r, ...draft } as HolidayRow : r));
    cancelEdit();
  };
  const deleteRow = (id: number) => setRows((prev) => prev.filter((r) => r.id !== id));
  const addRow = () => {
    const id = nextId();
    const newRow: HolidayRow = { id, date: "", description: "", country: "", source: "Custom", treatment: "Non-working day" };
    setRows((prev) => [...prev, newRow]);
    setEditId(id);
    setDraft({ ...newRow });
  };

  const cellInput = (field: keyof HolidayRow) => (
    <input
      value={(draft[field] as string) ?? ""}
      onChange={(e) => setDraft((d) => ({ ...d, [field]: e.target.value }))}
      onKeyDown={(e) => { if (e.key === "Enter") commitEdit(); if (e.key === "Escape") cancelEdit(); }}
      style={{ width: "100%", border: `1px solid ${teal}`, borderRadius: 4, padding: "3px 6px", fontSize: 13, fontFamily: "inherit", outline: "none" }}
    />
  );

  if (!toolkitReady) {
    return (
      <>
        {!hidePageActions && <PageHead />}
        <ToolkitRequiredState />
      </>
    );
  }

  return (
    <>
      {!hidePageActions && (
        <PageHead right={
          <Btn variant="primary" onClick={() => { if (editId !== null) commitEdit(); }}>Save</Btn>
        } />
      )}
      <div style={{ marginBottom: 14, maxWidth: 320 }}>
        <Metric label="Country Baseline" value="China" hint="Auto-generated from country calendar" />
      </div>
      <Panel>
        <h3 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 700 }}>Holiday List</h3>
        {!readOnly && (
          <div style={{ marginBottom: 10 }}>
            <Btn onClick={addRow}>Add Custom Holiday</Btn>
          </div>
        )}
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr><Th>Date</Th><Th>Description</Th><Th>Country</Th><Th>Source</Th><Th>Simulation treatment</Th>{!readOnly && <Th>Action</Th>}</tr></thead>
          <tbody>
            {rows.map((row) => {
              const isEditing = !readOnly && editId === row.id;
              return (
                <tr key={row.id} style={{ background: isEditing ? "#f8fbfc" : undefined }}>
                  <Td>{isEditing ? cellInput("date") : row.date}</Td>
                  <Td>{isEditing ? cellInput("description") : row.description}</Td>
                  <Td>{isEditing ? cellInput("country") : row.country}</Td>
                  <Td><Status v={row.source === "Auto" ? "good" : "warn"}>{row.source}</Status></Td>
                  <Td>{isEditing ? cellInput("treatment") : row.treatment}</Td>
                  {!readOnly && (
                    <Td>
                      <div style={{ display: "flex", gap: 6 }}>
                        {isEditing ? (
                          <>
                            <Btn onClick={commitEdit}>Confirm</Btn>
                            <Btn onClick={cancelEdit}>Cancel</Btn>
                          </>
                        ) : (
                          <>
                            <Btn onClick={() => startEdit(row)}>Edit</Btn>
                            {row.source === "Custom" && <Btn onClick={() => deleteRow(row.id)}>Delete</Btn>}
                          </>
                        )}
                      </div>
                    </Td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </>
  );
}

function VolumePager({ total, label, page, pageSize, onPageChange, onPageSizeChange }: {
  total: number;
  label: string;
  page?: number;
  pageSize?: number;
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}) {
  const [internalPage, setInternalPage] = useState(1);
  const [internalPageSize, setInternalPageSize] = useState(10);
  const activePage = page ?? internalPage;
  const activePageSize = pageSize ?? internalPageSize;
  const totalPages = Math.max(1, Math.ceil(total / activePageSize));
  const changePage = (nextPage: number) => {
    const safePage = Math.min(totalPages, Math.max(1, nextPage));
    onPageChange ? onPageChange(safePage) : setInternalPage(safePage);
  };
  const changePageSize = (nextPageSize: number) => {
    onPageSizeChange ? onPageSizeChange(nextPageSize) : setInternalPageSize(nextPageSize);
    changePage(1);
  };
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, color: muted, fontSize: 12, flexWrap: "wrap", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span>{label} · {total} rows</span>
        <span>Rows per page:</span>
        <select value={activePageSize} onChange={(e) => changePageSize(Number(e.target.value))} style={{ border: `1px solid ${line}`, borderRadius: 4, padding: "2px 6px", fontSize: 13, fontFamily: "inherit", background: "#fff" }}>
          {[10, 20, 50, 100].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <span style={{ minWidth: 60, textAlign: "center" }}>Page {activePage} / {totalPages}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Btn onClick={() => changePage(activePage - 1)}>Previous</Btn>
        <Btn onClick={() => changePage(activePage + 1)}>Next</Btn>
      </div>
    </div>
  );
}

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const DAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];

function nextMonthLabel(last: string): string {
  const [mon, yr] = last.split(" ");
  const idx = MONTH_NAMES.indexOf(mon);
  const next = (idx + 1) % 12;
  const nextYr = next === 0 ? String(Number(yr) + 1) : yr;
  return `${MONTH_NAMES[next]} ${nextYr}`;
}

function nextDateLabel(last: string): { date: string; day: string } {
  const parts = last.split(" ");
  const d = parseInt(parts[0], 10);
  const mon = parts[1];
  const yr = parseInt(parts[2], 10);
  const months: Record<string, number> = { Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11 };
  const dt = new Date(yr, months[mon], d + 1);
  const dd = String(dt.getDate()).padStart(2, "0");
  const mm = MONTH_NAMES[dt.getMonth()];
  const yy = dt.getFullYear();
  return { date: `${dd} ${mm} ${yy}`, day: DAY_NAMES[dt.getDay()] };
}

function nextSlotLabel(last: string): { date: string; slot: string } {
  const [datePart, slotPart] = last.split("|");
  const [start, end] = slotPart.split("-");
  const toMins = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const startMins = toMins(start) + 30;
  const endMins = toMins(end) + 30;
  if (endMins > 22 * 60) {
    const { date, day: _ } = nextDateLabel(datePart);
    return { date, slot: "09:00-09:30" };
  }
  return { date: datePart, slot: `${toTime(startMins)}-${toTime(endMins)}` };
}

type MonthRow = { id: number; month: string; volume: string };
type DayRow   = { id: number; date: string; day: string; volume: string };
type SlotRow  = { id: number; date: string; slot: string; volume: string };

const inpStyle: React.CSSProperties = { width: "100%", border: `1px solid ${line}`, borderRadius: 4, padding: "4px 6px", fontSize: 13, fontFamily: "inherit" };

function SupVolume({ toolkit = "", hidePageActions = false, readOnly = false }: { toolkit?: string; hidePageActions?: boolean; readOnly?: boolean } = {}) {
  const toolkitReady = Boolean(toolkit && toolkitMeta[toolkit]);
  const [tab, setTab] = useState<"Monthly" | "Daily" | "Per-slot">("Monthly");
  const tabs = ["Monthly", "Daily", "Per-slot"] as const;

  const [monthRows, setMonthRows] = useState<MonthRow[]>([
    { id: 1, month: "Jul 2026", volume: "49,800" },
    { id: 2, month: "Aug 2026", volume: "51,200" },
    { id: 3, month: "Sep 2026", volume: "58,900" },
    { id: 4, month: "Oct 2026", volume: "61,400" },
  ]);

  const [dayRows, setDayRows] = useState<DayRow[]>([
    { id: 1, date: "09 Mar 2026", day: "Monday",    volume: "7,860" },
    { id: 2, date: "10 Mar 2026", day: "Tuesday",   volume: "8,240" },
    { id: 3, date: "11 Mar 2026", day: "Wednesday", volume: "7,980" },
    { id: 4, date: "12 Mar 2026", day: "Thursday",  volume: "8,105" },
  ]);

  const [slotRows, setSlotRows] = useState<SlotRow[]>([
    { id: 1, date: "09 Mar 2026", slot: "09:00-09:30", volume: "1,245" },
    { id: 2, date: "09 Mar 2026", slot: "09:30-10:00", volume: "1,046" },
    { id: 3, date: "09 Mar 2026", slot: "10:00-10:30", volume: "980" },
    { id: 4, date: "09 Mar 2026", slot: "10:30-11:00", volume: "1,102" },
  ]);
  const [monthAddingId, setMonthAddingId] = useState<number | null>(null);
  const [dayAddingId, setDayAddingId] = useState<number | null>(null);
  const [slotAddingId, setSlotAddingId] = useState<number | null>(null);
  const [monthEditingId, setMonthEditingId] = useState<number | null>(null);
  const [dayEditingId, setDayEditingId] = useState<number | null>(null);
  const [slotEditingId, setSlotEditingId] = useState<number | null>(null);
  const [monthEditDraft, setMonthEditDraft] = useState("");
  const [dayEditDraft, setDayEditDraft] = useState("");
  const [slotEditDraft, setSlotEditDraft] = useState("");

  const addMonthRow = () => {
    if (monthAddingId !== null || monthEditingId !== null) return;
    const last = monthRows[monthRows.length - 1];
    const month = nextMonthLabel(last.month);
    const id = Date.now();
    setMonthRows((r) => [...r, { id, month, volume: "" }]);
    setMonthAddingId(id);
  };

  const addDayRow = () => {
    if (dayAddingId !== null || dayEditingId !== null) return;
    const last = dayRows[dayRows.length - 1];
    const { date, day } = nextDateLabel(last.date);
    const id = Date.now();
    setDayRows((r) => [...r, { id, date, day, volume: "" }]);
    setDayAddingId(id);
  };

  const addSlotRow = () => {
    if (slotAddingId !== null || slotEditingId !== null) return;
    const last = slotRows[slotRows.length - 1];
    const key = `${last.date}|${last.slot}`;
    const { date, slot } = nextSlotLabel(key);
    const id = Date.now();
    setSlotRows((r) => [...r, { id, date, slot, volume: "" }]);
    setSlotAddingId(id);
  };

  const panelHeader = (title: string, onAdd: () => void, onRemove: () => void, canRemove: boolean) => (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{title}</h3>
        {!readOnly && (
          <div style={{ display: "flex", gap: 8 }}>
            <Btn>Download Excel Template</Btn>
            <Btn variant="primary">Import Excel</Btn>
          </div>
        )}
      </div>
      {!readOnly && (
        <div style={{ marginBottom: 10, display: "flex", gap: 8 }}>
          <Btn onClick={onAdd}>Add Row</Btn>
          <Btn onClick={onRemove} disabled={!canRemove}>Remove Row</Btn>
        </div>
      )}
    </>
  );

  if (!toolkitReady) {
    return (
      <>
        {!hidePageActions && <PageHead />}
        <ToolkitRequiredState />
      </>
    );
  }

  return (
    <>
      {!hidePageActions && <PageHead />}
      <div style={{ display: "flex", borderBottom: `1px solid ${line}`, marginBottom: 14 }}>
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              border: "none",
              borderBottom: tab === t ? `2px solid ${teal}` : "2px solid transparent",
              background: "transparent",
              color: tab === t ? teal : muted,
              fontFamily: "inherit",
              fontSize: 13,
              fontWeight: tab === t ? 700 : 400,
              padding: "9px 14px",
              cursor: "pointer",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Monthly" && (
        <Panel>
          {panelHeader("Monthly Volume View", addMonthRow, () => setMonthRows((r) => r.slice(0, -1)), monthRows.length > 0)}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th>Month</Th><Th>Actual Volume</Th>{!readOnly && <Th>Action</Th>}</tr></thead>
            <tbody>
              {monthRows.map((r) => {
                const isAdding = !readOnly && monthAddingId === r.id;
                const isEditing = !readOnly && monthEditingId === r.id;
                const volumeEditable = isAdding || isEditing;
                return (
                <tr key={r.id} style={{ background: volumeEditable ? "#f8fbfc" : undefined }}>
                  <Td>{isAdding ? <input value={r.month} onChange={(e) => setMonthRows((rows) => rows.map((row) => row.id === r.id ? { ...row, month: e.target.value } : row))} style={{ ...inpStyle, borderColor: teal, outline: "none" }} /> : r.month}</Td>
                  <Td>
                    {volumeEditable ? (
                      <input
                        value={isEditing ? monthEditDraft : r.volume}
                        onChange={(e) => {
                          if (isEditing) setMonthEditDraft(e.target.value);
                          else setMonthRows((rows) => rows.map((row) => row.id === r.id ? { ...row, volume: e.target.value } : row));
                        }}
                        style={{ ...inpStyle, borderColor: teal, outline: "none" }}
                      />
                    ) : (r.volume || <span style={{ color: muted, fontStyle: "italic" }}>—</span>)}
                  </Td>
                  {!readOnly && (
                  <Td>
                    {isAdding ? (
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn onClick={() => setMonthAddingId(null)}>Confirm</Btn>
                        <Btn onClick={() => { setMonthRows((rows) => rows.filter((row) => row.id !== r.id)); setMonthAddingId(null); }}>Cancel</Btn>
                      </div>
                    ) : isEditing ? (
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn variant="primary" onClick={() => {
                          setMonthRows((rows) => rows.map((row) => row.id === r.id ? { ...row, volume: monthEditDraft } : row));
                          setMonthEditingId(null);
                          setMonthEditDraft("");
                        }}>Save</Btn>
                        <Btn onClick={() => { setMonthEditingId(null); setMonthEditDraft(""); }}>Cancel</Btn>
                      </div>
                    ) : (
                      <Btn
                        disabled={monthAddingId !== null || monthEditingId !== null}
                        onClick={() => { setMonthEditingId(r.id); setMonthEditDraft(r.volume === "--" ? "" : r.volume); }}
                      >Edit</Btn>
                    )}
                  </Td>
                  )}
                </tr>
                );
              })}
            </tbody>
          </table>
          <VolumePager total={monthRows.length} label="Monthly rows" />
        </Panel>
      )}

      {tab === "Daily" && (
        <Panel>
          {panelHeader("Daily Volume View", addDayRow, () => setDayRows((r) => r.slice(0, -1)), dayRows.length > 0)}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th>Date</Th><Th>Day</Th><Th>Actual Volume</Th>{!readOnly && <Th>Action</Th>}</tr></thead>
            <tbody>
              {dayRows.map((r) => {
                const isAdding = !readOnly && dayAddingId === r.id;
                const isEditing = !readOnly && dayEditingId === r.id;
                const volumeEditable = isAdding || isEditing;
                return (
                <tr key={r.id} style={{ background: volumeEditable ? "#f8fbfc" : undefined }}>
                  <Td>{isAdding ? <input value={r.date} onChange={(e) => setDayRows((rows) => rows.map((row) => row.id === r.id ? { ...row, date: e.target.value } : row))} style={{ ...inpStyle, borderColor: teal, outline: "none" }} /> : r.date}</Td>
                  <Td>{isAdding ? <input value={r.day} onChange={(e) => setDayRows((rows) => rows.map((row) => row.id === r.id ? { ...row, day: e.target.value } : row))} style={{ ...inpStyle, borderColor: teal, outline: "none" }} /> : r.day}</Td>
                  <Td>
                    {volumeEditable ? (
                      <input
                        value={isEditing ? dayEditDraft : r.volume}
                        onChange={(e) => {
                          if (isEditing) setDayEditDraft(e.target.value);
                          else setDayRows((rows) => rows.map((row) => row.id === r.id ? { ...row, volume: e.target.value } : row));
                        }}
                        style={{ ...inpStyle, borderColor: teal, outline: "none" }}
                      />
                    ) : r.volume}
                  </Td>
                  {!readOnly && (
                  <Td>
                    {isAdding ? (
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn onClick={() => setDayAddingId(null)}>Confirm</Btn>
                        <Btn onClick={() => { setDayRows((rows) => rows.filter((row) => row.id !== r.id)); setDayAddingId(null); }}>Cancel</Btn>
                      </div>
                    ) : isEditing ? (
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn variant="primary" onClick={() => {
                          setDayRows((rows) => rows.map((row) => row.id === r.id ? { ...row, volume: dayEditDraft } : row));
                          setDayEditingId(null);
                          setDayEditDraft("");
                        }}>Save</Btn>
                        <Btn onClick={() => { setDayEditingId(null); setDayEditDraft(""); }}>Cancel</Btn>
                      </div>
                    ) : (
                      <Btn
                        disabled={dayAddingId !== null || dayEditingId !== null}
                        onClick={() => { setDayEditingId(r.id); setDayEditDraft(r.volume === "--" ? "" : r.volume); }}
                      >Edit</Btn>
                    )}
                  </Td>
                  )}
                </tr>
                );
              })}
            </tbody>
          </table>
          <VolumePager total={dayRows.length} label="Daily rows" />
        </Panel>
      )}

      {tab === "Per-slot" && (
        <Panel>
          {panelHeader("Per-slot Volume View", addSlotRow, () => setSlotRows((r) => r.slice(0, -1)), slotRows.length > 0)}
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th>Date</Th><Th>Slot</Th><Th>Actual Volume</Th>{!readOnly && <Th>Action</Th>}</tr></thead>
            <tbody>
              {slotRows.map((r) => {
                const isAdding = !readOnly && slotAddingId === r.id;
                const isEditing = !readOnly && slotEditingId === r.id;
                const volumeEditable = isAdding || isEditing;
                return (
                <tr key={r.id} style={{ background: volumeEditable ? "#f8fbfc" : undefined }}>
                  <Td>{isAdding ? <input value={r.date} onChange={(e) => setSlotRows((rows) => rows.map((row) => row.id === r.id ? { ...row, date: e.target.value } : row))} style={{ ...inpStyle, borderColor: teal, outline: "none" }} /> : r.date}</Td>
                  <Td>{isAdding ? <input value={r.slot} onChange={(e) => setSlotRows((rows) => rows.map((row) => row.id === r.id ? { ...row, slot: e.target.value } : row))} style={{ ...inpStyle, borderColor: teal, outline: "none" }} /> : r.slot}</Td>
                  <Td>
                    {volumeEditable ? (
                      <input
                        value={isEditing ? slotEditDraft : r.volume}
                        onChange={(e) => {
                          if (isEditing) setSlotEditDraft(e.target.value);
                          else setSlotRows((rows) => rows.map((row) => row.id === r.id ? { ...row, volume: e.target.value } : row));
                        }}
                        style={{ ...inpStyle, borderColor: teal, outline: "none" }}
                      />
                    ) : r.volume}
                  </Td>
                  {!readOnly && (
                  <Td>
                    {isAdding ? (
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn onClick={() => setSlotAddingId(null)}>Confirm</Btn>
                        <Btn onClick={() => { setSlotRows((rows) => rows.filter((row) => row.id !== r.id)); setSlotAddingId(null); }}>Cancel</Btn>
                      </div>
                    ) : isEditing ? (
                      <div style={{ display: "flex", gap: 6 }}>
                        <Btn variant="primary" onClick={() => {
                          setSlotRows((rows) => rows.map((row) => row.id === r.id ? { ...row, volume: slotEditDraft } : row));
                          setSlotEditingId(null);
                          setSlotEditDraft("");
                        }}>Save</Btn>
                        <Btn onClick={() => { setSlotEditingId(null); setSlotEditDraft(""); }}>Cancel</Btn>
                      </div>
                    ) : (
                      <Btn
                        disabled={slotAddingId !== null || slotEditingId !== null}
                        onClick={() => { setSlotEditingId(r.id); setSlotEditDraft(r.volume === "--" ? "" : r.volume); }}
                      >Edit</Btn>
                    )}
                  </Td>
                  )}
                </tr>
                );
              })}
            </tbody>
          </table>
          <VolumePager total={slotRows.length} label="Slot rows" />
        </Panel>
      )}
    </>
  );
}

function SupMonthly() {
  return (
    <>
      <PageHead right={<Btn variant="primary">Run Simulation</Btn>} />
      <Grid cols="4">
        <Metric label="Right Sizing HC input" value="8.6" hint="Editable scenario value" />
        <Metric label="Forecasted volume" value="49.8k" hint="Jul 2026 sizing input" />
        <Metric label="Daily SLA status" value={<span style={{ color: warn }}>Review</span>} hint="89.4% vs 90% target" />
        <Metric label="Capacity creation" value={<span style={{ color: good }}>+0.1</span>} hint="Delivery HC - Right Sizing HC - Support" />
      </Grid>
      <div style={{ display: "grid", gridTemplateColumns: "1.45fr .8fr", gap: 14, marginTop: 14 }}>
        <Panel>
          <PanelH3>Scenario Inputs</PanelH3>
          <FieldGrid>
            <F label="Scenario"><Select options={["S5 candidate", "S1 baseline", "S2 higher HC"]} /></F>
            <F label="Right Sizing HC"><Input value="8.6" /></F>
            <F label="Shift setup"><Select options={["2 shifts", "1 shift"]} /></F>
            <F label="Sizing Month"><Input value="Jul 2026" readOnly /></F>
            <F label="Production support FTE"><Input value="1.3" readOnly /></F>
          </FieldGrid>
          <div style={{ marginTop: 14 }}>
            <Callout>Right Sizing HC is adjusted here, not in Team Setup. Users can test several scenarios and save one official version after reviewing monthly, daily, and slot results.</Callout>
          </div>
        </Panel>
        <Panel>
          <PanelH3>Forecasted Volume</PanelH3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th>Month</Th><Th>Forecasted volume</Th><Th>Used in sizing</Th><Th>Status</Th></tr></thead>
            <tbody>
              {[["Jul 2026", "49,800"], ["Aug 2026", "51,200"], ["Sep 2026", "58,900"]].map((r, i) => (
                <tr key={i}><Td>{r[0]}</Td><Td>{r[1]}</Td><Td>Yes</Td><Td><Status v="good">Ready</Status></Td></tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
      <Grid cols="2" style={{ marginTop: 14 }}>
        <Panel>
          <PanelH3>Monthly Result</PanelH3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th>Month</Th><Th>Forecasted volume</Th><Th>Right Sizing HC</Th><Th>Capacity creation</Th><Th>Status</Th></tr></thead>
            <tbody>
              {[
                ["Jul 2026", "49,800", "8.6", <span style={{ color: good, fontWeight: 700 }}>+0.1</span>, <Status v="good">OK</Status>],
                ["Aug 2026", "51,200", "8.6", <span style={{ color: good, fontWeight: 700 }}>+0.1</span>, <Status v="good">OK</Status>],
                ["Sep 2026", "58,900", "8.6", <span style={{ color: bad, fontWeight: 700 }}>-0.4</span>, <Status v="warn">Review</Status>],
              ].map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j}>{c}</Td>)}</tr>)}
            </tbody>
          </table>
        </Panel>
        <Panel>
          <PanelH3>Daily Result</PanelH3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th>Metric</Th><Th>Result</Th><Th>Status</Th><Th>Risk</Th></tr></thead>
            <tbody>
              {[
                ["Days meeting SLA", "51 / 57 working days", <Status v="warn">Review</Status>, "TMS sample coverage"],
                ["Peak backlog", "1,238", <Status v="warn">Watch</Status>, "Volume mismatch"],
                ["Backlog aged >48 hrs", "0 avg/day", <Status v="good">OK</Status>, "None"],
              ].map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j}>{c}</Td>)}</tr>)}
            </tbody>
          </table>
          <div style={{ marginTop: 14 }}>
            <ModalCard title="Risk explanation captured" body="This scenario has data-quality risks. User explanations will be carried into the final Right Sizing submission.">
              <Textarea defaultValue="One TMS participant was excluded due to long leave. Week 11 volume mismatch relates to prior-month backlog reprocessing." />
            </ModalCard>
          </div>
        </Panel>
      </Grid>
    </>
  );
}

function SupSlot() {
  return (
    <>
      <PageHead right={<Btn variant="primary">Run Slot Simulation</Btn>} />
      <Grid cols="4">
        <Metric label="TAT on period" value={<span style={{ color: bad }}>28.82%</span>} hint="Target 90%" />
        <Metric label="Actual vs theoretical" value="109%" hint="Capacity exists, timing fails" />
        <Metric label="Shift setup" value="1" hint="09:00, 9 hours" />
        <Metric label="Applicability" value="On" hint="Calendar SLA <= 24h or business-hours SLA <= 8h" />
      </Grid>
      <div style={{ marginTop: 14 }}>
        <Callout>If the exercise SLA is above the per-slot trigger threshold, this module should be disabled and the user should be directed to Sizing Simulation. VolSlot is designed for short SLA cases where intraday timing changes the result.</Callout>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: ".8fr 1.45fr", gap: 14, marginTop: 14 }}>
        <Panel>
          <PanelH3>Shift Inputs</PanelH3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead><tr><Th></Th><Th>Shift 1</Th><Th>Shift 2</Th><Th>Shift 3</Th></tr></thead>
            <tbody>
              {[["Start", "09:00", "--", "--"], ["Duration", "9.0h", "--", "--"], ["Capacity FTE", "10.0", "--", "--"], ["Weekend", "1", "--", "--"]].map((r, i) => (
                <tr key={i}>{r.map((c, j) => <Td key={j} style={{ color: j === 0 ? muted : ink }}>{c}</Td>)}</tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel>
          <PanelH3>Per-Shift FTE Available vs Theoretical FTE Needed</PanelH3>
          <div style={{ height: 220, border: `1px solid ${line}`, borderRadius: 8, background: "#fff", position: "relative", overflow: "hidden" }}>
            <svg style={{ position: "absolute", inset: "12px 12px 12px 12px" }} viewBox="0 0 1000 196" preserveAspectRatio="none" aria-hidden="true">
              <g stroke="#e4e8ec" strokeWidth="1">
                {[16, 56, 96, 136, 176].map((y) => <line key={y} x1="0" y1={y} x2="1000" y2={y} />)}
              </g>
              <g opacity=".85">
                {[
                  [24, 90, 54, 90], [78, 90, 54, 90], [150, 90, 54, 90], [204, 90, 54, 90],
                  [352, 90, 54, 90], [406, 40, 26, 136], [432, 90, 54, 90],
                  [552, 90, 54, 90], [606, 40, 26, 136], [632, 90, 54, 90],
                  [752, 90, 54, 90], [806, 40, 26, 136], [832, 90, 54, 90],
                  [930, 90, 54, 90],
                ].map(([x, y, w, h], i) => (
                  <rect key={i} x={x} y={y} width={w} height={h} fill={i % 2 === 1 ? "#eec7eb" : "#bceaf5"} />
                ))}
              </g>
              <polyline points="0,6 120,6 240,6 360,6 480,6 600,6 720,6 840,6 920,7 950,9 980,9 1000,7" fill="none" stroke="#0b4e25" strokeWidth="3" />
              <polyline points="10,172 34,68 52,80 72,110 92,178 126,180 148,180 166,150 184,32 196,88 214,58 236,116 258,180 310,180 328,166 350,180 374,138 398,78 418,132 442,84 466,144 488,180 528,180 548,160 568,98 588,68 608,36 628,70 648,84 668,110 688,180 730,180 752,106 772,82 792,68 812,36 832,74 852,70 872,116 892,180 930,180 950,160 970,120 990,78 1000,136" fill="none" stroke={ink} strokeWidth="1.5" strokeDasharray="3 3" />
            </svg>
          </div>
          <div style={{ display: "flex", gap: 14, marginTop: 10, flexWrap: "wrap" }}>
            {[{ c: "#bceaf5", l: "Shift 1 FTE" }, { c: "#eec7eb", l: "Shift 2 FTE" }, { c: ink, l: "Theoretical FTE" }, { c: "#0b4e25", l: "Cumulative daily TAT" }].map((k) => (
              <span key={k.l} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: muted }}>
                <span style={{ width: 18, height: 8, borderRadius: 2, background: k.c, display: "inline-block" }} />{k.l}
              </span>
            ))}
          </div>
        </Panel>
      </div>
    </>
  );
}

function SupScenarios() {
  return (
    <>
      <PageHead right={<Btn variant="primary">New Scenario</Btn>} />
      <Panel>
        <PanelH3>Scenario Matrix</PanelH3>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1000, fontSize: 13 }}>
            <thead><tr><Th>Scenario</Th><Th>Toolkit name</Th><Th>Right Sizing HC</Th><Th>Production Support</Th><Th>Shift setup</Th><Th>Monthly SLA</Th><Th>Daily SLA</Th><Th>Per-slot SLA</Th><Th>Capacity Creation</Th><Th>Decision</Th></tr></thead>
            <tbody>
              {[
                ["S1", "Bank Rec Manual Check", "10.0", "1.3", "1 shift", <Status v="good">OK</Status>, <Status v="bad">Failed</Status>, <Status v="bad">Failed</Status>, <span style={{ color: bad, fontWeight: 700 }}>-1.3</span>, <Status v="bad">Not official</Status>],
                ["S2", "Bank Rec Manual Check", "16.5", "1.3", "1 shift", <Status v="good">OK</Status>, <Status v="good">OK</Status>, <Status v="good">OK</Status>, <span style={{ color: bad, fontWeight: 700 }}>-7.8</span>, <Status v="warn">Review</Status>],
                ["S3", "Bank Rec Manual Check", "10.0", "1.3", "2 shifts", <Status v="good">OK</Status>, <Status v="bad">Failed</Status>, <Status v="bad">Failed</Status>, <span style={{ color: bad, fontWeight: 700 }}>-1.3</span>, <Status v="bad">Not official</Status>],
                ["S4", "Bank Rec Manual Check", "8.5", "1.3", "1 shift", <Status v="warn">Needs review</Status>, <Status v="good">OK</Status>, <Status v="neutral">N/A</Status>, <span style={{ color: good, fontWeight: 700 }}>+0.2</span>, <Status v="warn">Needs reason</Status>],
                ["S5", "Bank Rec Manual Check", "8.6", "1.3", "2 shifts", <Status v="good">OK</Status>, <Status v="good">OK</Status>, <Status v="good">OK</Status>, <span style={{ color: good, fontWeight: 700 }}>+0.1</span>, <Status v="good">Candidate</Status>],
              ].map((r, i) => <tr key={i}>{r.map((c, j) => <Td key={j}>{c}</Td>)}</tr>)}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 14 }}>
          <Callout>Status logic: OK means the scenario meets the target SLA; Failed means it is below target; Needs review means the result depends on a data-quality exception or required user explanation; N/A means per-slot SLA is not applicable. Capacity Creation = Delivery HC - Right Sizing HC - Production Support FTE.</Callout>
        </div>
      </Panel>
      <Grid cols="3" style={{ marginTop: 14 }}>
        <Panel>
          <PanelH3>Selected Scenario</PanelH3>
          <Metric label="S5" value={<span style={{ color: good }}>OK</span>} hint="Monthly, daily, and per-slot SLA pass" />
          <div style={{ marginTop: 12 }}>
            <Btn variant="primary">Save As Official</Btn>
          </div>
        </Panel>
        <Panel>
          <PanelH3>Official Save Package</PanelH3>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <tbody>
              {[
                ["PL3", "BANK RECONCILIATION"],
                ["Toolkit name", "Bank Rec Manual Check"],
                ["Sizing Month", "Jul 2026"],
                ["Month forecast", deriveSizingWindows("2026-07").monthForecast],
                ["Slot Period", deriveSlotPeriodLabel("2026-07-01", 4)],
                ["Right Sizing HC", "8.6"],
                ["Production Support", "1.3"],
                ["Capacity Creation", "+0.1"],
                ["Risk", "TMS sample coverage"],
                ["User explanation", "TMS sample covers 76% of weekly volume; unmapped volume relates to auto-cleared cases not manually timed."],
              ].map(([k, v], i) => <tr key={i}><Td style={{ color: muted }}>{k}</Td><Td>{v}</Td></tr>)}
            </tbody>
          </table>
        </Panel>
        <Panel>
          <PanelH3>Validation Submission</PanelH3>
          <Callout>Saving a scenario as official locks its assumptions and sends the selected RST record into the validation workflow.</Callout>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, marginTop: 12 }}>
            <tbody>
              {[
                ["Next step", "Manager Review"],
                ["Current owner", "xxx"],
                ["Notification", "HO Transformation Team after validation"],
              ].map(([k, v], i) => <tr key={i}><Td style={{ color: muted }}>{k}</Td><Td>{v}</Td></tr>)}
            </tbody>
          </table>
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <Btn>Preview Submission</Btn>
            <Btn>Submit For Validation</Btn>
          </div>
        </Panel>
      </Grid>
    </>
  );
}

// ─── App Root ─────────────────────────────────────────────────────────────────

export default function App() {
  const boot = useMemo(() => resolveBootstrapNav(), []);
  const bootRole = useMemo(() => parseNavPath(boot.path)?.role ?? "supervisor", [boot.path]);
  const seenRoles = useRef<Set<Role>>(new Set());
  const [activePath, setActivePath] = useState(boot.path);
  const [pageMeta, setPageMeta] = useState({ title: "RST Exercises", subtitle: "Create and manage exercises. " });
  const onMeta = useCallback((meta: { title: string; subtitle: string }) => {
    setPageMeta(meta);
  }, []);

  const parsed = parseNavPath(activePath) ?? { role: "supervisor" as Role, itemId: "exercise" };
  const roleGroup = ROLE_NAV_GROUPS.find((g) => g.role === parsed.role);
  const initialScreen = (() => {
    if (!seenRoles.current.has(parsed.role)) {
      seenRoles.current.add(parsed.role);
      return parsed.role === bootRole ? boot.initialScreen : parsed.itemId;
    }
    return parsed.itemId;
  })();
  const highlightPath = navPath(parsed.role, parsed.itemId);

  return (
    <>
      <Toaster position="top-center" richColors />
      <AppShell
        sidebarWidth={288}
        sidebar={
          <GroupedSidebar
            groups={ROLE_NAV_GROUPS}
            activePath={highlightPath}
            onNav={(path) => setActivePath(path)}
          />
        }
        header={
          <Header
            left={
              <>
                <h1 style={{ margin: "0 0 3px", fontSize: 20, fontWeight: 700 }}>{pageMeta.title}</h1>
                <div style={{ color: muted, fontSize: 12 }}>{pageMeta.subtitle}</div>
              </>
            }
            right={<Status v="neutral">{roleGroup?.statusLabel ?? "Prototype"}</Status>}
          />
        }
      >
        {parsed.role === "agent" && (
          <AgentView key="agent" navKey={parsed.itemId} initialScreen={initialScreen} onMeta={onMeta} />
        )}
        {parsed.role === "supervisor" && (
          <SupervisorView key="supervisor" navKey={parsed.itemId} initialScreen={initialScreen} onMeta={onMeta} />
        )}
        {parsed.role === "approver" && (
          <ApproverView key="approver" navKey={parsed.itemId} initialScreen={initialScreen} onMeta={onMeta} />
        )}
        {parsed.role === "ho" && (
          <HOView key="ho" navKey={parsed.itemId} initialScreen={initialScreen} onMeta={onMeta} />
        )}
      </AppShell>
    </>
  );
}
