import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity, ArrowRight, ArrowUpRight, BedDouble, Bell, CalendarDays, Check, ChevronDown, ChevronLeft,
  ChevronRight, CircleDollarSign, ClipboardPlus, Clock3, CreditCard, FileHeart, HeartPulse, LayoutDashboard,
  Menu, Plus, Search, ShieldCheck, Stethoscope, Users, X, Pill, Wallet,
  LoaderCircle, AlertCircle, CheckCircle2, Trash2, Pencil, Eye, Sparkles, Building2, CalendarCheck, Bed, RefreshCw
} from 'lucide-react';
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import { api, errorMessage } from './api.js';

const navigation = [
  { title: 'Workspace', links: [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'appointments', label: 'Appointments', icon: CalendarDays, badge: 'schedule' }
  ] },
  { title: 'Care delivery', links: [
    { id: 'patients', label: 'Patients', icon: Users },
    { id: 'doctors', label: 'Care team', icon: Stethoscope },
    { id: 'medical-records', label: 'Medical records', icon: FileHeart },
    { id: 'prescriptions', label: 'Prescriptions', icon: Pill }
  ] },
  { title: 'Hospital operations', links: [
  { id: 'billing', label: 'Billing & payments', icon: Wallet },
    { id: 'beds', label: 'Beds & wards', icon: BedDouble },
    { id: 'wards', label: 'Ward directory', icon: Building2 },
    { id: 'admissions', label: 'Admissions', icon: Building2 },
  { id: 'medicines', label: 'Medicine inventory', icon: ClipboardPlus },
  { id: 'payments', label: 'Payment history', icon: CreditCard }
  ] }
];

const modules = {
  patients: {
    resource: 'patients', title: 'Patient directory', subtitle: 'A thoughtful view of every person in your care.',
    singular: 'patient', icon: Users, button: 'Register patient',
    fields: [
      ['first_name','First name','text',true], ['last_name','Last name','text',true], ['date_of_birth','Date of birth','date',true],
      ['gender','Gender','select',true,['female','male','non_binary','prefer_not_to_say']],
      ['blood_type','Blood type','select',false,['Unknown','A+','A-','B+','B-','AB+','AB-','O+','O-']],
      ['phone','Phone number','tel',true], ['email','Email address','email'], ['address','Home address','text'],
      ['emergency_contact','Emergency contact','text'], ['allergies','Allergies / sensitivities','textarea']
    ],
    columns: [['patient','Patient'],['phone','Phone'],['age','Age'],['blood_type','Blood type'],['created_at','Added']]
  },
  doctors: {
    resource: 'doctors', title: 'Care team', subtitle: 'Specialists and clinicians across your departments.',
    singular: 'doctor', icon: Stethoscope, button: 'Add clinician',
    fields: [
      ['first_name','First name','text',true], ['last_name','Last name','text',true], ['specialization','Specialization','text',true],
      ['department_id','Department','select',true,'departments'], ['phone','Phone number','tel',true],
      ['email','Work email','email',true], ['license_number','License number','text',true],
      ['availability','Availability','select',false,['available','on_leave','unavailable']],
      ['consultation_fee','Consultation fee','number',false,'','0.01']
    ],
    columns: [['doctor','Clinician'],['specialization','Specialty'],['department_name','Department'],['availability','Availability'],['consultation_fee','Fee']]
  },
  appointments: {
    resource: 'appointments', title: 'Appointments', subtitle: 'A clear view of today’s care and what’s coming next.',
    singular: 'appointment', icon: CalendarDays, button: 'Book appointment',
    fields: [
      ['patient_id','Patient','select',true,'patients'], ['doctor_id','Clinician','select',true,'doctors'],
      ['start_at','Starts at','datetime-local',true], ['end_at','Ends at','datetime-local',true], ['reason','Visit reason','text',true],
      ['status','Status','select',false,['scheduled','checked_in','completed','cancelled','no_show']], ['notes','Visit notes','textarea']
    ],
    columns: [['when','Date & time'],['patient_name','Patient'],['doctor_name','Clinician'],['reason','Visit'],['status','Status']]
  },
  'medical-records': {
    resource: 'medical-records', title: 'Medical records', subtitle: 'Clinical notes, observations and continuity of care.',
    singular: 'medical record', icon: FileHeart, button: 'Add clinical note',
    fields: [
      ['patient_id','Patient','select',true,'patients'], ['doctor_id','Clinician','select',true,'doctors'],
      ['appointment_id','Appointment ID','number'], ['recorded_at','Recorded at','datetime-local',true],
      ['diagnosis','Diagnosis','text',true], ['observations','Clinical observations','textarea'],
      ['treatment','Treatment plan','textarea'], ['follow_up_date','Follow-up date','date']
    ],
    columns: [['when','Visit date'],['patient_name','Patient'],['doctor_name','Clinician'],['diagnosis','Diagnosis'],['follow_up_date','Follow-up']]
  },
  prescriptions: {
    resource: 'prescriptions', title: 'Prescriptions', subtitle: 'Clear, connected medication plans for every patient.',
    singular: 'prescription', icon: Pill, button: 'New prescription',
    fields: [
      ['patient_id','Patient','select',true,'patients'], ['doctor_id','Prescribing clinician','select',true,'doctors'],
      ['medical_record_id','Medical record ID','number'], ['issued_at','Issued at','datetime-local',true], ['instructions','Patient instructions','textarea']
    ],
    columns: [['issued_at','Issued'],['patient_name','Patient'],['doctor_name','Prescribed by'],['instructions','Instructions']]
  },
  medicines: {
    resource: 'medicines', title: 'Medicine inventory', subtitle: 'Keep essential treatments visible and in stock.',
    singular: 'medicine', icon: ClipboardPlus, button: 'Add medicine',
    fields: [['name','Medicine name','text',true],['category','Category','text',true],['strength','Strength','text',true],
      ['unit_price','Unit price','number',true,'','0.01'],['stock_quantity','Stock on hand','number',false,'','1']],
    columns: [['medicine','Medicine'],['category','Category'],['strength','Strength'],['stock_quantity','In stock'],['unit_price','Unit price']]
  },
  wards: {
    resource: 'wards', title: 'Wards', subtitle: 'Organize rooms and care environments across the hospital.',
    singular: 'ward', icon: Building2, button: 'Add ward',
    fields: [['name','Ward name','text',true],['ward_type','Care type','select',true,['general','icu','maternity','pediatric','recovery','private']],
      ['floor','Floor','text'],['description','Description','textarea']],
    columns: [['name','Ward'],['ward_type','Care type'],['floor','Floor'],['description','Description']]
  },
  beds: {
    resource: 'beds', title: 'Beds & wards', subtitle: 'Live capacity and room availability across each ward.',
    singular: 'bed', icon: BedDouble, button: 'Add bed',
    fields: [['ward_id','Ward','select',true,'wards'],['bed_number','Bed number','text',true],
      ['status','Availability','select',false,['available','occupied','maintenance']]],
    columns: [['bed_number','Bed'],['ward_name','Ward'],['ward_type','Care type'],['status','Status']]
  },
  admissions: {
    resource: 'admissions', title: 'Admissions', subtitle: 'Coordinate inpatient care, from arrival to discharge.',
    singular: 'admission', icon: Building2, button: 'Admit patient',
    fields: [    ['patient_id','Patient','select',true,'patients'],['bed_id','Available bed','select',true,'beds'],
    ['doctor_id','Attending clinician','select',true,'doctors'],['admitted_at','Admission date','datetime-local',true],
    ['diagnosis','Admission diagnosis','text',true]],
    columns: [['patient_name','Patient'],['ward_name','Ward'],['bed_number','Bed'],['doctor_name','Attending'],['admitted_at','Admitted'],['status','Status']]
  },
  billing: {
    resource: 'bills', title: 'Billing & payments', subtitle: 'Transparent patient balances and payment history.',
    singular: 'bill', icon: Wallet, button: 'Create bill',
    fields: [['patient_id','Patient','select',true,'patients'],['appointment_id','Appointment ID','number'],
      ['issued_at','Issued at','datetime-local',true],['due_date','Due date','date'],
      ['description','Bill description','text',true],['total_amount','Total amount','number',true,'','0.01']],
    columns: [['bill','Bill'],['patient_name','Patient'],['description','Description'],['issued_at','Issued'],['total_amount','Total'],['paid_amount','Paid'],['balance','Balance'],['status','Status']]
  },
  payments: {
    resource: 'payments', title: 'Payment history', subtitle: 'A complete record of settled and outstanding accounts.',
    singular: 'payment', icon: CreditCard, button: 'Record payment',
    fields: [['bill_id','Bill','select',true,'bills'],['amount','Payment amount','number',true,'','0.01'],
      ['method','Payment method','select',true,['card','cash','bank_transfer','insurance','mobile_money']],['reference','Reference','text']],
    columns: [['bill_number','Bill'],['patient_name','Patient'],['amount','Amount'],['method','Method'],['reference','Reference'],['paid_at','Paid at']]
  }
};

const currency = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(value || 0));
const shortDate = value => value ? new Date(String(value).replace(' ', 'T')).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
const dateTime = value => value ? new Date(String(value).replace(' ', 'T')).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
const initials = (first = '', last = '') => `${first[0] || ''}${last[0] || ''}`.toUpperCase();
const personName = row => `${row.first_name || ''} ${row.last_name || ''}`.trim();
const localDateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const nowLocal = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

function App() {
  const [active, setActive] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [rows, setRows] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiConnected, setApiConnected] = useState(null);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [profile, setProfile] = useState(null);
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [prescriptionDetail, setPrescriptionDetail] = useState(null);
  const loadSequence = useRef(0);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3600);
  }, []);

  const load = useCallback(async (resource = active, searchTerm = search) => {
    const sequence = ++loadSequence.current;
    setLoading(true);
    try {
      if (resource === 'dashboard') {
        const data = await api.dashboard();
        if (sequence === loadSequence.current) setDashboard(data);
      } else {
        const key = modules[resource]?.resource || resource;
        const data = await api.list(key, searchTerm);
        if (sequence === loadSequence.current) setRows(data);
      }
      if (sequence === loadSequence.current) setApiConnected(true);
    } catch (error) {
      if (sequence === loadSequence.current) {
        setApiConnected(false);
        if (resource === 'dashboard') setDashboard(null);
        else setRows([]);
        notify(`Could not load ${resource}: ${errorMessage(error)}`, 'error');
      }
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [active, search, notify]);

  useEffect(() => { load(active, search); }, [active, search, load]);
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(query.trim()), 280);
    return () => window.clearTimeout(timer);
  }, [query]);

  const changePage = id => {
    setActive(id);
    setQuery('');
    setSearch('');
    setStatusFilter('all');
    setProfile(null);
    setDoctorProfile(null);
    setMobileNav(false);
  };

  const current = modules[active];
  const filteredRows = useMemo(() => {
    if (statusFilter === 'all') return rows;
    return rows.filter(row => row.status === statusFilter);
  }, [rows, statusFilter]);

  const submitForm = async payload => {
    const config = modules[modal.resource];
    setSaving(true);
    try {
      if (modal.mode === 'edit') await api.update(config.resource, modal.record.id, payload);
      else await api.create(config.resource, payload);
      setModal(null);
      notify(`${config.singular[0].toUpperCase()}${config.singular.slice(1)} ${modal.mode === 'edit' ? 'updated' : 'created'} successfully`);
      await load(active, search);
    } catch (error) { notify(errorMessage(error), 'error'); }
    finally { setSaving(false); }
  };

  const deleteRecord = async record => {
    const config = modules[active];
    const subject = active === 'patients' ? personName(record) : `${config.singular} #${record.id}`;
    if (!window.confirm(`Delete ${subject}? This cannot be undone.`)) return;
    try {
      await api.remove(config.resource, record.id);
      notify(`${config.singular[0].toUpperCase()}${config.singular.slice(1)} deleted`);
      await load(active, search);
    } catch (error) { notify(errorMessage(error), 'error'); }
  };

  const quickAction = async (type, record) => {
    if (type === 'discharge') {
      if (!window.confirm(`Discharge ${record.patient_name} from ${record.ward_name}?`)) return;
      try {
        await api.update('admissions', record.id, { status: 'discharged' });
        notify(`${record.patient_name} has been discharged`);
        await load(active, search);
      } catch (error) { notify(errorMessage(error), 'error'); }
    }
    if (type === 'cancel') {
      if (!window.confirm(`Cancel ${record.reason} for ${record.patient_name}?`)) return;
      try {
        await api.update('appointments', record.id, { status: 'cancelled' });
        notify('Appointment cancelled');
        await load(active, search);
      } catch (error) { notify(errorMessage(error), 'error'); }
    }
    if (type === 'pay') {
      setModal({ mode: 'create', resource: 'payments', preset: { bill_id: record.id, amount: Number(record.balance || 0) } });
    }
    if (type === 'profile') openProfile(record);
    if (type === 'doctor-profile') openDoctorProfile(record);
    if (type === 'prescription') {
      try {
        const items = await api.prescriptionItems(record.id);
        setPrescriptionDetail({ prescription: record, items });
      } catch (error) { notify(errorMessage(error), 'error'); }
    }
  };

  const openProfile = async patient => {
    try {
      const [records, appointments, prescriptions] = await Promise.all([
        api.list('medical-records'), api.list('appointments'), api.list('prescriptions')
      ]);
      setDoctorProfile(null);
      setProfile({ patient, records: records.filter(row => row.patient_id === patient.id), appointments: appointments.filter(row => row.patient_id === patient.id), prescriptions: prescriptions.filter(row => row.patient_id === patient.id) });
    } catch (error) { notify(errorMessage(error), 'error'); }
  };

  const openDoctorProfile = async doctor => {
    try {
      const appointments = await api.list('appointments');
      setProfile(null);
      setDoctorProfile({ doctor, appointments: appointments.filter(row => row.doctor_id === doctor.id) });
    } catch (error) { notify(errorMessage(error), 'error'); }
  };

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <aside className={`sidebar ${mobileNav ? 'mobile-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><HeartPulse size={23} strokeWidth={2.2} /></div>
          <div className="brand-copy"><b>MediCore</b><span>CARE, CLEARLY CONNECTED</span></div>
          <button className="sidebar-collapse" aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setCollapsed(!collapsed)}><ChevronLeft size={17} /></button>
        </div>
        <div className="workspace-switch"><div className="hospital-mark"><Activity size={17} /></div><div><b>Northstar Medical</b><span>Administration</span></div><ChevronDown size={15} /></div>
        <nav className="side-nav">
          {navigation.map(group => <div className="nav-group" key={group.title}>
            <div className="nav-heading">{group.title}</div>
            {group.links.map(link => {
              const Icon = link.icon;
              const activeLink = active === link.id;
              return <button key={link.id} className={`nav-link ${activeLink ? 'active' : ''}`} onClick={() => changePage(link.id)} title={collapsed ? link.label : undefined}>
                <Icon size={18} strokeWidth={1.8} /><span>{link.label}</span>
                {link.badge && dashboard?.appointments_today > 0 && <em>{dashboard.appointments_today}</em>}
              </button>;
            })}
          </div>)}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-support">
          <div className="support-orbit"><ShieldCheck size={18} /></div>
          <div><b>Care, in sync.</b><span>{apiConnected === false ? 'API connection unavailable' : apiConnected ? 'All systems operational' : 'Connecting to hospital data…'}</span></div>
          <span className={`online-dot ${apiConnected === false ? 'offline-dot' : ''}`} />
        </div>
        <div className="account-row">
          <div className="avatar avatar-dark">AM</div><div className="account-copy"><b>Alex Morgan</b><span>Administrator</span></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn mobile-menu" aria-label="Open menu" onClick={() => setMobileNav(!mobileNav)}><Menu size={20} /></button>
            <span className="breadcrumb">Northstar Medical</span><ChevronRight size={14} className="crumb-chevron" />
            <span className="breadcrumb-current">{active === 'dashboard' ? 'Overview' : current?.title || 'Payments'}</span>
          </div>
          <div className="topbar-right">
            <div className={`live-indicator ${apiConnected === false ? 'offline-indicator' : ''}`}><span /> {apiConnected === false ? 'Offline' : apiConnected ? 'Live data' : 'Connecting'}</div>
            <span className="icon-btn notification-btn" aria-hidden="true"><Bell size={18} /></span>
            <div className="topbar-divider" />
            <div className="today-date"><CalendarDays size={16} /><span>{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span></div>
          </div>
        </header>
        <div className="page-scroll">
          <AnimatePresence mode="wait">
            <motion.div key={active} initial={{ opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: .2 }} className="page-content">
              {active === 'dashboard'
                ? <Dashboard data={dashboard} loading={loading} onNavigate={changePage} onOpenProfile={openProfile} />
                : <ModulePage
                  active={active} config={current} rows={filteredRows} allRows={rows} loading={loading} query={query} setQuery={setQuery}
                  search={search} onNew={() => setModal({ mode: 'create', resource: active })}
                  onEdit={record => setModal({ mode: 'edit', resource: active, record })}
                  onDelete={deleteRecord} onQuick={quickAction} statusFilter={statusFilter} setStatusFilter={setStatusFilter}
                  onRefresh={() => load(active, search)} onNavigate={changePage}
                />}
            </motion.div>
          </AnimatePresence>
          <footer className="page-footer"><span>© {new Date().getFullYear()} MediCore Health Systems</span><span><span className={`footer-dot ${apiConnected === false ? 'offline-dot' : ''}`} /> {apiConnected === false ? 'API connection unavailable' : apiConnected ? 'All systems operational' : 'Connecting to hospital data'}</span><span>Built for better care <HeartPulse size={13} /></span></footer>
        </div>
      </main>

      <AnimatePresence>
        {modal && <ResourceModal key={`${modal.resource}-${modal.mode}`} modal={modal} onClose={() => setModal(null)} onSubmit={submitForm} saving={saving} notify={notify} />}
        {profile && <ProfilePanel key="patient-profile" profile={profile} onClose={() => setProfile(null)} />}
        {doctorProfile && <DoctorProfilePanel key="doctor-profile" profile={doctorProfile} onClose={() => setDoctorProfile(null)} onEdit={doctor => { setDoctorProfile(null); setModal({ mode: 'edit', resource: 'doctors', record: doctor }); }} />}
        {prescriptionDetail && <PrescriptionPreview key="prescription-detail" detail={prescriptionDetail} onClose={() => setPrescriptionDetail(null)} />}
        {toast && <motion.div key="notification-toast" initial={{ opacity: 0, y: 12, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} className={`toast ${toast.type}`}>
          {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}{toast.message}
          <button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={15} /></button>
        </motion.div>}
      </AnimatePresence>
    </div>
  );
}

function Dashboard({ data, loading, onNavigate, onOpenProfile }) {
  if (loading && !data) return <div className="dashboard-page"><div className="skeleton skeleton-title" /><div className="kpi-grid">{[1,2,3,4].map(i => <div className="skeleton skeleton-kpi" key={i} />)}</div><div className="skeleton skeleton-chart" /></div>;
  if (!data) return <div className="empty-state"><AlertCircle /><h3>Dashboard unavailable</h3><p>Check that the API and database are running.</p></div>;
  const occupancyRate = data.beds_total ? Math.round((data.beds_occupied / data.beds_total) * 100) : 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const stats = [
    { title: 'Total patients', value: Number(data.patients).toLocaleString(), detail: 'Registered in the system', icon: Users, tone: 'lavender', trend: 'Across all care' },
    { title: 'Appointments today', value: Number(data.appointments_today).toLocaleString(), detail: 'Scheduled and checked in', icon: CalendarCheck, tone: 'mint', trend: 'Today’s schedule' },
    { title: 'Monthly collections', value: currency(data.collected_this_month), detail: `${currency(data.monthly_revenue)} billed this month`, icon: CircleDollarSign, tone: 'peach', trend: 'Collected to date' },
    { title: 'Bed occupancy', value: `${occupancyRate}%`, detail: `${data.beds_occupied} of ${data.beds_total} beds in use`, icon: Bed, tone: 'blue', trend: 'Live capacity' }
  ];
  return <div className="dashboard-page">
    <div className="welcome-row">
      <div><div className="eyebrow"><span className="eyebrow-line" /> {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()}</div>
        <h1>{greeting}, Alex <span className="wave">✳</span></h1><p>Here’s the pulse of your hospital today.</p></div>
      <button className="primary-btn" onClick={() => onNavigate('appointments')}><Plus size={17} /> Schedule visit</button>
    </div>
    <div className="kpi-grid">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        return <motion.div className="kpi-card" key={stat.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .06 }}>
          <div className={`kpi-icon ${stat.tone}`}><Icon size={19} /></div><div className="kpi-trend">{stat.trend}</div>
          <div className="kpi-value">{stat.value}</div><div className="kpi-title">{stat.title}</div><div className="kpi-detail">{stat.detail}</div>
        </motion.div>;
      })}
    </div>
    <div className="dashboard-grid">
      <section className="panel revenue-panel">
        <div className="panel-heading"><div><div className="section-kicker">FINANCIAL OVERVIEW</div><h2>Revenue performance</h2><p>Monthly billing and collected payments</p></div>
          <button className="quiet-link" onClick={() => onNavigate('billing')}>View billing <ArrowRight size={15} /></button></div>
        <div className="chart-legend"><span><i className="legend-billed" /> Billed</span><span><i className="legend-collected" /> Collected</span></div>
        <div className="revenue-chart">
          {data.revenue?.length ? <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.revenue} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
              <defs><linearGradient id="collectedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#27b7a5" stopOpacity={.23} /><stop offset="95%" stopColor="#27b7a5" stopOpacity={0} /></linearGradient><linearGradient id="billedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7187a0" stopOpacity={.13} /><stop offset="95%" stopColor="#7187a0" stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke="#eeeee9" vertical={false} strokeDasharray="3 5" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#9a9f9e', fontSize: 11 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9a9f9e', fontSize: 10 }} tickFormatter={value => `$${value / 1000}k`} />
              <Tooltip formatter={value => currency(value)} contentStyle={{ borderRadius: 12, border: '1px solid #e8e9e4', boxShadow: '0 10px 24px #172e2817', fontSize: 12 }} />
              <Area type="monotone" dataKey="billed" stroke="#7187a0" strokeWidth={2} fill="url(#billedFill)" />
              <Area type="monotone" dataKey="collected" stroke="#24b5a2" strokeWidth={2.5} fill="url(#collectedFill)" />
            </AreaChart>
          </ResponsiveContainer> : <div className="chart-empty">Revenue activity will appear here as bills are issued.</div>}
        </div>
        <div className="chart-footnote"><span><i className="pulse-dot" /> Live from billing records</span><span>Last 6 months</span></div>
      </section>

      <section className="panel occupancy-panel">
        <div className="panel-heading"><div><div className="section-kicker">CAPACITY</div><h2>Bed occupancy</h2><p>Current utilization by ward</p></div><button className="panel-icon-btn" onClick={() => onNavigate('beds')} aria-label="Open bed management"><ArrowUpRight size={17} /></button></div>
        <div className="occupancy-total"><strong>{occupancyRate}<small>%</small></strong><span>overall occupancy</span></div>
        <div className="occupancy-stack"><div style={{ width: `${occupancyRate}%` }} /></div>
        <div className="ward-list">{data.occupancy?.map((ward, i) => <div className="ward-row" key={ward.ward}>
          <span className={`ward-dot ward-${i % 4}`} /><span className="ward-name">{ward.ward}</span><span className="ward-numbers">{ward.occupied || 0}<i> / {ward.total || 0}</i></span>
        </div>)}</div>
        <button className="occupancy-link" onClick={() => onNavigate('admissions')}>Manage admissions <ArrowRight size={14} /></button>
      </section>
    </div>
    <div className="dashboard-grid lower-grid">
      <section className="panel schedule-panel">
        <div className="panel-heading"><div><div className="section-kicker">UP NEXT</div><h2>Upcoming appointments</h2><p>Today and tomorrow’s schedule</p></div><button className="quiet-link" onClick={() => onNavigate('appointments')}>Full schedule <ArrowRight size={15} /></button></div>
        <div className="schedule-list">{data.appointments?.length ? data.appointments.slice(0, 5).map((appointment, i) => <div className="schedule-item" key={appointment.id}>
          <div className="time-block"><b>{new Date(String(appointment.start_at).replace(' ', 'T')).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</b><span>{new Date(String(appointment.start_at).replace(' ', 'T')).toLocaleDateString('en-US', { weekday: 'short' })}</span></div>
          <div className={`schedule-accent accent-${i % 4}`} />
          <div className="schedule-person"><div className={`avatar avatar-${i % 4}`}>{initials(...appointment.patient_name.split(' '))}</div><div><b>{appointment.patient_name}</b><span>{appointment.reason}</span></div></div>
          <div className="schedule-doctor"><span>WITH</span><b>{appointment.doctor_name}</b></div>
          <StatusBadge status={appointment.status} />
        </div>) : <div className="inline-empty">No upcoming appointments. Your schedule is clear.</div>}</div>
      </section>
      <section className="panel activity-panel">
        <div className="panel-heading"><div><div className="section-kicker">PATIENT CARE</div><h2>Recently registered</h2><p>The latest additions to your community</p></div><button className="panel-icon-btn" onClick={() => onNavigate('patients')} aria-label="Open patient directory"><ArrowUpRight size={17} /></button></div>
        <div className="activity-list">{data.activity?.map((patient, i) => <button className="activity-item" key={patient.id} onClick={() => onOpenProfile(patient)}>
          <div className={`avatar avatar-${i % 4}`}>{initials(patient.first_name, patient.last_name)}</div>
          <div className="activity-person"><b>{personName(patient)}</b><span>{({ female: 'Female', male: 'Male', non_binary: 'Non-binary', prefer_not_to_say: 'Prefer not to say' })[patient.gender] || 'Gender not specified'} · {patient.blood_type}</span></div>
          <span className="activity-date">{shortDate(patient.created_at)}</span><ChevronRight size={15} />
        </button>)}</div>
        <button className="activity-all" onClick={() => onNavigate('patients')}>View patient directory <ArrowRight size={14} /></button>
      </section>
    </div>
  </div>;
}

function ModulePage({ active, config, rows, allRows, loading, query, setQuery, search, onNew, onEdit, onDelete, onQuick, statusFilter, setStatusFilter, onRefresh, onNavigate }) {
  const [page, setPage] = useState(1);
  const pageSize = 8;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const visibleRows = rows.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { setPage(1); }, [active, search, statusFilter]);
  useEffect(() => { setPage(current => Math.min(current, pageCount)); }, [pageCount]);
  const isAppointments = active === 'appointments';
  const showStatus = ['appointments','admissions','beds','billing','doctors'].includes(active);
  const Icon = config?.icon || Activity;
  return <div className={`module-page ${isAppointments ? 'appointment-module' : ''}`}>
    <div className="module-title-row"><div><div className="eyebrow"><span className="eyebrow-line" /> CARE OPERATIONS</div><h1>{active === 'billing' ? 'Billing & payments' : config.title}</h1><p>{config.subtitle}</p></div>
      <button className="primary-btn" onClick={onNew}><Plus size={17} /> {config.button}</button></div>
    {isAppointments ? <div className="calendar-banner">
      <div className="calendar-banner-icon"><CalendarDays size={22} /></div><div className="calendar-banner-copy"><b>Your care calendar</b><span>Appointments are checked for clinician and patient conflicts before booking.</span></div>
      <div className="calendar-today"><span>TODAY</span><b>{rows.filter(row => String(row.start_at).slice(0,10) === localDateKey()).length}</b><small>visits</small></div>
    </div> : null}
    {active === 'beds' && <CapacityRibbon rows={allRows} onNew={onNew} />}
    {active === 'billing' && <BillingRibbon rows={allRows} onNavigate={onNavigate} />}
    <section className="data-panel">
      <div className="data-toolbar">
        <div className="data-heading"><div className={`data-module-icon icon-${active}`}><Icon size={18} /></div><div><h2>{isAppointments ? 'Appointment schedule' : config.title}</h2><p>{loading ? 'Updating records…' : `${rows.length} ${config.resource === 'patients' ? 'people' : config.resource === 'doctors' ? 'clinicians' : config.resource} on record`}</p></div></div>
        <div className="data-controls">
          <div className="table-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={active === 'patients' ? 'Search name, phone or email' : active === 'appointments' ? 'Search patient, clinician or visit' : 'Search records'} aria-label="Search records" />{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={14} /></button>}</div>
          {showStatus && <select className="filter-select" value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filter by status"><option value="all">All status</option>{(active === 'appointments' ? ['scheduled','checked_in','completed','cancelled','no_show'] : active === 'admissions' ? ['admitted','discharged'] : active === 'beds' ? ['available','occupied','maintenance'] : active === 'doctors' ? ['available','on_leave','unavailable'] : ['unpaid','partial','paid','overdue']).map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}</select>}
          <button className="icon-btn refresh-btn" onClick={onRefresh} aria-label="Refresh records"><RefreshCw size={16} /></button>
        </div>
      </div>
      {loading ? <TableSkeleton /> : rows.length === 0 ? <div className="empty-state"><div className="empty-icon"><Icon size={23} /></div><h3>{search ? 'No matching records' : `No ${config.resource} yet`}</h3><p>{search ? 'Try another name or search term.' : `Create your first ${config.singular} to get started.`}</p>{!search && <button className="secondary-btn" onClick={onNew}><Plus size={16} /> {config.button}</button>}</div>
      : active === 'appointments' ? <AppointmentCalendar rows={rows} onEdit={onEdit} onDelete={onDelete} onQuick={onQuick} />
      : <div className="table-wrap"><table className="data-table"><thead><tr>{config.columns.map(([,label]) => <th key={label}>{label}</th>)}<th className="actions-head">Actions</th></tr></thead>
        <tbody>{visibleRows.map((row, index) => <tr key={row.id} style={{ animationDelay: `${Math.min(index, 9) * 25}ms` }}>
          {config.columns.map(([key], colIndex) => <td key={key}>{renderCell(active, key, row, () => onQuick('profile', row))}</td>)}
          <td className="row-actions">
            {active === 'patients' && <button className="row-action view-action" title="Open patient profile" onClick={() => onQuick('profile', row)}><Eye size={15} /></button>}
            {active === 'doctors' && <button className="row-action view-action" title="Open clinician profile" onClick={() => onQuick('doctor-profile', row)}><Eye size={15} /></button>}
            {active === 'prescriptions' && <button className="row-action view-action" title="View prescribed medicines" onClick={() => onQuick('prescription', row)}><Eye size={15} /></button>}
            {active === 'billing' && Number(row.balance) > 0 && <button className="pay-btn" onClick={() => onQuick('pay', row)}><CreditCard size={13} /> Collect</button>}
            {active === 'admissions' && row.status === 'admitted' && <button className="discharge-btn" onClick={() => onQuick('discharge', row)}>Discharge</button>}
            {['patients','doctors','appointments','medical-records','prescriptions','medicines','wards','beds','billing'].includes(active) && <button className="row-action" title={`Edit ${config.singular}`} onClick={() => onEdit(row)}><Pencil size={14} /></button>}
            {!['admissions','payments'].includes(active) && <button className="row-action delete-action" title={`Delete ${config.singular}`} onClick={() => onDelete(row)}><Trash2 size={14} /></button>}
          </td>
        </tr>)}</tbody></table>
        <div className="table-pagination"><span>Showing <b>{Math.min((page - 1) * pageSize + 1, rows.length)}–{Math.min(page * pageSize, rows.length)}</b> of <b>{rows.length}</b> {config.resource}</span><div><button disabled={page <= 1} aria-label="Previous page" onClick={() => setPage(current => Math.max(1, current - 1))}><ChevronLeft size={16} /></button><span className="page-number">{page} / {pageCount}</span><button disabled={page >= pageCount} aria-label="Next page" onClick={() => setPage(current => Math.min(pageCount, current + 1))}><ChevronRight size={16} /></button></div></div>
      </div>}
    </section>
  </div>;
}

function renderCell(active, key, row, openProfile) {
  if (key === 'patient') return <button className="person-cell" onClick={openProfile}><span className="avatar avatar-0">{initials(row.first_name, row.last_name)}</span><span><b>{personName(row)}</b><small>{row.email || `Patient #${row.id}`}</small></span></button>;
  if (key === 'doctor') return <div className="person-cell static"><span className="avatar avatar-2">{initials(row.first_name, row.last_name)}</span><span><b>Dr. {personName(row)}</b><small>{row.email}</small></span></div>;
  if (key === 'medicine') return <div className="person-cell static"><span className="medicine-symbol"><Pill size={16} /></span><span><b>{row.name}</b><small>SKU · MED-{String(row.id).padStart(4,'0')}</small></span></div>;
  if (key === 'bill') return <span className="bill-number">INV-{String(row.id).padStart(5,'0')}</span>;
  if (key === 'bill_number') return <span className="bill-number">INV-{String(row.bill_number).padStart(5,'0')}</span>;
  if (key === 'when' || key === 'start_at' || key === 'issued_at' || key === 'recorded_at' || key === 'admitted_at' || key === 'paid_at' || key === 'created_at') {
    return <span className="date-cell">{key === 'when' ? dateTime(row.start_at) : ['start_at','issued_at','recorded_at','admitted_at','paid_at'].includes(key) ? dateTime(row[key]) : shortDate(row[key])}</span>;
  }
  if (key === 'age') return <span className="subtle-cell">{row.age} yrs</span>;
  if (key === 'blood_type') return <span className="blood-chip">{row.blood_type || '—'}</span>;
  if (key === 'phone') return <span className="subtle-cell">{row.phone}</span>;
  if (key === 'patient_name') return <div className="person-cell compact"><span className="avatar avatar-1">{initials(...(row.patient_name || '?').split(' '))}</span><b>{row.patient_name}</b></div>;
  if (key === 'doctor_name') return <span className="doctor-text">Dr. {row.doctor_name}</span>;
  if (key === 'specialization' || key === 'department_name' || key === 'ward_type') return <span className="soft-tag">{row[key] || '—'}</span>;
  if (key === 'status' || key === 'availability') return <StatusBadge status={row[key]} />;
  if (key === 'consultation_fee' || key === 'unit_price' || key === 'total_amount' || key === 'paid_amount' || key === 'balance' || key === 'amount') {
    return <span className={`money-cell ${key === 'balance' && Number(row[key]) > 0 ? 'money-due' : ''}`}>{currency(row[key])}</span>;
  }
  if (key === 'stock_quantity') return <span className={`stock-value ${row.stock_quantity < 20 ? 'stock-low' : ''}`}>{row.stock_quantity}<small>{row.stock_quantity < 20 ? 'Low stock' : 'units'}</small></span>;
  if (key === 'follow_up_date' || key === 'due_date') return <span className="subtle-cell">{shortDate(row[key])}</span>;
  if (key === 'reference') return <span className="reference-cell">{row[key] || '—'}</span>;
  if (key === 'name' && active === 'wards') return <span className="ward-name-cell"><Building2 size={15} />{row.name}</span>;
  return <span className="table-text" title={row[key] || ''}>{row[key] || '—'}</span>;
}

function StatusBadge({ status }) {
  const value = String(status || 'unknown');
  const label = value.replace(/_/g, ' ');
  return <span className={`status-badge status-${value}`}><i />{label}</span>;
}

function AppointmentCalendar({ rows, onEdit, onDelete, onQuick }) {
  const [selected, setSelected] = useState(0);
  const today = new Date();
  const todayKey = localDateKey(today);
  const weekEnd = new Date(today);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const weekEndKey = `${weekEnd.getFullYear()}-${String(weekEnd.getMonth()+1).padStart(2,'0')}-${String(weekEnd.getDate()).padStart(2,'0')}`;
  const days = useMemo(() => {
    const grouped = {};
    for (const row of rows) {
      const key = String(row.start_at).slice(0, 10);
      if (key < todayKey || key >= weekEndKey) continue;
      (grouped[key] ||= []).push(row);
    }
    return Object.entries(grouped).sort(([a],[b]) => a.localeCompare(b)).slice(0, 7);
  }, [rows, todayKey, weekEndKey]);
  useEffect(() => {
    const todayIndex = days.findIndex(([date]) => date === todayKey);
    setSelected(todayIndex >= 0 ? todayIndex : 0);
  }, [days, todayKey]);
  const selectedDay = days[Math.min(selected, Math.max(days.length - 1, 0))];
  const visibleRows = days.flatMap(([, items]) => items);
  return <div className="calendar-layout">
    <div className="calendar-main">
      <div className="calendar-controls"><div className="calendar-month"><div className="month-mark"><CalendarDays size={16} /></div><div><b>{selectedDay ? new Date(`${selectedDay[0]}T12:00:00`).toLocaleDateString('en-US',{month:'long',year:'numeric'}) : 'No dates'}</b><span>Appointments at a glance</span></div></div>
        <div className="calendar-arrows"><button disabled={selected <= 0} onClick={() => setSelected(selected - 1)} aria-label="Previous day"><ChevronLeft size={17} /></button><button disabled={selected >= days.length - 1} onClick={() => setSelected(selected + 1)} aria-label="Next day"><ChevronRight size={17} /></button></div></div>
      <div className="day-strip">{days.map(([date, items], index) => <button key={date} className={`day-pill ${index === selected ? 'selected' : ''}`} onClick={() => setSelected(index)}>
        <span>{new Date(`${date}T12:00:00`).toLocaleDateString('en-US',{weekday:'short'})}</span><b>{new Date(`${date}T12:00:00`).getDate()}</b><i>{items.length}</i>
      </button>)}</div>
      <div className="timeline">{selectedDay?.[1].sort((a,b) => String(a.start_at).localeCompare(String(b.start_at))).map((row, i) => <div className="timeline-row" key={row.id}>
        <span className="timeline-time">{new Date(String(row.start_at).replace(' ','T')).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</span>
        <div className={`timeline-card timeline-card-${i % 4}`}><div className="timeline-card-top"><div><b>{row.patient_name}</b><span>{row.reason}</span></div><StatusBadge status={row.status} /></div>
          <div className="timeline-card-bottom"><div className="doctor-mini"><span className="avatar avatar-2">{initials(...row.doctor_name.split(' '))}</span><span>Dr. {row.doctor_name}</span></div><span className="duration"><Clock3 size={13} /> 30 min</span>
                <div className="calendar-actions">{['scheduled','checked_in'].includes(row.status) && <button title="Cancel appointment" aria-label="Cancel appointment" onClick={() => onQuick('cancel', row)}><X size={13} /></button>}<button title="Edit appointment" aria-label="Edit appointment" onClick={() => onEdit(row)}><Pencil size={13} /></button><button title="Delete appointment" aria-label="Delete appointment" onClick={() => onDelete(row)}><Trash2 size={13} /></button></div>
          </div>
        </div></div>) || <div className="inline-empty">No visits scheduled for this date.</div>}</div>
    </div>
    <aside className="calendar-side"><div className="calendar-side-top"><span className="section-kicker">SCHEDULE SUMMARY</span>    <div className="calendar-ring"><div><b>{visibleRows.length}</b><span>visits</span></div></div><p>Appointments over the next seven days</p></div>
    <div className="summary-stats"><div><span className="summary-dot dot-teal" /><span>Scheduled</span><b>{visibleRows.filter(r=>r.status==='scheduled').length}</b></div><div><span className="summary-dot dot-gold" /><span>Checked in</span><b>{visibleRows.filter(r=>r.status==='checked_in').length}</b></div><div><span className="summary-dot dot-violet" /><span>Completed</span><b>{visibleRows.filter(r=>r.status==='completed').length}</b></div></div>
      <div className="calendar-note"><Sparkles size={16} /><span>Double-booking checks protect your team and patients at the moment of booking.</span></div></aside>
  </div>;
}

function CapacityRibbon({ rows }) {
  const total = rows.length;
  const occupied = rows.filter(row => row.status === 'occupied').length;
  const free = rows.filter(row => row.status === 'available').length;
  return <div className="capacity-ribbon"><div><span className="capacity-icon"><BedDouble size={17} /></span><span><small>TOTAL CAPACITY</small><b>{total} beds</b></span></div><div><span className="capacity-dot dot-occupied" /><span><small>OCCUPIED</small><b>{occupied}</b></span></div><div><span className="capacity-dot dot-free" /><span><small>AVAILABLE</small><b>{free}</b></span></div><div className="capacity-meter"><div><span>Utilization</span><b>{total ? Math.round(occupied / total * 100) : 0}%</b></div><div className="meter-track"><i style={{width:`${total ? occupied / total * 100 : 0}%`}} /></div></div></div>;
}

function BillingRibbon({ rows, onNavigate }) {
  const billed = rows.reduce((sum,row) => sum + Number(row.total_amount || 0), 0);
  const collected = rows.reduce((sum,row) => sum + Number(row.paid_amount || 0), 0);
  const outstanding = rows.reduce((sum,row) => sum + Number(row.balance || 0), 0);
  return <div className="billing-ribbon"><div><span className="billing-icon"><CircleDollarSign size={17} /></span><span><small>TOTAL BILLED</small><b>{currency(billed)}</b></span></div><div><span className="billing-icon billing-collected"><Check size={17} /></span><span><small>COLLECTED</small><b>{currency(collected)}</b></span></div><div><span className="billing-icon billing-due"><Clock3 size={17} /></span><span><small>OUTSTANDING</small><b>{currency(outstanding)}</b></span></div><div className="billing-history-link"><span>Payment history</span><button onClick={() => onNavigate('payments')}>View payments <ArrowRight size={14} /></button></div></div>;
}

function ResourceModal({ modal, onClose, onSubmit, saving }) {
  const config = modules[modal.resource];
  const [form, setForm] = useState(() => {
    const initial = { ...(modal.preset || {}) };
    for (const [key, , type] of config.fields) {
      const value = modal.record?.[key];
      if (value !== undefined) initial[key] = type === 'datetime-local' ? String(value).replace(' ', 'T').slice(0,16) : value ?? '';
    }
    if (config.fields.some(field => field[0] === 'issued_at') && !initial.issued_at) initial.issued_at = nowLocal();
    if (config.fields.some(field => field[0] === 'recorded_at') && !initial.recorded_at) initial.recorded_at = nowLocal();
    if (config.fields.some(field => field[0] === 'admitted_at') && !initial.admitted_at) initial.admitted_at = nowLocal();
    if (config.fields.some(field => field[0] === 'start_at') && !initial.start_at) {
      const start = new Date(nowLocal());
      start.setHours(start.getHours() + 1);
      initial.start_at = `${start.getFullYear()}-${String(start.getMonth()+1).padStart(2,'0')}-${String(start.getDate()).padStart(2,'0')}T${String(start.getHours()).padStart(2,'0')}:00`;
      const end = new Date(start.getTime() + 30 * 60000);
      initial.end_at = `${end.getFullYear()}-${String(end.getMonth()+1).padStart(2,'0')}-${String(end.getDate()).padStart(2,'0')}T${String(end.getHours()).padStart(2,'0')}:${String(end.getMinutes()).padStart(2,'0')}`;
    }
    return initial;
  });
  const [medicalDetails, setMedicalDetails] = useState({ previous_history: '', diagnosis: '', doctor_id: '', treatment: '' });
  const [options, setOptions] = useState({});
  const [medicineItem, setMedicineItem] = useState({ medicine_id: '', dosage: '1 tablet', frequency: 'Once daily', duration: '7 days', quantity: '7' });
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingItem, setLoadingItem] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const needed = [...new Set(config.fields.map(field => field[4]).filter(value => typeof value === 'string' && value.length > 0))];
    if (modal.resource === 'patients' && modal.mode === 'create') needed.push('doctors');
    if (modal.resource === 'prescriptions') needed.push('medicines');
    if (modal.resource === 'admissions') needed.push('beds');
    Promise.all(needed.map(async resource => {
      const records = await api.list(resource);
      return [resource, modal.resource === 'admissions' && resource === 'beds'
        ? records.filter(bed => bed.status === 'available')
        : records];
    })).then(results => {
      setOptions(current => ({ ...current, ...Object.fromEntries(results) }));
    }).catch(error => setError(`Could not load form options: ${errorMessage(error)}`)).finally(() => setLoadingOptions(false));
    if (!needed.length) setLoadingOptions(false);
  }, [config.fields, modal.resource]);
  useEffect(() => {
    if (modal.resource !== 'prescriptions' || modal.mode !== 'edit') return;
    setLoadingItem(true);
    api.prescriptionItems(modal.record.id).then(items => {
      if (items[0]) setMedicineItem({ ...items[0], medicine_id: String(items[0].medicine_id), quantity: String(items[0].quantity) });
    }).catch(error => setError(`Could not load prescribed medicines: ${errorMessage(error)}`)).finally(() => setLoadingItem(false));
  }, [modal.mode, modal.record, modal.resource]);

  const update = (key, value) => setForm(current => {
    const next = { ...current, [key]: value };
    if (key === 'start_at' && next.end_at) {
      const end = new Date(new Date(value).getTime() + 30 * 60000);
      next.end_at = `${end.getFullYear()}-${String(end.getMonth()+1).padStart(2,'0')}-${String(end.getDate()).padStart(2,'0')}T${String(end.getHours()).padStart(2,'0')}:${String(end.getMinutes()).padStart(2,'0')}`;
    }
    return next;
  });
  const submit = event => {
    event.preventDefault();
    setError('');
    const payload = {};
    for (const [key, , type] of config.fields) {
      const raw = form[key];
      if (raw === undefined || raw === '') continue;
      payload[key] = type === 'number' ? Number(raw) : type === 'datetime-local' ? raw.replace('T',' ') + ':00' : raw;
    }
    if (modal.resource === 'prescriptions') {
      if (!medicineItem.medicine_id) { setError('Choose a medicine to add to this prescription.'); return; }
      const item = { ...medicineItem, medicine_id: Number(medicineItem.medicine_id), quantity: Number(medicineItem.quantity) };
      if (modal.mode === 'create') payload.items = [item];
      else payload.item = item;
    }
    if (modal.resource === 'patients' && modal.mode === 'create') {
      const details = {
        previous_history: medicalDetails.previous_history.trim(),
        diagnosis: medicalDetails.diagnosis.trim(),
        doctor_id: medicalDetails.doctor_id ? Number(medicalDetails.doctor_id) : '',
        treatment: medicalDetails.treatment.trim()
      };
      const hasDetails = Boolean(details.previous_history || details.diagnosis || details.doctor_id || details.treatment);
      if (hasDetails && !details.doctor_id) { setError('Select a doctor to record medical details.'); return; }
      if (hasDetails && !details.diagnosis) { setError('Enter a diagnosis or reason for consultation to record medical details.'); return; }
      if (hasDetails) payload.medical_details = details;
    }
    onSubmit(payload);
  };

  const personResource = ['patients','doctors'].includes(modal.resource);
  const heading = modal.mode === 'edit' ? `Edit ${config.singular}` : config.button;
  return <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <motion.div className="resource-modal" initial={{ opacity: 0, y: 16, scale: .985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: .985 }} transition={{ duration: .18 }}>
      <div className="modal-header"><div><span className="modal-kicker">{modal.mode === 'edit' ? 'RECORD DETAILS' : 'NEW RECORD'}</span><h2>{heading}</h2><p>{modal.mode === 'edit' ? 'Update the details below. Changes are saved to the hospital record.' : `Add a ${config.singular} to MediCore.`}</p></div><button className="modal-close" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></div>
      {loadingOptions && <div className="form-loading"><LoaderCircle size={16} className="spin" /> Preparing linked records…</div>}
      {error && <div className="form-error"><AlertCircle size={16} />{error}</div>}
      <form onSubmit={submit} className="resource-form">
        <div className={`form-grid ${personResource ? 'form-grid-two' : ''}`}>
          {config.fields.map(([key,label,type,required,choices,step]) => {
            const full = type === 'textarea' || ['address','emergency_contact','allergies','observations','treatment','instructions','description'].includes(key);
            return <label key={key} className={`form-field ${full ? 'field-full' : ''}`}><span>{label}{required && <i>*</i>}</span>
              {type === 'textarea' ? <textarea value={form[key] ?? ''} required={required} rows={3} onChange={event => update(key,event.target.value)} placeholder={`Enter ${label.toLowerCase()}`} />
                : type === 'select' ? <select required={required} value={form[key] ?? ''} onChange={event => update(key,event.target.value)}><option value="">Select {label.toLowerCase()}</option>
                  {Array.isArray(choices) ? choices.map(value => <option key={value} value={value}>{value.replaceAll('_',' ')}</option>)
                    : (options[choices] || []).map(option => <option key={option.id} value={option.id}>{choices === 'patients' ? `${option.first_name} ${option.last_name}` : choices === 'doctors' ? `Dr. ${option.first_name} ${option.last_name} · ${option.specialization}` : choices === 'departments' ? option.name : choices === 'beds' ? `${option.ward_name} · Bed ${option.bed_number}` : choices === 'bills' ? `INV-${String(option.id).padStart(5,'0')} · ${option.patient_name} · ${currency(option.balance)}` : `#${option.id}`}</option>)}
                </select>
                : <input type={type} required={required} step={step} max={key === 'admitted_at' ? nowLocal() : undefined} value={form[key] ?? ''} onChange={event => update(key,event.target.value)} placeholder={type === 'number' ? '0.00' : ''} />}</label>;
          })}
          {modal.resource === 'patients' && modal.mode === 'create' && <section className="patient-medical-section field-full" aria-labelledby="patient-medical-heading">
                <div className="patient-medical-heading"><FileHeart size={17} /><div><b id="patient-medical-heading">Medical details</b><small>To save a consultation, select a doctor and enter a diagnosis or reason; history and treatment notes are optional.</small></div></div>
                <div className="patient-medical-grid">
                  <label className="form-field"><span>Previous medical history</span><textarea rows={3} value={medicalDetails.previous_history} onChange={event => setMedicalDetails(current => ({ ...current, previous_history: event.target.value }))} placeholder="Relevant past conditions, procedures, or history" /></label>
                  <label className="form-field"><span>Current diagnosis / reason for consultation</span><textarea rows={3} value={medicalDetails.diagnosis} onChange={event => setMedicalDetails(current => ({ ...current, diagnosis: event.target.value }))} placeholder="Enter the consultation diagnosis or reason" /></label>
                  <label className="form-field"><span>Doctor consulted</span><select value={medicalDetails.doctor_id} onChange={event => setMedicalDetails(current => ({ ...current, doctor_id: event.target.value }))}><option value="">Select doctor (optional)</option>{(options.doctors || []).map(doctor => <option key={doctor.id} value={doctor.id}>Dr. {doctor.first_name} {doctor.last_name} · {doctor.specialization}</option>)}{!options.doctors?.length && <option value="" disabled>No registered doctors</option>}</select></label>
                  <label className="form-field"><span>Prescription / treatment notes <small>(optional)</small></span><textarea rows={3} value={medicalDetails.treatment} onChange={event => setMedicalDetails(current => ({ ...current, treatment: event.target.value }))} placeholder="Medication, advice, or follow-up plan" /></label>
                </div>
          </section>}
        </div>
        {modal.resource === 'prescriptions' && <div className="medicine-editor"><div className="medicine-editor-heading"><span className="form-section-icon"><Pill size={16} /></span><div><b>Medication</b><small>{modal.mode === 'edit' ? 'Update the prescribed medicine and directions.' : 'Add the prescribed medicine and directions.'}</small></div></div>
          <div className="form-grid form-grid-two">
            <label className="form-field field-full"><span>Medicine<i>*</i></span><select required value={medicineItem.medicine_id} onChange={event => setMedicineItem({ ...medicineItem, medicine_id: event.target.value })}><option value="">Select medicine</option>{(options.medicines || []).map(medicine => <option value={medicine.id} key={medicine.id}>{medicine.name} · {medicine.strength} · {medicine.stock_quantity} in stock</option>)}</select></label>
            {[
              ['dosage','Dose'],['frequency','Frequency'],['duration','Duration'],['quantity','Quantity']
            ].map(([key,label]) => <label className="form-field" key={key}><span>{label}<i>*</i></span><input type={key === 'quantity' ? 'number' : 'text'} min={key === 'quantity' ? 1 : undefined} required value={medicineItem[key]} onChange={event => setMedicineItem({ ...medicineItem, [key]: event.target.value })} /></label>)}
          </div></div>}
        <div className="modal-footer"><span><i>*</i> Required fields</span><div><button type="button" className="secondary-btn" onClick={onClose}>Cancel</button><button type="submit" className="primary-btn" disabled={saving || loadingOptions || loadingItem}>{saving ? <><LoaderCircle size={16} className="spin" /> Saving…</> : <><Check size={16} /> {modal.mode === 'edit' ? 'Save changes' : 'Create record'}</>}</button></div></div>
      </form>
    </motion.div>
  </motion.div>;
}

function DoctorProfilePanel({ profile, onClose, onEdit }) {
  const { doctor, appointments } = profile;
  const upcoming = appointments
    .filter(item => ['scheduled', 'checked_in'].includes(item.status) && new Date(String(item.start_at).replace(' ', 'T')) >= new Date())
    .sort((a, b) => String(a.start_at).localeCompare(String(b.start_at)));
  return <motion.div className="modal-backdrop profile-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <motion.aside className="profile-panel" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 30, opacity: 0 }}>
      <div className="profile-cover"><div className="profile-topline"><span>MEDICORE · CARE TEAM PROFILE</span><button className="modal-close" onClick={onClose} aria-label="Close clinician profile"><X size={19} /></button></div><div className="profile-identity"><div className="profile-avatar">{initials(doctor.first_name, doctor.last_name)}</div><div><h2>Dr. {personName(doctor)}</h2><span>Clinician ID · MC-DOC-{String(doctor.id).padStart(4, '0')}</span></div></div></div>
      <div className="profile-body">
        <div className="profile-facts">
          <div><span>SPECIALTY</span><b>{doctor.specialization}</b></div><div><span>DEPARTMENT</span><b>{doctor.department_name || '—'}</b></div>
          <div><span>AVAILABILITY</span><b><StatusBadge status={doctor.availability} /></b></div><div><span>CONSULTATION FEE</span><b>{currency(doctor.consultation_fee)}</b></div>
          <div><span>PHONE</span><b>{doctor.phone || '—'}</b></div><div><span>EMAIL</span><b>{doctor.email || '—'}</b></div>
        </div>
        <div className="profile-section compact-section"><div className="profile-section-title"><div><span className="section-kicker">SCHEDULE</span><h3>Upcoming appointments</h3></div><span className="count-pill">{upcoming.length}</span></div>
          {upcoming.slice(0, 5).map(item => <div className="profile-appointment" key={item.id}><CalendarDays size={15} /><span><b>{dateTime(item.start_at)} · {item.patient_name}</b><small>{item.reason}</small></span></div>)}
          {!upcoming.length && <div className="profile-empty">No upcoming appointments are scheduled.</div>}
        </div>
        <div className="profile-bottom"><span>{appointments.length} appointments on record</span><button className="secondary-btn" onClick={() => onEdit(doctor)}><Pencil size={14} /> Edit clinician</button></div>
      </div>
    </motion.aside>
  </motion.div>;
}

function ProfilePanel({ profile, onClose }) {
  const patient = profile.patient;
  return <motion.div className="modal-backdrop profile-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <motion.aside className="profile-panel" initial={{x:40,opacity:0}} animate={{x:0,opacity:1}} exit={{x:30,opacity:0}}>
      <div className="profile-cover"><div className="profile-topline"><span>MEDICORE · PATIENT PROFILE</span><button className="modal-close" onClick={onClose}><X size={19} /></button></div><div className="profile-identity"><div className="profile-avatar">{initials(patient.first_name,patient.last_name)}</div><div><h2>{personName(patient)}</h2><span>Patient ID · MC-{String(patient.id).padStart(5,'0')}</span></div></div></div>
      <div className="profile-body"><div className="profile-facts"><div><span>AGE</span><b>{patient.age ? `${patient.age} years` : '—'}</b></div><div><span>BLOOD TYPE</span><b className="blood-chip">{patient.blood_type || 'Unknown'}</b></div><div><span>PHONE</span><b>{patient.phone || '—'}</b></div><div><span>EMAIL</span><b>{patient.email || '—'}</b></div></div>
        <div className="profile-section"><div className="profile-section-title"><div><span className="section-kicker">CARE TIMELINE</span><h3>Recent clinical notes</h3></div><span className="count-pill">{profile.records.length}</span></div>
          {profile.records.length ? profile.records.slice(0,5).map(record => <div className="profile-record" key={record.id}><span className="record-line" /><div><b>{record.diagnosis}</b><span>{shortDate(record.recorded_at)} · Consulted Dr. {record.doctor_name}</span><p><strong>History / clinical observations:</strong> {record.observations || 'None recorded.'}</p>{record.treatment && <p><strong>Treatment notes:</strong> {record.treatment}</p>}</div></div>) : <div className="profile-empty">No clinical history recorded yet.</div>}
        </div>
        <div className="profile-section compact-section"><div className="profile-section-title"><div><span className="section-kicker">SCHEDULE</span><h3>Upcoming visits</h3></div><span className="count-pill">{profile.appointments.filter(item => ['scheduled','checked_in'].includes(item.status) && new Date(String(item.start_at).replace(' ', 'T')) >= new Date()).length}</span></div>
          {profile.appointments.filter(item => ['scheduled','checked_in'].includes(item.status) && new Date(String(item.start_at).replace(' ', 'T')) >= new Date()).slice(0,3).map(item => <div className="profile-appointment" key={item.id}><CalendarDays size={15} /><span><b>{dateTime(item.start_at)}</b><small>Dr. {item.doctor_name} · {item.reason}</small></span></div>)}
        </div>
        {patient.allergies && <div className="allergy-note"><AlertCircle size={17} /><span><b>Allergies & sensitivities</b><small>{patient.allergies}</small></span></div>}
        <div className="profile-bottom"><span>Registered {shortDate(patient.created_at)}</span><span><ShieldCheck size={14} /> Confidential health record</span></div>
      </div>
    </motion.aside>
  </motion.div>;
}

function PrescriptionPreview({ detail, onClose }) {
  const { prescription, items } = detail;
  return <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <motion.section className="prescription-preview" initial={{opacity:0,y:12,scale:.99}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:8}}>
      <div className="modal-header"><div><span className="modal-kicker">PRESCRIPTION · RX-{String(prescription.id).padStart(5,'0')}</span><h2>{prescription.patient_name}</h2><p>Prescribed by Dr. {prescription.doctor_name} · {shortDate(prescription.issued_at)}</p></div><button className="modal-close" onClick={onClose} aria-label="Close prescription"><X size={19} /></button></div>
      <div className="prescription-preview-body"><div className="prescription-count"><Pill size={16} /><span>{items.length} {items.length === 1 ? 'medicine' : 'medicines'} prescribed</span></div>
        {items.length ? <div className="prescription-items">{items.map(item => <article className="prescription-item-card" key={item.id}><div className="prescription-pill-icon"><Pill size={17} /></div><div className="prescription-item-main"><div><b>{item.medicine_name}</b><span>{item.strength}</span></div><small>{item.dosage} · {item.frequency} · {item.duration}</small></div><span className="quantity-chip">× {item.quantity}</span></article>)}</div> : <div className="profile-empty">No medicine items are linked to this prescription.</div>}
        {prescription.instructions && <div className="prescription-directions"><span>INSTRUCTIONS</span><p>{prescription.instructions}</p></div>}
      </div>
      <div className="modal-footer"><span>Confidential clinical information</span><div><button className="secondary-btn" onClick={onClose}>Close</button></div></div>
    </motion.section>
  </motion.div>;
}

function TableSkeleton() {
  return <div className="table-skeleton">{[1,2,3,4,5].map(row => <div className="skeleton-row" key={row}><i /><i /><i /><i /><i /></div>)}</div>;
}

export default App;
