import React, { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import {
    GraduationCap,
    Send,
    Link2,
    Lock,
    CheckCircle2,
    MessageSquarePlus,
    Inbox,
    Mail,
    Paperclip,
    CalendarClock,
    IndianRupee,
    ExternalLink,
    Save,
} from 'lucide-react';
import API from '../../api/axios';
import { fetchProjectById, setCurrentProject } from '../../redux/slices/projectSlice';

const STAGE_OPTIONS = [
    { id: 'registered', label: 'Registered' },
    { id: 'abstract_review', label: 'Abstract & Setup' },
    { id: 'phase_1_demo', label: 'Phase 1 Demo' },
    { id: 'final_build', label: 'Final Build' },
    { id: 'docs_viva', label: 'Docs & Viva Prep' },
    { id: 'completed', label: 'Handover Complete' },
];

const REQUEST_CATEGORY_META = {
    instruction: { label: 'Instruction', badgeClass: 'bg-slate-100 text-slate-700' },
    revision: { label: 'Revision', badgeClass: 'bg-amber-50 text-amber-700 border border-amber-200' },
    review_slot: { label: 'Review Slot', badgeClass: 'bg-cyan-50 text-cyan-700 border border-cyan-200' },
    payment_update: { label: 'Payment Proof', badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
};

const REQUEST_STATUS_OPTIONS = [
    { value: 'pending', label: 'Pending Review' },
    { value: 'reviewed', label: 'Reviewed' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'extra_scope', label: 'Extra Scope' },
];

const StudentPortalSyncCard = ({ project }) => {
    const dispatch = useDispatch();

    const [academicStage, setAcademicStage] = useState(project?.academicStage || 'registered');
    const [liveDemoUrl, setLiveDemoUrl] = useState(project?.deliverables?.liveDemoUrl || '');
    const [githubUrl, setGithubUrl] = useState(project?.deliverables?.githubUrl || '');
    const [docsUrl, setDocsUrl] = useState(project?.deliverables?.docsUrl || '');
    const [videoUrl, setVideoUrl] = useState(project?.deliverables?.videoUrl || '');
    const [unlockCodeAfterFullPayment, setUnlockCodeAfterFullPayment] = useState(
        project?.deliverables?.unlockCodeAfterFullPayment !== false
    );
    const [savingDeliverables, setSavingDeliverables] = useState(false);

    const [updateTitle, setUpdateTitle] = useState('');
    const [updateMessage, setUpdateMessage] = useState('');
    const [notifyUpdateEmail, setNotifyUpdateEmail] = useState(true);
    const [postingUpdate, setPostingUpdate] = useState(false);

    const [requestDrafts, setRequestDrafts] = useState({});
    const [requestFeedback, setRequestFeedback] = useState({});
    const [savingRequestId, setSavingRequestId] = useState('');
    const [feedbackBanner, setFeedbackBanner] = useState({ type: '', text: '' });

    useEffect(() => {
        setAcademicStage(project?.academicStage || 'registered');
        setLiveDemoUrl(project?.deliverables?.liveDemoUrl || '');
        setGithubUrl(project?.deliverables?.githubUrl || '');
        setDocsUrl(project?.deliverables?.docsUrl || '');
        setVideoUrl(project?.deliverables?.videoUrl || '');
        setUnlockCodeAfterFullPayment(
            project?.deliverables?.unlockCodeAfterFullPayment !== false
        );
    }, [project]);

    const showFeedback = (type, text) => {
        setFeedbackBanner({ type, text });
        setTimeout(() => setFeedbackBanner({ type: '', text: '' }), 4000);
    };

    const handleSaveDeliverables = async (e) => {
        e.preventDefault();
        setSavingDeliverables(true);
        try {
            await API.patch(`/projects/${project._id}/deliverables`, {
                academicStage,
                liveDemoUrl,
                githubUrl,
                docsUrl,
                videoUrl,
                unlockCodeAfterFullPayment,
            });
            await dispatch(fetchProjectById(project._id));
            showFeedback('success', 'Stage & deliverables synced to Student Portal.');
        } catch (err) {
            showFeedback('error', err.response?.data?.message || 'Failed to save deliverables.');
        } finally {
            setSavingDeliverables(false);
        }
    };

    const handlePublishUpdate = async (e) => {
        e.preventDefault();
        if (!updateTitle.trim() || !updateMessage.trim()) return;
        setPostingUpdate(true);
        try {
            await API.post(`/projects/${project._id}/student-updates`, {
                title: updateTitle.trim(),
                message: updateMessage.trim(),
                stage: academicStage,
                notifyByEmail: notifyUpdateEmail,
            });
            setUpdateTitle('');
            setUpdateMessage('');
            await dispatch(fetchProjectById(project._id));
            showFeedback('success', 'Progress update published to Student Portal.');
        } catch (err) {
            showFeedback('error', err.response?.data?.message || 'Could not publish student update.');
        } finally {
            setPostingUpdate(false);
        }
    };

    const getDraft = (reqItem) =>
        requestDrafts[reqItem._id] || {
            status: reqItem.status || 'pending',
            developerReply: reqItem.developerReply || '',
            notifyByEmail: true,
        };

    const setDraftField = (reqItem, field, value) => {
        const current = getDraft(reqItem);
        setRequestDrafts((prev) => ({
            ...prev,
            [reqItem._id]: { ...current, [field]: value },
        }));
    };

    const handleSaveRequestReply = async (reqItem) => {
        const draft = getDraft(reqItem);
        const reqId = reqItem._id || reqItem.id;
        setSavingRequestId(reqId);
        setRequestFeedback((prev) => ({ ...prev, [reqId]: null }));
        try {
            const res = await API.patch(`/projects/${project._id}/student-requests/${reqId}`, {
                status: draft.status,
                developerReply: draft.developerReply,
                notifyByEmail: draft.notifyByEmail,
            });
            const updatedProject = res.data?.data?.project;
            if (updatedProject) {
                dispatch(setCurrentProject(updatedProject));
            } else {
                await dispatch(fetchProjectById(project._id));
            }
            setRequestDrafts((prev) => {
                const next = { ...prev };
                delete next[reqId];
                return next;
            });
            const emailSent = res.data?.data?.emailNotification?.sentTo?.length > 0;
            const successMsg = emailSent
                ? `Reply saved & emailed to student (${reqItem.subject}).`
                : `Reply saved to Student Portal (${reqItem.subject}).`;
            setRequestFeedback((prev) => ({
                ...prev,
                [reqId]: { type: 'success', text: successMsg },
            }));
            showFeedback('success', successMsg);
        } catch (err) {
            const errMsg =
                err.response?.data?.message ||
                err.message ||
                'Failed to save reply. Please try again.';
            setRequestFeedback((prev) => ({
                ...prev,
                [reqId]: { type: 'error', text: errMsg },
            }));
            showFeedback('error', errMsg);
        } finally {
            setSavingRequestId('');
        }
    };

    const studentUpdates = [...(project?.studentUpdates || [])].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    const studentRequests = [...(project?.studentRequests || [])].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    return (
        <div className="bg-white rounded-[2.5rem] p-6 md:p-8 shadow-sm border border-slate-100 space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 tracking-tight">
                        <GraduationCap size={20} className="text-slate-500" />
                        R Tech Student Portal Sync
                    </h3>
                    <p className="text-xs font-semibold text-slate-400 mt-0.5">
                        Publish student-visible progress updates, manage deliverables, and respond to portal instructions
                    </p>
                </div>
                {project?.referenceCode && (
                    <span className="px-3 py-1 rounded-xl bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest">
                        Ref: {project.referenceCode}
                    </span>
                )}
            </div>

            {feedbackBanner.text && (
                <div
                    className={`px-4 py-3 rounded-2xl text-xs font-bold border ${
                        feedbackBanner.type === 'error'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                >
                    {feedbackBanner.text}
                </div>
            )}

            {/* 1. Stage & Deliverables Vault */}
            <form
                onSubmit={handleSaveDeliverables}
                className="p-6 rounded-3xl bg-slate-50/80 border border-slate-100 space-y-5"
            >
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                        <Link2 size={14} />
                        Academic Stage &amp; Deliverables Vault
                    </h4>
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={unlockCodeAfterFullPayment}
                            onChange={(e) => setUnlockCodeAfterFullPayment(e.target.checked)}
                            className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                        />
                        <Lock size={12} className="text-slate-500" />
                        Lock GitHub Repo until full payment
                    </label>
                </div>

                <div className="space-y-2">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        Current Student-Visible Stage
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                        {STAGE_OPTIONS.map((stage) => {
                            const active = academicStage === stage.id;
                            return (
                                <button
                                    key={stage.id}
                                    type="button"
                                    onClick={() => setAcademicStage(stage.id)}
                                    className={`px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all ${
                                        active
                                            ? 'bg-[#121212] text-white border-[#121212] shadow-sm'
                                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    {stage.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                            Live Demo URL
                        </label>
                        <input
                            type="url"
                            placeholder="https://your-demo.vercel.app"
                            value={liveDemoUrl}
                            onChange={(e) => setLiveDemoUrl(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:border-slate-900 outline-none"
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                            GitHub Repository URL
                        </label>
                        <input
                            type="url"
                            placeholder="https://github.com/..."
                            value={githubUrl}
                            onChange={(e) => setGithubUrl(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:border-slate-900 outline-none"
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                            Documentation / Synopsis / PPT URL
                        </label>
                        <input
                            type="url"
                            placeholder="https://drive.google.com/..."
                            value={docsUrl}
                            onChange={(e) => setDocsUrl(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:border-slate-900 outline-none"
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider">
                            Demo / Walkthrough Video URL
                        </label>
                        <input
                            type="url"
                            placeholder="https://youtu.be/..."
                            value={videoUrl}
                            onChange={(e) => setVideoUrl(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:border-slate-900 outline-none"
                        />
                    </div>
                </div>

                <div className="flex justify-end">
                    <button
                        type="submit"
                        disabled={savingDeliverables}
                        className="px-5 py-2.5 rounded-xl bg-[#121212] text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:opacity-90 disabled:opacity-60"
                    >
                        <Save size={14} />
                        {savingDeliverables ? 'Saving...' : 'Save Stage & Links'}
                    </button>
                </div>
            </form>

            {/* 2. Post Progress Update to Students */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <form
                    onSubmit={handlePublishUpdate}
                    className="p-6 rounded-3xl bg-slate-50/80 border border-slate-100 space-y-4"
                >
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                        <MessageSquarePlus size={14} />
                        Post Update to Student Feed
                    </h4>
                    <input
                        type="text"
                        required
                        placeholder="e.g. Phase 1 Backend & Auth Ready for Demo"
                        value={updateTitle}
                        onChange={(e) => setUpdateTitle(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:border-slate-900 outline-none"
                    />
                    <textarea
                        rows={3}
                        required
                        placeholder="Share clear student-facing progress notes..."
                        value={updateMessage}
                        onChange={(e) => setUpdateMessage(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:border-slate-900 outline-none resize-none"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={notifyUpdateEmail}
                                onChange={(e) => setNotifyUpdateEmail(e.target.checked)}
                                className="rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                            />
                            <Mail size={12} />
                            Also email student group
                        </label>
                        <button
                            type="submit"
                            disabled={postingUpdate}
                            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2 disabled:opacity-60"
                        >
                            <Send size={13} />
                            {postingUpdate ? 'Publishing...' : 'Publish Update'}
                        </button>
                    </div>
                </form>

                {/* Published Updates History */}
                <div className="p-6 rounded-3xl bg-slate-50/80 border border-slate-100 space-y-3">
                    <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                            <CheckCircle2 size={14} className="text-emerald-600" />
                            Published Student Updates ({studentUpdates.length})
                        </h4>
                    </div>
                    <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                        {studentUpdates.length === 0 ? (
                            <p className="text-xs text-slate-400 italic py-6 text-center">
                                No student updates published yet.
                            </p>
                        ) : (
                            studentUpdates.map((upd) => (
                                <div
                                    key={upd._id}
                                    className="p-3.5 rounded-2xl bg-white border border-slate-100 space-y-1"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs font-black text-slate-900">{upd.title}</p>
                                        <span className="text-[10px] font-bold text-slate-400">
                                            {new Date(upd.createdAt).toLocaleDateString('en-IN', {
                                                day: 'numeric',
                                                month: 'short',
                                            })}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-600 font-medium leading-relaxed">
                                        {upd.message}
                                    </p>
                                    <p className="text-[10px] font-bold text-slate-400">
                                        By {upd.authorName || 'R Tech Team'}
                                    </p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* 3. Incoming Student Instructions & Requests */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                        <Inbox size={15} className="text-slate-500" />
                        Student Portal Instructions &amp; Requests ({studentRequests.length})
                    </h4>
                </div>

                {studentRequests.length === 0 ? (
                    <div className="p-8 rounded-3xl border-2 border-dashed border-slate-100 text-center text-xs font-semibold text-slate-400">
                        No instructions submitted by students from the R Tech Portal yet.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {studentRequests.map((reqItem) => {
                            const meta =
                                REQUEST_CATEGORY_META[reqItem.category] ||
                                REQUEST_CATEGORY_META.instruction;
                            const draft = getDraft(reqItem);

                            return (
                                <div
                                    key={reqItem._id}
                                    className="p-5 rounded-3xl border border-slate-200/80 bg-slate-50/40 space-y-3"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span
                                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${meta.badgeClass}`}
                                                >
                                                    {meta.label}
                                                </span>
                                                <span className="text-[11px] font-bold text-slate-400">
                                                    {reqItem.submittedByName} ({reqItem.submittedByEmail}) &bull;{' '}
                                                    {new Date(reqItem.createdAt).toLocaleString('en-IN', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </span>
                                            </div>
                                            <h5 className="text-sm font-black text-slate-900">
                                                {reqItem.subject}
                                            </h5>
                                        </div>

                                        <select
                                            value={draft.status}
                                            onChange={(e) =>
                                                setDraftField(reqItem, 'status', e.target.value)
                                            }
                                            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 outline-none"
                                        >
                                            {REQUEST_STATUS_OPTIONS.map((opt) => (
                                                <option key={opt.value} value={opt.value}>
                                                    {opt.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <p className="text-xs font-medium text-slate-700 leading-relaxed whitespace-pre-line bg-white p-3.5 rounded-2xl border border-slate-100">
                                        {reqItem.message}
                                    </p>

                                    <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                                        {reqItem.attachmentNames?.length > 0 && (
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                <Paperclip size={12} />
                                                Emailed Files: {reqItem.attachmentNames.join(', ')}
                                            </span>
                                        )}
                                        {reqItem.preferredSlot && (
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-cyan-50 text-cyan-700 border border-cyan-200">
                                                <CalendarClock size={12} />
                                                Slot: {reqItem.preferredSlot}
                                            </span>
                                        )}
                                        {(reqItem.transactionRef || reqItem.paidAmountClaimed > 0) && (
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
                                                <IndianRupee size={12} />
                                                Claimed ₹{reqItem.paidAmountClaimed || 0}
                                                {reqItem.transactionRef ? ` • Ref: ${reqItem.transactionRef}` : ''}
                                            </span>
                                        )}
                                        {reqItem.driveLink && (
                                            <a
                                                href={reqItem.driveLink}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
                                            >
                                                <ExternalLink size={12} />
                                                External Link
                                            </a>
                                        )}
                                    </div>

                                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                                        <input
                                            type="text"
                                            placeholder="Reply to student (visible in Student Portal)..."
                                            value={draft.developerReply}
                                            onChange={(e) =>
                                                setDraftField(reqItem, 'developerReply', e.target.value)
                                            }
                                            className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:border-slate-900 outline-none"
                                        />
                                        <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 px-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={draft.notifyByEmail}
                                                onChange={(e) =>
                                                    setDraftField(
                                                        reqItem,
                                                        'notifyByEmail',
                                                        e.target.checked
                                                    )
                                                }
                                                className="rounded border-slate-300 text-slate-900"
                                            />
                                            Email reply
                                        </label>
                                        <button
                                            type="button"
                                            disabled={savingRequestId === (reqItem._id || reqItem.id)}
                                            onClick={() => handleSaveRequestReply(reqItem)}
                                            className="px-4 py-2 rounded-xl bg-[#121212] text-white text-[10px] font-black uppercase tracking-widest hover:opacity-90 disabled:opacity-60"
                                        >
                                            {savingRequestId === (reqItem._id || reqItem.id) ? 'Saving...' : 'Save Reply'}
                                        </button>
                                    </div>
                                    {requestFeedback[reqItem._id || reqItem.id]?.text && (
                                        <div
                                            className={`px-3.5 py-2 rounded-xl text-[11px] font-bold border ${
                                                requestFeedback[reqItem._id || reqItem.id]?.type === 'error'
                                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            }`}
                                        >
                                            {requestFeedback[reqItem._id || reqItem.id]?.text}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default StudentPortalSyncCard;
