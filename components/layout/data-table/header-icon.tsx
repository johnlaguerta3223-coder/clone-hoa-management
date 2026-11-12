import {
  CalendarDays,
  CircleCheck,
  ClipboardList,
  Columns3,
  FileText,
  GraduationCap,
  Hash,
  Image,
  ListFilter,
  Mail,
  MapPin,
  Network,
  Settings2,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react"

const icons: Record<string, LucideIcon> = {
  User: Users,
  "Employee Number": Hash,
  "Student Number": Hash,
  "Employee / Student Number": Hash,
  "School Level": GraduationCap,
  "Year / Grade Level": GraduationCap,
  Section: Users,
  Date: CalendarDays,
  Type: ListFilter,
  "Student named in report": Users,
  Suspect: Users,
  Victim: Users,
  Name: FileText,
  "Name / email": Users,
  "School ID": Hash,
  "School ID / role": Hash,
  "Employee Number / role": Hash,
  School: GraduationCap,
  "School / advisory sections": GraduationCap,
  Parent: Network,
  Status: CircleCheck,
  Description: FileText,
  Picture: Image,
  Location: MapPin,
  "Review / outcome": ClipboardList,
  "Open cases": ClipboardList,
  "Resolved cases": CircleCheck,
  Clearance: ShieldCheck,
  Note: FileText,
  "Contact mother": Mail,
  "Page / capability": ShieldCheck,
  Actions: Settings2,
}

export function HeaderIcon({ label }: { label: unknown }) {
  const Icon = typeof label === "string" ? (icons[label] ?? Columns3) : Columns3
  return (
    <Icon
      aria-hidden="true"
      className="size-4 shrink-0 text-muted-foreground"
    />
  )
}
