import React, { useState, useEffect, useMemo } from 'react';
import {
    Lock,
    CheckCircle2,
    UserCheck,
    Plus,
    Trash2,
    Users,
    IndianRupee,
    FolderKanban,
    GraduationCap,
    Calendar,
    FileText,
    Target,
    CreditCard,
    Printer,
    AlertCircle,
    Code2,
    Mail,
    Phone,
    User,
    RefreshCw
} from 'lucide-react';
import API from '../api/axios';

const DEFAULT_DEVELOPERS = [
    { id: 'rushikesh-rakhe', name: 'RUSHIKESH RAKHE', role: 'Lead Developer' },
    { id: 'pratik-gaikwad', name: 'PRATIK GAIKWAD', role: 'Developer' },
    { id: 'prem-sawant', name: 'PREM SAWANT', role: 'Developer' },
    { id: 'sumit-gaikwad', name: 'SUMIT GAIKWAD', role: 'Developer' },
];

const DEFAULT_DOMAINS = [
    'Web Development',
    'AI / ML',
    'Mobile App',
    'IoT / Hardware',
    'Blockchain',
    'Cybersecurity',
    'Data Science',
    'Design',
    'Development',
    'Research',
    'Other',
];

const DEFAULT_BRANCHES = [
    'Computer Science (CSE)',
    'Information Technology (IT)',
    'AI & Data Science (AIDS)',
    'Electronics & Telecom (ENTC)',
    'Mechanical Engineering',
    'Civil Engineering',
    'Electrical Engineering',
    'MCA / BCA',
    'Other',
];

const DEFAULT_YEARS = [
    'Final Year (BE / B.Tech)',
    'Third Year (TE)',
    'Second Year (SE)',
    'Diploma Final Year',
    'M.Tech / MCA',
    'Other',
];

const DEFAULT_PAYMENT_MODES = ['UPI', 'Cash', 'Bank Transfer', 'Pending', 'Other'];

const RECEIPT_STORAGE_KEY = 'taskmatrix_student_intake_receipt';

const formatINR = (amount) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(Number.isFinite(amount) ? amount : 0);

const getInitials = (name = '') =>
    name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

const emptyMember = () => ({ name: '', email: '', phone: '' });

const StudentIntake = () => {
    const [meta, setMeta] = useState({
        developers: DEFAULT_DEVELOPERS,
        domains: DEFAULT_DOMAINS,
        branches: DEFAULT_BRANCHES,
        academicYears: DEFAULT_YEARS,
        paymentModes: DEFAULT_PAYMENT_MODES,
    });

    const [selectedDevelopers, setSelectedDevelopers] = useState([]);
    const [projectTitle, setProjectTitle] = useState('');
    const [category, setCategory] = useState('Web Development');
    const [techStack, setTechStack] = useState('');
    const [deadline, setDeadline] = useState('');

    const [collegeName, setCollegeName] = useState('');
    const [branch, setBranch] = useState('Computer Science (CSE)');
    const [academicYear, setAcademicYear] = useState('Final Year (BE / B.Tech)');

    const [groupMembers, setGroupMembers] = useState([emptyMember()]);

    const [totalCost, setTotalCost] = useState('');
    const [advancePaid, setAdvancePaid] = useState('');
    const [paymentMode, setPaymentMode] = useState('UPI');
    const [transactionId, setTransactionId] = useState('');

    const [description, setDescription] = useState('');
    const [expectedOutcome, setExpectedOutcome] = useState('');

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [receipt, setReceipt] = useState(() => {
        try {
            const saved = sessionStorage.getItem(RECEIPT_STORAGE_KEY);
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    });

    useEffect(() => {
        let active = true;
        API.get('/intake/meta')
            .then((res) => {
                if (active && res.data?.data) {
                    setMeta((prev) => ({
                        developers: res.data.data.developers?.length ? res.data.data.developers : prev.developers,
                        domains: res.data.data.domains?.length ? res.data.data.domains : prev.domains,
                        branches: res.data.data.branches?.length ? res.data.data.branches : prev.branches,
                        academicYears: res.data.data.academicYears?.length ? res.data.data.academicYears : prev.academicYears,
                        paymentModes: res.data.data.paymentModes?.length ? res.data.data.paymentModes : prev.paymentModes,
                    }));
                }
            })
            .catch(() => {
                // Keep default fallback metadata silently
            });
        return () => {
            active = false;
        };
    }, []);

    const numericTotal = Number(totalCost) || 0;
    const numericAdvance = Number(advancePaid) || 0;
    const isOverpaid = numericAdvance > numericTotal;
    const remainingAmount = useMemo(
        () => Math.max(0, numericTotal - numericAdvance),
        [numericTotal, numericAdvance]
    );
    const paidPercentage = useMemo(() => {
        if (numericTotal <= 0) return 0;
        return Math.min(100, Math.round((numericAdvance / numericTotal) * 100));
    }, [numericTotal, numericAdvance]);

    const toggleDeveloper = (devName) => {
        setSelectedDevelopers((prev) =>
            prev.includes(devName)
                ? prev.filter((name) => name !== devName)
                : [...prev, devName]
        );
    };

    const handleMemberChange = (index, field, value) => {
        setGroupMembers((prev) =>
            prev.map((member, i) => (i === index ? { ...member, [field]: value } : member))
        );
    };

    const handleAddMember = () => {
        setGroupMembers((prev) => [...prev, emptyMember()]);
    };

    const handleRemoveMember = (index) => {
        if (groupMembers.length <= 1) return;
        setGroupMembers((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (selectedDevelopers.length === 0) {
            setError('Please select at least one developer for your project.');
            return;
        }
        if (!projectTitle.trim()) {
            setError('Please enter your Project Title.');
            return;
        }
        if (isOverpaid) {
            setError('Advance Paid cannot be greater than Total Project Cost.');
            return;
        }
        if (!description.trim()) {
            setError('Please enter your Project Description / Abstract.');
            return;
        }
        if (!expectedOutcome.trim()) {
            setError('Please specify the Expected Outcome of your project.');
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                projectTitle: projectTitle.trim(),
                selectedDevelopers,
                groupMembers: groupMembers.map((m) => ({
                    name: m.name.trim(),
                    email: m.email.trim(),
                    phone: m.phone.trim(),
                })),
                totalCost: numericTotal,
                advancePaid: numericAdvance,
                paymentMode,
                transactionId: transactionId.trim(),
                description: description.trim(),
                expectedOutcome: expectedOutcome.trim(),
                collegeName: collegeName.trim(),
                branch,
                academicYear,
                category,
                techStack: techStack.trim(),
                deadline: deadline || undefined,
            };

            const res = await API.post('/intake/submit', payload);
            const submittedReceipt = res.data?.data?.receipt;
            setReceipt(submittedReceipt);
            try {
                sessionStorage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(submittedReceipt));
            } catch {
                // Ignore storage quota issues
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    'Could not submit project intake. Please verify all details and try again.'
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleNewSubmission = () => {
        setReceipt(null);
        setSelectedDevelopers([]);
        setProjectTitle('');
        setCategory('Web Development');
        setTechStack('');
        setDeadline('');
        setCollegeName('');
        setBranch('Computer Science (CSE)');
        setAcademicYear('Final Year (BE / B.Tech)');
        setGroupMembers([emptyMember()]);
        setTotalCost('');
        setAdvancePaid('');
        setPaymentMode('UPI');
        setTransactionId('');
        setDescription('');
        setExpectedOutcome('');
        setError('');
        try {
            sessionStorage.removeItem(RECEIPT_STORAGE_KEY);
        } catch {
            // Ignore
        }
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] text-slate-900 py-8 px-4 md:px-8 selection:bg-black selection:text-white">
            <div className="max-w-4xl mx-auto space-y-6">
                {/* Locked Portal Top Bar — Zero Navigation Links */}
                <header className="flex flex-col sm:flex-row items-center justify-between gap-4 print:mb-4">
                    <div className="flex flex-col items-center sm:items-start">
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                            Student Onboarding
                        </span>
                        <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase italic leading-none mt-1">
                            Project Intake Portal
                        </h1>
                    </div>

                    <div className="flex items-center gap-3 bg-white px-5 py-2.5 rounded-2xl border border-slate-100 shadow-sm">
                        <div className="w-8 h-8 bg-[#121212] rounded-lg flex items-center justify-center shadow-md">
                            <span className="text-white font-black text-sm">T</span>
                        </div>
                        <span className="text-base font-black text-slate-900 uppercase italic tracking-widest">
                            TaskMatrix
                        </span>
                    </div>

                    <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#121212] text-white text-[9px] font-black uppercase tracking-widest shadow-sm print:hidden">
                        <Lock size={12} />
                        Restricted Student View
                    </div>
                </header>

                {receipt ? (
                    <div
                        key="receipt"
                        className="bg-white rounded-[2rem] border border-slate-100 shadow-xl p-6 md:p-10 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500"
                    >
                            {/* Receipt Header */}
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                                        <CheckCircle2 size={28} />
                                    </div>
                                    <div>
                                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                                            Submission Confirmed
                                        </span>
                                        <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase italic">
                                            {receipt.projectTitle}
                                        </h2>
                                        <p className="text-xs font-bold text-slate-400 mt-0.5">
                                            Submitted on{' '}
                                            {receipt.submittedAt
                                                ? new Date(receipt.submittedAt).toLocaleString('en-IN')
                                                : new Date().toLocaleString('en-IN')}
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-slate-50 border border-slate-100 rounded-2xl px-5 py-3 text-left md:text-right">
                                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
                                        Reference Code
                                    </p>
                                    <p className="text-lg font-black text-slate-900 tracking-wider mt-0.5">
                                        {receipt.referenceCode}
                                    </p>
                                </div>
                            </div>

                            {/* Restriction Notice */}
                            <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                                <Lock size={16} className="text-slate-700 mt-0.5 shrink-0" />
                                <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                                    Your project information has been securely recorded and routed to your selected developer(s). Full TaskMatrix workspace modules are restricted to developers only. Please keep your Reference Code for future payment or progress follow-ups.
                                </p>
                            </div>

                            {/* Key Meta Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Assigned Developers */}
                                <div className="p-5 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-3">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                        Selected Developer(s)
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {receipt.selectedDevelopers?.map((dev, i) => (
                                            <span
                                                key={dev.name}
                                                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider ${
                                                    i === 0
                                                        ? 'bg-[#121212] text-white'
                                                        : 'bg-white text-slate-800 border border-slate-200'
                                                }`}
                                            >
                                                <UserCheck size={13} />
                                                {dev.name}
                                                {i === 0 && (
                                                    <span className="text-[8px] px-1.5 py-0.5 rounded bg-white/20">
                                                        Lead
                                                    </span>
                                                )}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* Domain & Academic Details */}
                                <div className="p-5 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-2">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                        Project & Academic Info
                                    </p>
                                    <div className="text-xs font-bold text-slate-700 space-y-1">
                                        <p>
                                            <span className="text-slate-400 uppercase text-[10px] mr-2">Domain:</span>
                                            {receipt.category}
                                            {receipt.techStack ? ` • ${receipt.techStack}` : ''}
                                        </p>
                                        {receipt.deadline && (
                                            <p>
                                                <span className="text-slate-400 uppercase text-[10px] mr-2">Deadline:</span>
                                                {new Date(receipt.deadline).toLocaleDateString('en-IN', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                })}
                                            </p>
                                        )}
                                        {(receipt.academicDetails?.collegeName ||
                                            receipt.academicDetails?.branch ||
                                            receipt.academicDetails?.academicYear) && (
                                            <p>
                                                <span className="text-slate-400 uppercase text-[10px] mr-2">Academic:</span>
                                                {[
                                                    receipt.academicDetails?.collegeName,
                                                    receipt.academicDetails?.branch,
                                                    receipt.academicDetails?.academicYear,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' • ')}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Financial Ledger */}
                            <div className="p-6 rounded-3xl bg-[#121212] text-white space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-white/50">
                                        Payment & Cost Summary
                                    </p>
                                    <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-white/10">
                                        Mode: {receipt.paymentDetails?.mode || 'Pending'}
                                        {receipt.paymentDetails?.transactionId
                                            ? ` • Ref: ${receipt.paymentDetails.transactionId}`
                                            : ''}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                                        <p className="text-[9px] font-black uppercase tracking-widest text-white/50">
                                            Total Project Cost
                                        </p>
                                        <p className="text-2xl font-black mt-1">{formatINR(receipt.totalCost)}</p>
                                    </div>
                                    <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/20">
                                        <p className="text-[9px] font-black uppercase tracking-widest text-emerald-300">
                                            Advance Paid
                                        </p>
                                        <p className="text-2xl font-black text-emerald-400 mt-1">
                                            {formatINR(receipt.advancePaid)}
                                        </p>
                                    </div>
                                    <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-400/20">
                                        <p className="text-[9px] font-black uppercase tracking-widest text-rose-200">
                                            Remaining Balance
                                        </p>
                                        <p className="text-2xl font-black text-rose-300 mt-1">
                                            {formatINR(receipt.remainingAmount)}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Group Members */}
                            <div className="space-y-3">
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                    Group Members ({receipt.studentGroup?.length || 0})
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {receipt.studentGroup?.map((member, idx) => (
                                        <div
                                            key={idx}
                                            className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col gap-1"
                                        >
                                            <p className="text-xs font-black text-slate-900 uppercase">
                                                {idx + 1}. {member.name}
                                            </p>
                                            <p className="text-xs font-semibold text-slate-500">{member.email}</p>
                                            <p className="text-xs font-semibold text-slate-500">{member.phone}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Abstract & Expected Outcome */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                        Project Description / Abstract
                                    </p>
                                    <p className="text-xs font-medium text-slate-700 leading-relaxed whitespace-pre-line">
                                        {receipt.description}
                                    </p>
                                </div>
                                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                        Expected Outcome
                                    </p>
                                    <p className="text-xs font-medium text-slate-700 leading-relaxed whitespace-pre-line">
                                        {receipt.expectedOutcome || 'Not specified'}
                                    </p>
                                </div>
                            </div>

                            {/* Actions (Print / Submit Another — No External Links) */}
                            <div className="flex flex-wrap justify-between items-center gap-4 pt-4 border-t border-slate-100 print:hidden">
                                <button
                                    type="button"
                                    onClick={handleNewSubmission}
                                    className="px-5 py-3 rounded-2xl border border-slate-200 text-slate-600 font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-2"
                                >
                                    <RefreshCw size={14} />
                                    Submit Another Project
                                </button>
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="px-7 py-3.5 rounded-2xl bg-[#121212] text-white font-black text-[10px] uppercase tracking-widest shadow-lg hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2"
                                >
                                    <Printer size={14} />
                                    Print / Save Receipt
                                </button>
                            </div>
                        </div>
                    ) : (
                        <form
                            key="form"
                            onSubmit={handleSubmit}
                            className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500"
                        >
                            {/* Gate Notice */}
                            <div className="bg-white rounded-2xl border border-slate-100 px-5 py-4 shadow-sm flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                                    <Lock size={16} />
                                </div>
                                <div>
                                    <p className="text-xs font-black text-slate-900 uppercase tracking-wide">
                                        Mandatory Student Project Registration
                                    </p>
                                    <p className="text-[11px] font-medium text-slate-500">
                                        Complete all project, group, developer, and payment details below to submit your project request.
                                    </p>
                                </div>
                            </div>

                            {/* 1. Select Developer(s) */}
                            <section className="bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 shadow-sm space-y-5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-3">
                                        <div className="w-1 h-7 bg-[#121212] rounded-full" />
                                        <div>
                                            <h2 className="text-base font-black text-slate-900 tracking-tight uppercase italic">
                                                Select Developer(s) *
                                            </h2>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                Choose one or multiple developers handling your project
                                            </p>
                                        </div>
                                    </div>
                                    <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-slate-50 border border-slate-100 text-slate-500">
                                        {selectedDevelopers.length} Selected
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    {meta.developers.map((dev) => {
                                        const selectedIdx = selectedDevelopers.indexOf(dev.name);
                                        const isSelected = selectedIdx !== -1;
                                        const isPrimary = selectedIdx === 0;

                                        return (
                                            <button
                                                key={dev.id || dev.name}
                                                type="button"
                                                onClick={() => toggleDeveloper(dev.name)}
                                                className={`p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between gap-3 ${
                                                    isSelected
                                                        ? 'bg-[#121212] border-[#121212] text-white shadow-lg'
                                                        : 'bg-slate-50/70 border-slate-100 text-slate-900 hover:border-slate-300 hover:bg-white'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div
                                                        className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                                                            isSelected
                                                                ? 'bg-white text-black'
                                                                : 'bg-white border border-slate-200 text-slate-700'
                                                        }`}
                                                    >
                                                        {getInitials(dev.name)}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-black tracking-wide truncate">
                                                            {dev.name}
                                                        </p>
                                                        <p
                                                            className={`text-[10px] font-bold uppercase tracking-widest mt-0.5 ${
                                                                isSelected ? 'text-white/60' : 'text-slate-400'
                                                            }`}
                                                        >
                                                            {isPrimary
                                                                ? 'Primary Lead'
                                                                : isSelected
                                                                ? 'Co-Developer'
                                                                : dev.role || 'Developer'}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div
                                                    className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 ${
                                                        isSelected
                                                            ? 'bg-emerald-500 border-emerald-500 text-white'
                                                            : 'border-slate-300 bg-white'
                                                    }`}
                                                >
                                                    {isSelected && <UserCheck size={13} />}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>

                            {/* 2. Project Title, Domain & Academic Context */}
                            <section className="bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 shadow-sm space-y-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-1 h-7 bg-[#121212] rounded-full" />
                                    <div>
                                        <h2 className="text-base font-black text-slate-900 tracking-tight uppercase italic">
                                            Project & Academic Details
                                        </h2>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                            Title, domain, tech stack, college, and target deadline
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-5">
                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="student-project-title"
                                            className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1"
                                        >
                                            Project Title *
                                        </label>
                                        <div className="relative">
                                            <FolderKanban
                                                size={16}
                                                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                                            />
                                            <input
                                                id="student-project-title"
                                                type="text"
                                                required
                                                placeholder="e.g. AI-Powered Smart Traffic Management System"
                                                value={projectTitle}
                                                onChange={(e) => setProjectTitle(e.target.value)}
                                                className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none transition-all placeholder:text-slate-400"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                                                Project Domain
                                            </label>
                                            <select
                                                value={category}
                                                onChange={(e) => setCategory(e.target.value)}
                                                className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none cursor-pointer"
                                            >
                                                {meta.domains.map((domain) => (
                                                    <option key={domain} value={domain}>
                                                        {domain}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                                                Tech Stack (Optional)
                                            </label>
                                            <div className="relative">
                                                <Code2
                                                    size={15}
                                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="e.g. React, Python, MongoDB"
                                                    value={techStack}
                                                    onChange={(e) => setTechStack(e.target.value)}
                                                    className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none placeholder:text-slate-400"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                                                Submission Deadline
                                            </label>
                                            <div className="relative">
                                                <Calendar
                                                    size={15}
                                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                                                />
                                                <input
                                                    type="date"
                                                    value={deadline}
                                                    onChange={(e) => setDeadline(e.target.value)}
                                                    className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                                                College / Institute Name
                                            </label>
                                            <div className="relative">
                                                <GraduationCap
                                                    size={15}
                                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="e.g. WIT Solapur"
                                                    value={collegeName}
                                                    onChange={(e) => setCollegeName(e.target.value)}
                                                    className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none placeholder:text-slate-400"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                                                Branch / Department
                                            </label>
                                            <select
                                                value={branch}
                                                onChange={(e) => setBranch(e.target.value)}
                                                className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none cursor-pointer"
                                            >
                                                {meta.branches.map((b) => (
                                                    <option key={b} value={b}>
                                                        {b}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                                                Academic Year
                                            </label>
                                            <select
                                                value={academicYear}
                                                onChange={(e) => setAcademicYear(e.target.value)}
                                                className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none cursor-pointer"
                                            >
                                                {meta.academicYears.map((yr) => (
                                                    <option key={yr} value={yr}>
                                                        {yr}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* 3. Group Details (Default 1, + Add Another) */}
                            <section className="bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 shadow-sm space-y-5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-1 h-7 bg-[#121212] rounded-full" />
                                        <div>
                                            <h2 className="text-base font-black text-slate-900 tracking-tight uppercase italic">
                                                Group Details *
                                            </h2>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                Student Name, Email & Phone Number (1 required by default)
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleAddMember}
                                        className="px-4 py-2.5 rounded-xl bg-[#121212] text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-all shadow-md"
                                    >
                                        <Plus size={14} />
                                        Add Another Student
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    {groupMembers.map((member, index) => (
                                        <div
                                            key={index}
                                            className="p-4 md:p-5 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-4"
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <Users size={14} className="text-slate-500" />
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">
                                                        Student #{index + 1}
                                                        {index === 0 ? ' (Primary Contact)' : ''}
                                                    </span>
                                                </div>

                                                {groupMembers.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveMember(index)}
                                                        className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-rose-500 hover:text-rose-700 px-2.5 py-1 rounded-lg hover:bg-rose-50 transition-colors"
                                                    >
                                                        <Trash2 size={13} />
                                                        Remove
                                                    </button>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                                                <div className="space-y-1">
                                                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                                        Student Name *
                                                    </label>
                                                    <div className="relative">
                                                        <User
                                                            size={14}
                                                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                                        />
                                                        <input
                                                            type="text"
                                                            required
                                                            placeholder="Full Name"
                                                            value={member.name}
                                                            onChange={(e) =>
                                                                handleMemberChange(index, 'name', e.target.value)
                                                            }
                                                            className="w-full pl-9 pr-3 py-3 rounded-xl bg-white border border-slate-200/80 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-black outline-none"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1">
                                                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                                        Email Address *
                                                    </label>
                                                    <div className="relative">
                                                        <Mail
                                                            size={14}
                                                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                                        />
                                                        <input
                                                            type="email"
                                                            required
                                                            placeholder="student@college.edu"
                                                            value={member.email}
                                                            onChange={(e) =>
                                                                handleMemberChange(index, 'email', e.target.value)
                                                            }
                                                            className="w-full pl-9 pr-3 py-3 rounded-xl bg-white border border-slate-200/80 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-black outline-none"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="space-y-1">
                                                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                                        Phone No *
                                                    </label>
                                                    <div className="relative">
                                                        <Phone
                                                            size={14}
                                                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                                        />
                                                        <input
                                                            type="tel"
                                                            required
                                                            placeholder="+91 98765 43210"
                                                            value={member.phone}
                                                            onChange={(e) =>
                                                                handleMemberChange(index, 'phone', e.target.value)
                                                            }
                                                            className="w-full pl-9 pr-3 py-3 rounded-xl bg-white border border-slate-200/80 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-black outline-none"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* 4. Total Cost, Advance Paid & Auto-Calculated Remaining Amount */}
                            <section className="bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 shadow-sm space-y-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-1 h-7 bg-[#121212] rounded-full" />
                                    <div>
                                        <h2 className="text-base font-black text-slate-900 tracking-tight uppercase italic">
                                            Project Cost & Payment Details *
                                        </h2>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                            Enter agreed cost and advance paid — remaining balance calculates automatically
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="total-cost"
                                            className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1"
                                        >
                                            Total Cost (₹) *
                                        </label>
                                        <div className="relative">
                                            <IndianRupee
                                                size={15}
                                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                            />
                                            <input
                                                id="total-cost"
                                                type="number"
                                                min="0"
                                                step="1"
                                                required
                                                placeholder="e.g. 5000"
                                                value={totalCost}
                                                onChange={(e) => setTotalCost(e.target.value)}
                                                className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-sm font-black text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label
                                            htmlFor="advance-paid"
                                            className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1"
                                        >
                                            Advance Paid (₹) *
                                        </label>
                                        <div className="relative">
                                            <IndianRupee
                                                size={15}
                                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-500"
                                            />
                                            <input
                                                id="advance-paid"
                                                type="number"
                                                min="0"
                                                step="1"
                                                required
                                                placeholder="e.g. 2000"
                                                value={advancePaid}
                                                onChange={(e) => setAdvancePaid(e.target.value)}
                                                className={`w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border text-sm font-black text-slate-900 focus:bg-white outline-none ${
                                                    isOverpaid
                                                        ? 'border-rose-400 focus:ring-2 focus:ring-rose-500'
                                                        : 'border-slate-200/80 focus:ring-2 focus:ring-emerald-500'
                                                }`}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Auto-Calculated Remaining Amount Display */}
                                <div className="p-5 rounded-2xl bg-[#121212] text-white space-y-3">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div>
                                            <p className="text-[9px] font-black uppercase tracking-widest text-white/50">
                                                Auto-Calculated Remaining Amount
                                            </p>
                                            <p className="text-2xl md:text-3xl font-black tracking-tight mt-0.5">
                                                {isOverpaid ? 'Invalid Amount' : formatINR(remainingAmount)}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <span
                                                className={`px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                                    isOverpaid
                                                        ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                                                        : remainingAmount === 0 && numericTotal > 0
                                                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                                                        : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                                                }`}
                                            >
                                                {isOverpaid
                                                    ? 'Advance Exceeds Total'
                                                    : remainingAmount === 0 && numericTotal > 0
                                                    ? 'Fully Settled'
                                                    : `${paidPercentage}% Paid`}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full transition-all duration-500 ${
                                                isOverpaid ? 'bg-rose-500' : 'bg-emerald-400'
                                            }`}
                                            style={{ width: `${paidPercentage}%` }}
                                        />
                                    </div>
                                </div>

                                {/* Payment Mode & Reference ID */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                                            Payment Mode
                                        </label>
                                        <div className="relative">
                                            <CreditCard
                                                size={15}
                                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                                            />
                                            <select
                                                value={paymentMode}
                                                onChange={(e) => setPaymentMode(e.target.value)}
                                                className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none cursor-pointer"
                                            >
                                                {meta.paymentModes.map((mode) => (
                                                    <option key={mode} value={mode}>
                                                        {mode}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">
                                            UPI / Transaction Reference ID
                                        </label>
                                        <input
                                            type="text"
                                            placeholder={
                                                numericAdvance > 0
                                                    ? 'Enter UPI Ref / UTR / Receipt No.'
                                                    : 'Optional if advance is ₹0'
                                            }
                                            value={transactionId}
                                            onChange={(e) => setTransactionId(e.target.value)}
                                            className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none placeholder:text-slate-400"
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* 5. Project Description / Abstract & Expected Outcome */}
                            <section className="bg-white rounded-[2rem] border border-slate-100 p-6 md:p-8 shadow-sm space-y-5">
                                <div className="flex items-center gap-3">
                                    <div className="w-1 h-7 bg-[#121212] rounded-full" />
                                    <div>
                                        <h2 className="text-base font-black text-slate-900 tracking-tight uppercase italic">
                                            Abstract & Expected Outcome *
                                        </h2>
                                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                            Explain your problem statement, features, and expected final deliverables
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="project-abstract"
                                        className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-1.5"
                                    >
                                        <FileText size={12} />
                                        Project Description / Abstract *
                                    </label>
                                    <textarea
                                        id="project-abstract"
                                        required
                                        rows={4}
                                        placeholder="Describe the project concept, core modules, target users, and workflow..."
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none resize-y placeholder:text-slate-400"
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <label
                                        htmlFor="expected-outcome"
                                        className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1 flex items-center gap-1.5"
                                    >
                                        <Target size={12} />
                                        Expected Outcome *
                                    </label>
                                    <textarea
                                        id="expected-outcome"
                                        required
                                        rows={3}
                                        placeholder="What final results, working demo, accuracy, or deliverables do you expect at completion?"
                                        value={expectedOutcome}
                                        onChange={(e) => setExpectedOutcome(e.target.value)}
                                        className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-black outline-none resize-y placeholder:text-slate-400"
                                    />
                                </div>
                            </section>

                            {error && (
                                <div className="flex items-center gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                                    <AlertCircle size={16} className="shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <div className="flex justify-end pb-10">
                                <button
                                    type="submit"
                                    disabled={submitting || isOverpaid}
                                    className="w-full sm:w-auto px-10 py-4 rounded-2xl bg-[#121212] text-white font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-60 disabled:pointer-events-none flex items-center justify-center gap-3"
                                >
                                    {submitting ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                            Submitting Intake...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2 size={16} />
                                            Submit Project Form
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}
            </div>
        </div>
    );
};

export default StudentIntake;
