import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
    Search,
    Bell,
    BellRing,
    Volume2,
    VolumeX,
    Settings,
    ChevronDown,
    X,
    Clock,
    CheckCircle2,
    MessageSquare,
    TrendingUp
} from 'lucide-react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import {
    fetchNotifications,
    markNotificationRead,
    markAllNotificationsRead
} from '../../redux/slices/notificationSlice';
import { fetchProjects } from '../../redux/slices/projectSlice';
import {
    getNotificationPermission,
    requestNotificationPermission,
    playNotificationChime,
    showNativeNotification,
    isSoundEnabled,
    setSoundEnabled,
    setTabBadge,
    unlockNotificationAudio
} from '../../utils/browserNotifications';

const Navbar = () => {
    const { user } = useSelector((state) => state.auth);
    const { projects } = useSelector((state) => state.projects);
    const { notifications } = useSelector((state) => state.notifications);
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const dropdownRef = useRef(null);

    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [notifPermission, setNotifPermission] = useState(() => getNotificationPermission());
    const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
    const [toastAlert, setToastAlert] = useState(null);

    const seenIdsRef = useRef(new Set());
    const initializedRef = useRef(false);
    const toastTimerRef = useRef(null);

    const unseenCount = notifications.filter(n => !n.isRead).length;

    // Show unread count right in the browser tab title like WhatsApp Web
    useEffect(() => {
        setTabBadge(unseenCount, 'TaskMatrix');
        return () => setTabBadge(0, 'TaskMatrix');
    }, [unseenCount]);

    const toggleSound = () => {
        unlockNotificationAudio();
        const next = !soundOn;
        setSoundOn(next);
        setSoundEnabled(next);
        if (next) playNotificationChime(true);
    };

    const handleTestNotification = async () => {
        unlockNotificationAudio();
        playNotificationChime(true);

        let perm = notifPermission;
        if (perm === 'default') {
            perm = await requestNotificationPermission();
            setNotifPermission(perm);
        }

        const nativeRes = await showNativeNotification({
            title: 'TaskMatrix Test Notification',
            body: 'Chrome notifications & sound are working!',
            tag: `tm-test-${Date.now()}`,
            url: '/',
        });

        const msg =
            perm === 'denied'
                ? 'In-app sound works, but Chrome notifications are BLOCKED. Click the lock/tune icon next to the URL bar and allow Notifications.'
                : perm === 'unsupported'
                  ? 'In-app sound works. This browser does not support native notifications (try Chrome Desktop or add to Home Screen).'
                  : nativeRes?.shown
                    ? 'In-app alert, sound, and Chrome notification all fired!'
                    : 'In-app sound alert fired. Allow Chrome Notifications if you do not see the OS banner.';

        const fakeAlert = {
            _id: `test-${Date.now()}`,
            title: perm === 'denied' ? 'Chrome Alerts Blocked' : 'Alert Test',
            message: msg,
        };
        setToastAlert(fakeAlert);
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setToastAlert(null), 7000);
    };

    const handleNotificationClick = useCallback((n) => {
        if (!n.isRead) {
            dispatch(markNotificationRead(n._id));
        }
        setIsNotificationsOpen(false);
        setToastAlert(null);
        if (n.relatedResource?.resourceType === 'Project' && n.relatedResource?.resourceId) {
            dispatch(fetchProjects());
            navigate(`/projects/${n.relatedResource.resourceId}`);
        }
    }, [dispatch, navigate]);

    const handleEnableBrowserAlerts = async () => {
        const result = await requestNotificationPermission();
        setNotifPermission(result);
        if (result === 'granted') {
            playNotificationChime();
            showNativeNotification({
                title: 'TaskMatrix Live Alerts Enabled',
                body: 'You will now receive instant notifications for new student instructions & project updates.',
                tag: 'tm-alerts-enabled',
            });
        }
    };

    // Poll every 10s (and immediately when tab regains focus)
    useEffect(() => {
        dispatch(fetchNotifications());
        const interval = setInterval(() => {
            dispatch(fetchNotifications());
        }, 10000);
        const onVisible = () => {
            if (document.visibilityState === 'visible') {
                dispatch(fetchNotifications());
            }
        };
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [dispatch]);

    // Detect brand-new unread notifications and fire WhatsApp-style toast + chime + Chrome notification
    useEffect(() => {
        if (!notifications || notifications.length === 0) return;

        if (!initializedRef.current) {
            notifications.forEach((n) => seenIdsRef.current.add(n._id));
            initializedRef.current = true;
            return;
        }

        const freshUnread = notifications.filter(
            (n) => !n.isRead && !seenIdsRef.current.has(n._id)
        );
        notifications.forEach((n) => seenIdsRef.current.add(n._id));

        if (freshUnread.length === 0) return;
        const latest = freshUnread[0];

        playNotificationChime();
        setToastAlert(latest);
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => {
            setToastAlert(null);
        }, 7000);

        showNativeNotification({
            title: latest.title || 'TaskMatrix Project Update',
            body: latest.message || 'You have a new notification in TaskMatrix.',
            tag: `tm-${latest._id}`,
            onClick: () => handleNotificationClick(latest),
        });
    }, [notifications, handleNotificationClick]);

    useEffect(() => {
        return () => {
            if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        };
    }, []);

    const getPageTitle = () => {
        const path = location.pathname;
        if (path === '/') return 'Work Dashboard';
        if (path === '/inbox') return 'Message Hub';
        if (path.startsWith('/projects')) return 'Project Center';
        if (path === '/tasks') return 'My Work Tasks';
        if (path === '/team') return 'Team Hub';
        if (path === '/settings') return 'Account Settings';
        return 'TaskMatrix';
    };

    // Close dropdowns on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsSearchOpen(false);
                setIsNotificationsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredSearch = projects.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase())
    ).slice(0, 5);

    return (
        <header className="flex items-center justify-between w-full shrink-0 mb-4 animate-in fade-in slide-in-from-top-4 duration-1000 relative">

            {/* Left side Buttons */}
            <div className="flex items-center gap-4">
                <div className="flex flex-col">
                    <h1 className="text-xl font-black text-slate-900 tracking-tight leading-none uppercase italic">{getPageTitle()}</h1>
                    <p className="text-[8px] font-black text-slate-400 tracking-[0.2em] uppercase mt-1.5 opacity-60">Management & Control</p>
                </div>
            </div>

            {/* CENTER: TaskMatrix Title */}
            <div className="hidden lg:flex items-center gap-3 bg-white px-6 py-2 rounded-2xl border border-slate-100 shadow-sm shadow-slate-200/50">
                <div className="w-8 h-8 bg-[#121212] rounded-lg flex items-center justify-center shadow-lg rotate-3 group-hover:rotate-0 transition-transform">
                    <span className="text-white font-black text-sm">T</span>
                </div>
                <span className="text-lg font-black text-slate-900 tracking-tighter uppercase italic tracking-widest">TaskMatrix</span>
            </div>

            {/* Right side Profile & Icons */}
            <div className="flex items-center gap-3" ref={dropdownRef}>
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-100 shadow-sm relative">

                    {/* Search Trigger */}
                    <button
                        onClick={() => { setIsSearchOpen(!isSearchOpen); setIsNotificationsOpen(false); }}
                        className={`w-9 h-9 rounded-lg hover:bg-slate-50 transition-all flex items-center justify-center ${isSearchOpen ? 'text-black bg-slate-50' : 'text-slate-300'}`}
                    >
                        <Search size={16} />
                    </button>

                    {/* Notifications Trigger */}
                    <button
                        onClick={() => {
                            const nextOpen = !isNotificationsOpen;
                            setIsNotificationsOpen(nextOpen);
                            setIsSearchOpen(false);
                            if (nextOpen) {
                                dispatch(fetchNotifications());
                            }
                        }}
                        className={`w-9 h-9 rounded-lg hover:bg-slate-50 transition-all flex items-center justify-center relative ${isNotificationsOpen ? 'text-black bg-slate-50' : 'text-slate-300'}`}
                    >
                        <Bell size={16} />
                        {unseenCount > 0 && (
                            <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 ring-2 ring-white rounded-full"></span>
                        )}
                    </button>

                    {/* Search Panel */}
                    <AnimatePresence>
                        {isSearchOpen && (
                            <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className="absolute top-12 right-0 w-72 bg-white rounded-2xl shadow-2xl border border-slate-100 p-3 z-[100]"
                            >
                                <div className="relative mb-3">
                                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        autoFocus
                                        type="text"
                                        placeholder="Quick search projects..."
                                        className="w-full bg-slate-50 border-none rounded-xl py-2 pl-9 pr-3 text-[10px] font-bold focus:ring-1 focus:ring-black outline-none"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-1">
                                    {searchQuery && filteredSearch.map(p => (
                                        <Link
                                            key={p._id}
                                            to={`/projects/${p._id}`}
                                            onClick={() => setIsSearchOpen(false)}
                                            className="block p-2 rounded-lg hover:bg-slate-50 transition-colors"
                                        >
                                            <p className="text-[10px] font-black text-slate-900 uppercase tracking-tight">{p.name}</p>
                                            <p className="text-[8px] font-bold text-slate-400 uppercase">{p.category}</p>
                                        </Link>
                                    ))}
                                    {searchQuery && filteredSearch.length === 0 && (
                                        <p className="text-[9px] text-slate-400 p-2 font-bold italic">No matching projects found.</p>
                                    )}
                                    {!searchQuery && (
                                        <p className="text-[9px] text-slate-300 p-2 font-bold uppercase tracking-widest text-center">Start typing to search...</p>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Notifications Panel */}
                    <AnimatePresence>
                        {isNotificationsOpen && (
                            <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className="absolute top-12 right-0 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-[100]"
                            >
                                <div className="p-4 border-b border-slate-50 flex justify-between items-center bg-slate-50/50 gap-2">
                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-900 italic">Updates Center</h4>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={toggleSound}
                                            title={soundOn ? 'Mute alert sound' : 'Unmute alert sound'}
                                            className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                                                soundOn
                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                                    : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'
                                            }`}
                                        >
                                            {soundOn ? <Volume2 size={11} /> : <VolumeX size={11} />}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleTestNotification}
                                            className="px-2 py-0.5 rounded-full bg-slate-900 hover:bg-slate-700 text-white text-[8px] font-black uppercase tracking-wider transition-colors"
                                        >
                                            Test
                                        </button>
                                        {notifPermission === 'default' && (
                                            <button
                                                type="button"
                                                onClick={handleEnableBrowserAlerts}
                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[8px] font-black uppercase tracking-wider transition-colors"
                                            >
                                                <BellRing size={9} />
                                                Enable
                                            </button>
                                        )}
                                        {notifPermission === 'granted' && (
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[8px] font-black uppercase tracking-wider">
                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                Live
                                            </span>
                                        )}
                                        {unseenCount > 0 && (
                                            <span className="bg-rose-500 text-white text-[8px] font-black px-2 py-0.5 rounded-full">{unseenCount}</span>
                                        )}
                                    </div>
                                </div>
                                <div className="max-h-80 overflow-y-auto custom-scrollbar divide-y divide-slate-50">
                                    {notifications.length === 0 ? (
                                        <div className="p-10 text-center">
                                            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 opacity-50">
                                                <Bell size={20} className="text-slate-300" />
                                            </div>
                                            <p className="text-[10px] font-black text-slate-900 uppercase tracking-tight italic">System Clean</p>
                                            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">No active alerts detected</p>
                                        </div>
                                    ) : (
                                        notifications.map((n) => (
                                            <button
                                                key={n._id}
                                                type="button"
                                                onClick={() => handleNotificationClick(n)}
                                                className={`w-full text-left p-3.5 hover:bg-slate-50 transition-colors flex items-start gap-3 ${!n.isRead ? 'bg-slate-50/70' : 'bg-white'}`}
                                            >
                                                <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!n.isRead ? 'bg-rose-500' : 'bg-slate-200'}`} />
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-[10px] font-black text-slate-900 uppercase tracking-tight truncate">
                                                        {n.title || 'Project Update'}
                                                    </p>
                                                    <p className="text-[10px] font-semibold text-slate-500 leading-snug mt-0.5 line-clamp-2">
                                                        {n.message}
                                                    </p>
                                                    {n.createdAt && (
                                                        <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider mt-1">
                                                            {new Date(n.createdAt).toLocaleString('en-IN', {
                                                                day: 'numeric',
                                                                month: 'short',
                                                                hour: '2-digit',
                                                                minute: '2-digit'
                                                            })}
                                                        </p>
                                                    )}
                                                </div>
                                            </button>
                                        ))
                                    )}
                                </div>
                                <button
                                    onClick={() => dispatch(markAllNotificationsRead())}
                                    className="w-full py-3 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] hover:bg-slate-50 hover:text-black transition-all border-t border-slate-50"
                                >
                                    Mark All as Read
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="h-8 w-px bg-slate-100 mx-1 hidden md:block" />

                {/* Profile Section */}
                <div
                    onClick={() => navigate('/settings')}
                    className="flex items-center gap-3 group cursor-pointer"
                >
                    <div className="flex flex-col items-end hidden sm:flex">
                        <span className="text-[11px] font-black text-slate-900 tracking-tight uppercase italic">{user?.name}</span>
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest opacity-60">{user?.designation || 'Product Manager'}</span>
                    </div>
                    <div className="w-9 h-9 rounded-xl overflow-hidden border border-slate-200 shadow-md group-hover:scale-110 transition-all duration-500">
                        <img
                            src={user?.photo || user?.avatar ? (user?.photo?.startsWith('data:') || user?.photo?.startsWith('http') ? user.photo : (user?.avatar?.startsWith('data:') || user?.avatar?.startsWith('http') ? user.avatar : `https://task-matrix-backend.vercel.app/img/users/${user?.photo || user?.avatar}`)) : `https://ui-avatars.com/api/?name=${user?.name || 'User'}&background=121212&color=fff`}
                            alt="Profile"
                            className="w-full h-full object-cover"
                            loading="lazy"
                        />
                    </div>
                </div>
            </div>

            {/* WhatsApp-style In-App Floating Notification Banner (Top-Right, above mobile & desktop nav) */}
            <AnimatePresence>
                {toastAlert && (
                    <motion.div
                        initial={{ opacity: 0, y: -24, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.95 }}
                        transition={{ duration: 0.22 }}
                        className="fixed top-4 right-4 z-[240] w-[calc(100vw-2rem)] max-w-sm bg-[#111b21] text-white border border-emerald-500/35 shadow-2xl rounded-2xl overflow-hidden"
                    >
                        <div className="h-1 bg-gradient-to-r from-[#25D366] via-[#128C7E] to-[#0f766e]" />
                        <div className="p-4 flex items-start gap-3">
                            <div className="w-10 h-10 rounded-full bg-[#25D366]/20 border border-[#25D366]/40 text-[#25D366] flex items-center justify-center shrink-0">
                                <BellRing size={18} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[9px] font-black uppercase tracking-widest text-[#25D366]">
                                        TaskMatrix &bull; Just now
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setToastAlert(null)}
                                        className="text-slate-400 hover:text-white"
                                        aria-label="Dismiss notification"
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                                <p className="text-xs font-black text-white mt-0.5 truncate">
                                    {toastAlert.title || 'Project Update'}
                                </p>
                                <p className="text-[11px] font-medium text-slate-300 mt-0.5 line-clamp-2 leading-snug">
                                    {toastAlert.message}
                                </p>
                                {toastAlert.relatedResource?.resourceId && (
                                    <button
                                        type="button"
                                        onClick={() => handleNotificationClick(toastAlert)}
                                        className="mt-2.5 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#25D366] hover:bg-[#1fb958] text-[#0b141a] text-[10px] font-black transition-colors"
                                    >
                                        Open Project &rarr;
                                    </button>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    );
};

export default Navbar;
