import React from 'react';
import { Trash2, X, AlertTriangle } from 'lucide-react';

const DeleteProjectModal = ({ project, isDeleting, onCancel, onConfirm }) => {
    if (!project) return null;

    return (
        <div
            className="fixed inset-0 z-[130] flex items-center justify-center p-4"
            onClick={(e) => {
                e.stopPropagation();
                if (!isDeleting) onCancel();
            }}
        >
            <div className="absolute inset-0 bg-black/45 backdrop-blur-sm" />
            <div
                onClick={(e) => e.stopPropagation()}
                className="relative z-10 w-full max-w-md bg-white rounded-[2rem] border border-slate-100 shadow-2xl p-7 space-y-5 animate-in fade-in zoom-in-95 duration-200"
            >
                <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                            <AlertTriangle size={20} />
                        </div>
                        <div>
                            <h3 className="text-base font-black text-slate-900 tracking-tight uppercase italic">
                                Delete Project?
                            </h3>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                This removes it from your active dashboard
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        disabled={isDeleting}
                        onClick={onCancel}
                        className="w-8 h-8 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-900 transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        Project
                    </p>
                    <p className="text-sm font-black text-slate-900 mt-0.5 truncate">
                        {project.name}
                    </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-1">
                    <button
                        type="button"
                        disabled={isDeleting}
                        onClick={onCancel}
                        className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={isDeleting}
                        onClick={onConfirm}
                        className="px-6 py-2.5 rounded-xl bg-rose-600 text-white text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-rose-700 active:scale-95 transition-all disabled:opacity-60 flex items-center gap-2"
                    >
                        {isDeleting ? (
                            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <Trash2 size={14} />
                        )}
                        {isDeleting ? 'Deleting...' : 'Delete Project'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DeleteProjectModal;
