import type { LucideIcon } from "lucide-react"
import {
  BookOpenIcon,
  Building2Icon,
  CalendarDaysIcon,
  FileTextIcon,
  HelpCircleIcon,
  HouseIcon,
  LandmarkIcon,
  LayoutGridIcon,
  LogInIcon,
  MapPinIcon,
  MegaphoneIcon,
  MessageCircleIcon,
  ReceiptTextIcon,
  ScrollTextIcon,
  SettingsIcon,
  UsersIcon,
  UserIcon,
  UserPlusIcon,
  WalletIcon,
  WrenchIcon,
} from "lucide-react"

export type NoteTone = "info" | "tip" | "warning" | "admin"

export type Block =
  | { type: "p"; text: string }
  | { type: "steps"; items: string[] }
  | { type: "bullets"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "note"; tone?: NoteTone; title?: string; text: string }
  | { type: "links"; items: { label: string; href: string }[] }

export type GuideSection = {
  id: string
  title: string
  summary: string
  group: string
  icon: LucideIcon
  roles?: string
  blocks: Block[]
}

export const GROUP_ORDER = [
  "Start here",
  "People & leave",
  "Property & finance",
  "Messaging & administration",
  "Reference",
]

export const QUICK_LINKS = [
  {
    id: "getting-started",
    title: "Sign in & manage your session",
    text: "Access your account, change your password, and understand session timeouts.",
    icon: LogInIcon,
  },
  {
    id: "leave",
    title: "Submit or review leave",
    text: "Log time off, check balances, and approve team requests.",
    icon: CalendarDaysIcon,
  },
  {
    id: "payments-receipts",
    title: "Record a payment & receipt",
    text: "Capture partial rent payments, download receipts, and void mistakes.",
    icon: WalletIcon,
  },
  {
    id: "whatsapp",
    title: "Report maintenance on WhatsApp",
    text: "How tenants report issues and how staff reply from the WhatsApp inbox.",
    icon: MessageCircleIcon,
  },
]

export const SECTIONS: GuideSection[] = [
  {
    id: "getting-started",
    title: "Getting started",
    summary: "Sign in, set your password, and understand how sessions work.",
    group: "Start here",
    icon: LogInIcon,
    roles: "Everyone",
    blocks: [
      {
        type: "p",
        text: "MNCPeople is Manga Capital's workspace for people operations and property management. The sidebar has two workspaces — **People** and **Property** — controlled by your role and permissions. Tenants do not have a web portal; tenants interact through WhatsApp.",
      },
      {
        type: "steps",
        items: [
          "Open the application and enter your **username or email address**.",
          "Enter your password and select **Log in**.",
          "If this is your first sign-in, or an administrator reset your password, you are taken to **Set a new password**.",
          "Choose a password of at least 8 characters, confirm it, and continue.",
          "You land on **Overview** in the People workspace, or the **Property Dashboard** if you switch to Property.",
        ],
      },
      {
        type: "bullets",
        items: [
          "**Forgot password:** use the link on the sign-in screen. A reset link is emailed when SMTP is configured; otherwise ask an administrator to reset it.",
          "**Idle timeout:** after **30 minutes** without pointer, keyboard, or scroll activity you are signed out. A “Still there?” dialog appears 2 minutes before.",
          "**Absolute session limit:** each sign-in lasts at most **8 hours** and cannot be extended by refreshing. A “Session ending” dialog appears 5 minutes before.",
          "**Reloading or returning to a background tab:** session deadlines are checked first, so a reload or stale tab cannot restart the idle clock.",
          "**Locked or disabled account:** sign-in is refused until an administrator unlocks or enables the account.",
          "**Sign out:** use the account menu in the top-right corner.",
        ],
      },
      {
        type: "note",
        tone: "warning",
        title: "Password reset email",
        text: "Password-reset emails require SMTP to be configured. If no email arrives, ask an administrator to reset the password from **Users → ⋯ → Reset password**.",
      },
    ],
  },
  {
    id: "navigation-permissions",
    title: "Navigation & permissions",
    summary: "Move between People and Property, and understand why some pages are hidden.",
    group: "Start here",
    icon: LayoutGridIcon,
    roles: "Everyone",
    blocks: [
      {
        type: "p",
        text: "The **People / Property** switcher at the top of the sidebar changes both the sidebar menu and the workspace logo. Menu items and pages are protected by your role and permissions, so hidden pages cannot be opened by typing a URL directly.",
      },
      {
        type: "table",
        headers: ["Area", "What you find there", "Who sees it"],
        rows: [
          ["People workspace", "Overview, staff directory, leave, announcements, users, roles, settings, audits.", "Everyone for self-service; restricted pages hide automatically"],
          ["Property workspace", "Dashboard, properties, tenants, leases, invoices, payments, reminders, maintenance, WhatsApp, banking.", "Permission-based"],
          ["Search (⌘K / Ctrl+K)", "Jump to pages, properties, tenants, and leases.", "Everyone"],
          ["User Guide", "This guide. Always available in both workspaces.", "Everyone"],
        ],
      },
      {
        type: "bullets",
        items: [
          "**Role-based access:** every account has a role — Administrator, Manager, Data Steward, Staff Member, or a custom role.",
          "**Permissions:** roles are built from permission slugs such as `property:view`, `payment:manage`, `invoice:void`, and `lease:delete`.",
          "**No access page:** opening a restricted page shows a “No access” notice instead of the content.",
          "**Live updates:** role and permission changes apply on the next API request; refresh the page if the sidebar still shows old items.",
        ],
      },
      {
        type: "note",
        tone: "admin",
        title: "Built-in roles",
        text: "**Administrator** always has all permissions. **Manager** covers daily people and property operations, including cleanup deletes. **Data Steward** is a narrower property/tenant/lease/finance cleanup role without users, roles, settings, or audits. **Staff Member** is employee self-service only — own profile, leave, calendar, policies, and announcements.",
      },
      {
        type: "note",
        tone: "tip",
        title: "Staff self-service",
        text: "Staff can open their own staff profile from the account menu even though the full Staff Directory is hidden.",
      },
    ],
  },
  {
    id: "overview",
    title: "Overview",
    summary: "The People landing page: team activity, leave balances, and what needs attention.",
    group: "Start here",
    icon: LayoutGridIcon,
    roles: "Everyone",
    blocks: [
      {
        type: "p",
        text: "Overview summarises the People workspace. Managers and administrators see team-wide figures; staff see their own figures and shortcuts.",
      },
      {
        type: "bullets",
        items: [
          "**Team view:** staff totals, pending leave decisions, on-leave-today, milestones, staff by location, and recent leave requests.",
          "**Personal view:** your leave balance and own leave activity.",
          "**Quick links:** move to the staff directory, leave requests, submit leave, announcements, or administration.",
        ],
      },
      {
        type: "links",
        items: [{ label: "Open Overview", href: "/overview" }],
      },
    ],
  },
  {
    id: "profile",
    title: "Profile & password",
    summary: "View your account details and change your sign-in password.",
    group: "People & leave",
    icon: UserIcon,
    roles: "Everyone",
    blocks: [
      {
        type: "p",
        text: "Profile shows your signed-in account details, role, last login, and member-since date. Use it whenever you need to update your password.",
      },
      {
        type: "bullets",
        items: [
          "Select **Change password** to open the password dialog.",
          "Enter your current password and a new password of at least 8 characters.",
          "Your username and role are managed by an administrator from **Users**.",
        ],
      },
      {
        type: "note",
        tone: "info",
        title: "Name and contact details",
        text: "For staff accounts, personal details live on the linked staff profile. Ask an administrator or manager to correct your staff record if something is out of date.",
      },
      {
        type: "links",
        items: [{ label: "Open Profile", href: "/profile" }],
      },
    ],
  },
  {
    id: "staff-directory",
    title: "Staff directory & profiles",
    summary: "Create and maintain staff records, documents, and assignments.",
    group: "People & leave",
    icon: UsersIcon,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "Staff Directory lists every staff member. Administrators and managers can create and edit records; staff accounts can open their own profile but the full directory is hidden from them.",
      },
      {
        type: "bullets",
        items: [
          "**Add Staff:** capture personal details, employment details, location, contact information, and emergency contacts.",
          "**Dates:** date of birth is typed manually and supports dates from 1900 onward.",
          "**Documents and photos:** upload profile photos and staff documents from the profile.",
          "**Assignments:** see the staff member's location, role, leave history, and linked records.",
          "**Delete:** permanently removing staff requires delete permission; managers and administrators have cleanup access.",
        ],
      },
      {
        type: "note",
        tone: "tip",
        title: "Staff logins",
        text: "Staff logins are created from each staff profile. Admin and manager logins are managed separately under **Users**.",
      },
      {
        type: "links",
        items: [{ label: "Open Staff Directory", href: "/staff" }],
      },
    ],
  },
  {
    id: "leave",
    title: "Leave & team absence",
    summary: "Submit leave, review requests, check the calendar, and read leave policies.",
    group: "People & leave",
    icon: CalendarDaysIcon,
    roles: "Everyone",
    blocks: [
      {
        type: "p",
        text: "Leave works differently by role: staff submit and view only their own requests, while managers and administrators review the whole team.",
      },
      {
        type: "steps",
        items: [
          "Open **Submit Leave** and select the staff member (managers can choose anyone; staff submit for themselves).",
          "Choose the leave type — **Annual**, **Sick**, **Emergency**, or **Unpaid** — and the duration: full day, half day (AM or PM), or hours.",
          "Pick the dates, add a reason, and attach a supporting document when required.",
          "Submit the request. It appears as **Pending** until a manager or administrator approves or rejects it.",
        ],
      },
      {
        type: "table",
        headers: ["Page", "What you can do", "Who can act"],
        rows: [
          ["Leave Requests", "See requests by status (Pending, Approved, Rejected, Recalled, All), edit, recall, or review.", "Staff see own requests; managers/admins see all and approve or reject."],
          ["Leave Calendar", "View approved leave for the selected month.", "Everyone"],
          ["Leave Policies", "Read days, carry-over, and document rules per leave type.", "Everyone"],
          ["Submit Leave", "Create a new request.", "Everyone (own leave for staff)"],
        ],
      },
      {
        type: "note",
        tone: "tip",
        title: "Automatic reminders",
        text: "Leave entitlement days, reminder thresholds, and low-balance alerts come from **Settings → Leave**. The staff WhatsApp assistant can also answer leave-balance questions when enabled.",
      },
      {
        type: "links",
        items: [
          { label: "Submit Leave", href: "/submit-leave" },
          { label: "Leave Requests", href: "/leaves" },
          { label: "Leave Calendar", href: "/leave-calendar" },
          { label: "Leave Policies", href: "/leave-policies" },
        ],
      },
    ],
  },
  {
    id: "announcements-notifications",
    title: "Announcements & notifications",
    summary: "Team notices and the email outbox history.",
    group: "People & leave",
    icon: MegaphoneIcon,
    roles: "Permission-based",
    blocks: [
      {
        type: "bullets",
        items: [
          "**Announcements** is the team notice board. Everyone can read; managers and administrators can post; administrators can delete.",
          "**Notifications** is the outbox of every email the system has tried to send, including delivery status and errors. It is visible to managers and administrators.",
        ],
      },
      {
        type: "p",
        text: "Automatic emails include leave submission and decisions, rent receipt summaries, maintenance alerts to the property manager, and daily payment reminders when enabled.",
      },
      {
        type: "links",
        items: [
          { label: "Open Announcements", href: "/announcements" },
          { label: "Open Notifications", href: "/notifications" },
        ],
      },
    ],
  },
  {
    id: "locations",
    title: "Locations",
    summary: "Keep work-site names consistent across staff records.",
    group: "People & leave",
    icon: MapPinIcon,
    roles: "Managers & admins",
    blocks: [
      {
        type: "p",
        text: "Locations are the work sites staff can be assigned to. Administrators add, edit, and delete locations; managers can view them.",
      },
      {
        type: "bullets",
        items: [
          "Use clear, unique location names so staff-by-location cards and reports stay consistent.",
          "Deleting a location is blocked or warned when staff are still assigned.",
        ],
      },
      {
        type: "links",
        items: [{ label: "Open Locations", href: "/locations" }],
      },
    ],
  },
  {
    id: "property-dashboard",
    title: "Property dashboard & needs attention",
    summary: "Portfolio totals, occupancy, rent routing, and live alerts.",
    group: "Property & finance",
    icon: HouseIcon,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "The Property Dashboard summarises the portfolio: properties, units, occupancy, active leases, monthly rent, deposits, service charges, rent routing by bank account, deposit shortfalls, and upcoming lease events.",
      },
      {
        type: "bullets",
        items: [
          "**Needs Attention** lists live issues from active leases — missing rent, missing service charges, unpaid deposits, and upcoming events.",
          "**Mark done** acknowledges an alert; it does not fix the underlying data. Update the tenant or lease to resolve it.",
          "**Routing** shows estimated rent and service charge per receiving bank account so unassigned leases are easy to spot.",
        ],
      },
      {
        type: "links",
        items: [
          { label: "Open Property Dashboard", href: "/property" },
          { label: "Open Needs Attention", href: "/property/needs-attention" },
        ],
      },
    ],
  },
  {
    id: "properties",
    title: "Property register & detail",
    summary: "Manage buildings and land, compliance, documents, owners, units, and service charges.",
    group: "Property & finance",
    icon: Building2Icon,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "Property Register lists every property with status, occupancy, monthly rent, deposits held, and monthly service charge. Managers can add and edit; deleting requires delete permission.",
      },
      {
        type: "steps",
        items: [
          "Select **Add Property** or open an existing property.",
          "Complete identity and location details: alias, title number, county, location, size, tenure, lease expiry, maps link, and notes.",
          "Track statutory status — land rent, rates, and gazette — and record compliance payments in **Details & Compliance**.",
          "Use the detail tabs to manage documents, insurance, maintenance, service charges, rent collection, units and leases, and ownership/contacts.",
        ],
      },
      {
        type: "table",
        headers: ["Detail tab", "What you do there"],
        rows: [
          ["Details & Compliance", "Property information, location, land rent/rates status, and editable compliance payments."],
          ["Documents", "Upload, view, and remove title deeds, leases, and other property files."],
          ["Insurance", "Track insurance policies and expiry dates."],
          ["Maintenance", "See maintenance records for this property and open the maintenance desk."],
          ["Service Charges", "Monthly total per property and a list of tenants with or without a configured charge."],
          ["Rent Collection", "Expected vs paid rent for the property."],
          ["Units & Leases", "Add/edit/delete units and see leases attached to them."],
          ["Ownership & Contacts", "Add or remove property owners and related contacts."],
        ],
      },
      {
        type: "note",
        tone: "info",
        title: "Configured service charge",
        text: "The amber warning “N tenants without a configured charge” means an active lease has no monthly service charge set. Set it on the lease — see **Leases**.",
      },
      {
        type: "links",
        items: [{ label: "Open Property Register", href: "/property/properties" }],
      },
    ],
  },
  {
    id: "tenants",
    title: "Tenants",
    summary: "Tenant profiles, leases, deposits, utilities, documents, and consent.",
    group: "Property & finance",
    icon: UsersIcon,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "Tenants are grouped by property and unit. Each profile holds an individual or company identity, contacts, statutory details, lease summary, deposit ledger, utility accounts, and documents.",
      },
      {
        type: "bullets",
        items: [
          "**Create a tenant:** add identity and contact details, then link an active lease to a vacant unit.",
          "**Individual or company:** company tenants capture a registration number and contact person; individuals capture ID type/number and KRA PIN.",
          "**Contacts:** next of kin, emergency contacts, and phone/email used for notifications and WhatsApp matching.",
          "**Dates:** date of birth is manual entry and supports dates from 1900 onward.",
          "**Statutory Profile tab:** ID, KRA, consent flag, and contact information.",
          "**Lease & Deposits tab:** current rent, service charge, deposit held, and deposit transaction ledger.",
          "**Utilities tab:** electricity/water provider, account number, meter number, and utility charges.",
          "**Documents tab:** tenant documents and vehicles.",
        ],
      },
      {
        type: "note",
        tone: "warning",
        title: "No tenant web portal",
        text: "Tenants do not log in to MNCPeople. They report maintenance and contact the office through WhatsApp; staff manage their records here.",
      },
      {
        type: "note",
        tone: "tip",
        title: "Deposit ledger",
        text: "Record **top-ups**, **refunds**, and **adjustments** against a lease. Voiding a transaction reverses it from the deposit total. The deposit target months come from the lease or property default.",
      },
      {
        type: "links",
        items: [{ label: "Open Tenants", href: "/property/tenants" }],
      },
    ],
  },
  {
    id: "leases",
    title: "Leases, service charges & utilities",
    summary: "Create agreements, set rent and service charge, attach documents, and route payments.",
    group: "Property & finance",
    icon: FileTextIcon,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "Leases connect a tenant, property, and unit. Active leases drive rent collection, dashboards, reminders, and alerts.",
      },
      {
        type: "steps",
        items: [
          "Open **Leases** and select **New lease** (or edit an existing lease).",
          "Choose the tenant, property, and vacant unit, then set start/end dates and status — Draft, Active, Pending, Expired, or Terminated.",
          "Enter rent in KES and/or USD, deposit amounts, and the deposit target months.",
          "Set the **Monthly service charge (KES)** and optional **Service charge account** (a bank account used for routing service charges).",
          "Add electricity and water provider, account numbers, and meter numbers, then save.",
          "Upload the signed lease agreement — PDF, JPEG, or PNG up to 15 MB — and view or replace it later.",
        ],
      },
      {
        type: "note",
        tone: "info",
        title: "Service charges",
        text: "Service charge is a recurring monthly amount stored on the lease, separate from meter-based utility charges. Leave it blank or 0 if none applies. Clearing it removes it from the property total and routing.",
      },
      {
        type: "note",
        tone: "tip",
        title: "Lease documents",
        text: "Uploaded lease agreements are stored securely and opened through short-lived download links from the lease row.",
      },
      {
        type: "links",
        items: [{ label: "Open Leases", href: "/property/leases" }],
      },
    ],
  },
  {
    id: "payments-receipts",
    title: "Payments & receipts",
    summary: "Record rent, accept partial payments, and issue automatic receipts.",
    group: "Property & finance",
    icon: WalletIcon,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "**Property → Payments** is the rent ledger. It lists every recorded payment and automatic receipt, with a month filter, **All months**, search, and summary cards for receipts issued, collected, and outstanding.",
      },
      {
        type: "steps",
        items: [
          "Select **Record payment** and choose the tenant/unit for the month.",
          "Enter the amount paid — it can be less than the outstanding balance for a partial payment.",
          "Choose the method (M-Pesa, Cash, Bank transfer, Cheque), add a reference and notes, and save.",
          "A sequential receipt number such as `RCPT-000003` is generated automatically.",
          "Use **Receipt** to open the printable HTML receipt or **PDF** to download it.",
        ],
      },
      {
        type: "bullets",
        items: [
          "**Partial payments:** multiple payments can be recorded for the same lease and month. Each gets its own receipt and the period total and balance update automatically.",
          "**Status badges:** **Paid** when the period is fully covered, **Partial payment** when a balance remains, **Recorded** when the lease has no expected rent configured, and **Void** for voided payments.",
          "**Edit:** change amount, method, reference, paid date, and notes. Totals recalculate automatically.",
          "**Void:** remove a mistaken payment with a reason; the receipt remains viewable and is marked VOID.",
          "**Email summary:** when the tenant has an email address, recording a payment sends a receipt summary email with receipt number, amount, paid-to-date, and balance.",
          "**Prefix:** the receipt prefix is configured under **Settings → Invoices & receipts** (default `RCPT`).",
        ],
      },
      {
        type: "note",
        tone: "info",
        title: "Banking shortcut",
        text: "**Banking → Rent collection** shows expected vs paid per active lease for a month, with **Payments** and **Record** shortcuts. Its **Receipts & payments** button opens this ledger.",
      },
      {
        type: "links",
        items: [
          { label: "Open Payments & Receipts", href: "/property/payments" },
          { label: "Open Banking", href: "/property/banking" },
        ],
      },
    ],
  },
  {
    id: "invoices",
    title: "Invoices",
    summary: "Raise, edit, void, and download invoices with automatic numbering.",
    group: "Property & finance",
    icon: ReceiptTextIcon,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "Invoices live under **Property → Invoices**. They are separate from rent receipts and can be raised for rent or other charges.",
      },
      {
        type: "steps",
        items: [
          "Select **New invoice** and choose an active lease.",
          "Set the billing period, amount in KES, issue date, due date, description, and notes.",
          "Save — the invoice number is generated automatically with the prefix from **Settings → Invoices & receipts** (default `INV`).",
          "Download the PDF, edit draft or open invoices, or void an invoice that should no longer count.",
        ],
      },
      {
        type: "bullets",
        items: [
          "**Statuses:** Draft, Sent, Paid, and Void.",
          "**Edit** changes amount, dates, description, notes, and status. Voided invoices keep their number for audit history.",
        ],
      },
      {
        type: "links",
        items: [{ label: "Open Invoices", href: "/property/invoices" }],
      },
    ],
  },
  {
    id: "banking",
    title: "Banking & rent collection",
    summary: "Manage receiving bank accounts and review monthly rent collection.",
    group: "Property & finance",
    icon: LandmarkIcon,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "Banking stores the accounts used for rent and service-charge routing and shows monthly rent collection per active lease.",
      },
      {
        type: "bullets",
        items: [
          "**Bank accounts:** add bank, account name, branch, account number, currency, relationship manager, and contact.",
          "**Archive / restore:** archived accounts remain on historical leases but are hidden from new selections unless already linked.",
          "**Delete:** permanently deleting a bank account requires delete permission.",
          "**Rent collection:** pick a month to see **paid** vs **expected** for each active lease, with an outstanding badge or **Unconfigured** when rent is not set.",
          "**Payments / Record:** open payment history or record a payment directly from a rent row. The **Receipts & payments** button opens the full ledger.",
        ],
      },
      {
        type: "links",
        items: [{ label: "Open Banking", href: "/property/banking" }],
      },
    ],
  },
  {
    id: "maintenance-reminders",
    title: "Maintenance & reminders",
    summary: "Track tenant issues, assigned work, costs, and outstanding payment reminders.",
    group: "Property & finance",
    icon: WrenchIcon,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "**Property → Maintenance** collects tenant reports from WhatsApp and records added manually by staff. Each record has a reference such as `MNT-000123`.",
      },
      {
        type: "bullets",
        items: [
          "**Maintenance desk:** filter and search by status, priority, category, property, or source; create new records with **New maintenance**.",
          "**Detail dialog:** edit status, priority, assignee, contractor, cost, and resolution notes. Resolving records closes them out.",
          "**WhatsApp reports:** tenant submissions appear with a WhatsApp badge, property, unit, tenant, description, and photo link, and the property manager receives an email.",
          "**Payment Reminders:** track outstanding rent and deposit top-ups for the selected month.",
          "**Automatic reminders:** a daily job at **08:30 EAT** emails tenants with outstanding rent when reminders are enabled in Settings. The schedule uses the days-before and days-after offsets configured there.",
        ],
      },
      {
        type: "note",
        tone: "tip",
        title: "Reminder channel",
        text: "Payment reminders are currently sent by **email** only, and only to tenants with an email address on file. Outbox results appear under **Notifications**.",
      },
      {
        type: "links",
        items: [
          { label: "Open Maintenance", href: "/property/operations" },
          { label: "Open Payment Reminders", href: "/property/reminders" },
        ],
      },
    ],
  },
  {
    id: "whatsapp",
    title: "WhatsApp inbox & tenant flow",
    summary: "Reply to staff and tenants, pause AI, and receive maintenance requests on WhatsApp.",
    group: "Messaging & administration",
    icon: MessageCircleIcon,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "**Property → WhatsApp** is the shared inbox for staff and tenant conversations. One business number handles both flows: staff are matched to the leave AI assistant, and active tenants are matched to guided maintenance reporting.",
      },
      {
        type: "bullets",
        items: [
          "**Conversation list:** shows contact name, type (staff, tenant, or unknown), property/unit, last message, time, and whether the 24-hour message window is open.",
          "**Thread view:** read the full history and send manual text replies while the 24-hour window is open.",
          "**24-hour window:** if closed, wait for the person to message again before replying.",
          "**Take over / Resume AI:** pauses automatic AI replies for four hours so staff can handle the conversation manually, then resumes the assistant.",
          "**Unknown numbers:** get a “number not on file” reply. Add the phone to the staff user record or tenant profile (last 9 digits are matched).",
          "**Templates:** automatic template sends are recorded in the thread and outbox; templates are not sent manually from the inbox.",
        ],
      },
      {
        type: "steps",
        items: [
          "Tenant messages the business number and chooses **Report an issue** from the menu.",
          "Tenant selects a category, writes a description, and optionally sends a photo (or replies **SKIP**).",
          "MNCPeople creates a maintenance record with an `MNT-…` reference and notifies the property manager.",
          "Tenants can also track recent requests, ask the property team to call them, or read office contact details.",
        ],
      },
      {
        type: "note",
        tone: "admin",
        title: "Staff assistant setup",
        text: "Admin and manager WhatsApp numbers are set from **Users → ⋯ → WhatsApp phone**. The staff AI assistant needs the Groq key configured on the server; staff can ask about leave balances, submit or recall leave, and managers can review pending requests.",
      },
      {
        type: "links",
        items: [{ label: "Open WhatsApp Inbox", href: "/whatsapp" }],
      },
    ],
  },
  {
    id: "users-roles",
    title: "Users, roles & permissions",
    summary: "Manage logins, change roles, set WhatsApp numbers, and build custom roles.",
    group: "Messaging & administration",
    icon: UserPlusIcon,
    roles: "Admin only",
    blocks: [
      {
        type: "p",
        text: "**Users** manages administrator and manager logins; staff logins are created from staff profiles. **Roles** controls what each role can do across People and Property.",
      },
      {
        type: "table",
        headers: ["Users action", "What it does"],
        rows: [
          ["Add User", "Create a login with username, email, name, phone, and role. New users must change their temporary password at first sign-in."],
          ["Change role", "Switch the account between Administrator, Manager, Data Steward, Staff Member, or any custom role."],
          ["WhatsApp phone", "Link the admin/manager phone used to authenticate the staff WhatsApp assistant."],
          ["Reset password", "Set a temporary password that must be changed at next sign-in."],
          ["Disable / Enable / Unlock", "Block or restore sign-in, or clear a lock after failed attempts."],
          ["Delete user", "Permanently remove the login after confirmation."],
        ],
      },
      {
        type: "steps",
        items: [
          "Open **Roles** and select a role on the left.",
          "Tick or untick permissions grouped by module (Property, Tenant, Lease, Payment, Deposit, Bank, Maintenance, Utility, Invoice, WhatsApp, Users, Settings, Audit, Leave, Staff).",
          "Select **Save changes**. Administrators always have all permissions and cannot be restricted.",
          "Select **New role** to create a custom role: enter a display name, an auto-generated lowercase role name, and a description.",
          "After creation, tick the permissions for the new role and save. Use **Edit role** to rename the label/description and **Delete** to remove an unused custom role.",
        ],
      },
      {
        type: "note",
        tone: "warning",
        title: "Protected roles",
        text: "Admin, Manager, and Staff Member cannot be deleted. Any role assigned to a user must be reassigned before it can be deleted. Role names are fixed after creation; labels and descriptions can change.",
      },
      {
        type: "links",
        items: [
          { label: "Open Users", href: "/users" },
          { label: "Open Roles & Permissions", href: "/roles" },
        ],
      },
    ],
  },
  {
    id: "settings",
    title: "Settings",
    summary: "Company details, leave rules, document prefixes, and payment reminder timing.",
    group: "Messaging & administration",
    icon: SettingsIcon,
    roles: "Admin only",
    blocks: [
      {
        type: "p",
        text: "Settings holds values used across documents, leave, invoices, receipts, and reminders. Each row saves independently.",
      },
      {
        type: "table",
        headers: ["Group", "Settings", "What they affect"],
        rows: [
          ["Organisation", "org_name, deposit_holding_note", "Company name and deposit notice shown on documents."],
          ["Leave", "annual_leave_days, sick_leave_days, leave_reminder_days, balance_low_threshold, staff_inactivity_threshold", "Leave entitlements, reminder timing, and low-balance checks."],
          ["Invoices & receipts", "invoice_prefix, receipt_prefix", "Automatic numbering prefixes for new invoices and rent receipts (defaults `INV`, `RCPT`)."],
          ["Payment reminders", "payment_reminder_enabled, payment_reminder_days_before, payment_reminder_days_after, payment_reminder_channel", "Whether and when the daily reminder job emails tenants with outstanding rent."],
        ],
      },
      {
        type: "note",
        tone: "info",
        title: "Changing prefixes",
        text: "Changing a prefix only affects numbers generated from then on. Existing receipt and invoice numbers are never rewritten.",
      },
      {
        type: "links",
        items: [{ label: "Open Settings", href: "/settings" }],
      },
    ],
  },
  {
    id: "audit",
    title: "Audit logs",
    summary: "Trace who changed what and review sign-in and account activity.",
    group: "Messaging & administration",
    icon: ScrollTextIcon,
    roles: "Admin only",
    blocks: [
      {
        type: "bullets",
        items: [
          "**Audit log** records business changes across MNC People: property edits, lease and payment changes, staff and leave actions, settings updates, and more.",
          "**Auth audit log** records sign-in events and user-management changes such as role updates, password resets, disabling, unlocking, and deletion.",
          "Use search and filters to narrow by user, action, entity, or date. Logs are read-only.",
        ],
      },
      {
        type: "links",
        items: [
          { label: "Open Audit Log", href: "/audit" },
          { label: "Open Auth Audit", href: "/audit/auth" },
        ],
      },
    ],
  },
  {
    id: "glossary",
    title: "Glossary",
    summary: "Common terms used across MNCPeople.",
    group: "Reference",
    icon: BookOpenIcon,
    roles: "Everyone",
    blocks: [
      {
        type: "table",
        headers: ["Term", "Meaning"],
        rows: [
          ["People workspace", "Staff, leave, announcements, users, roles, settings, and audits."],
          ["Property workspace", "Properties, tenants, leases, finance, maintenance, and WhatsApp."],
          ["Role", "A reusable bundle of permissions assigned to a user."],
          ["Permission", "A single capability such as `property:view`, `payment:manage`, or `lease:delete`."],
          ["Data Steward", "Built-in role for property and finance data cleanup without admin controls."],
          ["Active lease", "A lease with status Active; it drives rent collection, occupancy, alerts, and reminders."],
          ["Service charge", "Recurring monthly charge on a lease, separate from rent and utility charges."],
          ["Configured charge", "A non-zero monthly service charge set on an active lease; missing charges raise a warning."],
          ["Partial payment", "A rent payment smaller than the period's expected rent. Multiple partial payments can be recorded."],
          ["Receipt number", "Automatic sequential number such as `RCPT-000001`, generated for every rent payment."],
          ["Invoice", "A separate bill such as rent or other charges, numbered automatically with the invoice prefix."],
          ["Void", "Cancels a payment, invoice, deposit transaction, or utility charge while keeping an auditable record."],
          ["Deposit transaction", "A top-up, refund, or adjustment against a lease deposit; voiding reverses it."],
          ["Utility charge", "A meter-based electricity, water, or other charge recorded against a lease."],
          ["Compliance payment", "A property-level statutory payment such as land rent or rates."],
          ["MNT reference", "Reference generated for a maintenance request, including tenant WhatsApp reports."],
          ["24-hour window", "WhatsApp rule allowing free-form replies for 24 hours after the person's last message."],
          ["BSUID", "WhatsApp business-scoped user identifier used when a phone number is not shared."],
          ["Outbox", "The Notifications page listing every email the system attempted to send."],
        ],
      },
    ],
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting & FAQ",
    summary: "Quick answers when a screen, email, or action does not behave as expected.",
    group: "Reference",
    icon: HelpCircleIcon,
    roles: "Everyone",
    blocks: [
      {
        type: "table",
        headers: ["Problem", "What to check"],
        rows: [
          ["A page or menu item is missing", "Your role lacks the permission. Ask an administrator to review **Roles** and refresh the page."],
          ["“No access” appears on a page", "The page is restricted to another role or permission. Use the sidebar or ask for access."],
          ["Password reset email does not arrive", "SMTP may not be configured. Ask an administrator to reset the password from **Users**."],
          ["Signed out unexpectedly", "The 30-minute idle limit or 8-hour absolute session limit was reached. Sign in again."],
          ["Property says “tenants without a configured charge”", "Set **Monthly service charge (KES)** on each active lease in that property."],
          ["Payment badge says “Recorded” instead of “Paid”", "The lease has no expected monthly rent configured. Add rent to the lease so partial/paid status is calculated."],
          ["Receipt email was not sent", "The tenant needs an email address on their profile, and SMTP must be configured. Check **Notifications**."],
          ["WhatsApp says “number not on file”", "Add the phone to the staff user's **WhatsApp phone** or the tenant's mobile/phone; the last 9 digits are matched."],
          ["Staff WhatsApp assistant says it is having trouble", "The server Groq key may be missing. Ask an administrator to check the integration."],
          ["A custom role cannot be deleted", "It is assigned to one or more users. Change those users to another role first."],
          ["Invoice or receipt numbers still use the old prefix", "Prefix changes apply only to newly generated numbers; existing numbers stay unchanged."],
        ],
      },
      {
        type: "note",
        tone: "tip",
        title: "Still stuck?",
        text: "Contact your MNCPeople administrator and include the page, the action you tried, and the exact error message or reference number.",
      },
    ],
  },
]
