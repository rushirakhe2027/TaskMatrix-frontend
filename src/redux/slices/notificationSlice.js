import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import API from '../../api/axios';

export const fetchNotifications = createAsyncThunk(
    'notifications/fetchAll',
    async (_, { rejectWithValue }) => {
        try {
            const response = await API.get('/notifications');
            return response.data;
        } catch (err) {
            return rejectWithValue(err.response?.data || { message: 'Failed to load notifications' });
        }
    }
);

export const markNotificationRead = createAsyncThunk(
    'notifications/markRead',
    async (notificationId, { rejectWithValue }) => {
        try {
            const response = await API.patch(`/notifications/${notificationId}/read`);
            return response.data;
        } catch (err) {
            return rejectWithValue(err.response?.data || { message: 'Failed to update notification' });
        }
    }
);

export const markAllNotificationsRead = createAsyncThunk(
    'notifications/markAllRead',
    async (_, { rejectWithValue }) => {
        try {
            await API.patch('/notifications/read-all');
            return true;
        } catch (err) {
            return rejectWithValue(err.response?.data || { message: 'Failed to clear notifications' });
        }
    }
);

const notificationSlice = createSlice({
    name: 'notifications',
    initialState: {
        notifications: [],
        loading: false,
    },
    reducers: {
        markAsRead: (state, action) => {
            const index = state.notifications.findIndex((n) => n._id === action.payload);
            if (index !== -1) {
                state.notifications[index].isRead = true;
            }
        },
        markAllAsRead: (state) => {
            state.notifications.forEach((n) => {
                n.isRead = true;
            });
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchNotifications.pending, (state) => {
                state.loading = true;
            })
            .addCase(fetchNotifications.fulfilled, (state, action) => {
                state.loading = false;
                state.notifications = action.payload?.data?.notifications || [];
            })
            .addCase(fetchNotifications.rejected, (state) => {
                state.loading = false;
            })
            .addCase(markNotificationRead.fulfilled, (state, action) => {
                const updated = action.payload?.data?.notification;
                if (!updated) return;
                const index = state.notifications.findIndex((n) => n._id === updated._id);
                if (index !== -1) {
                    state.notifications[index] = updated;
                }
            })
            .addCase(markAllNotificationsRead.fulfilled, (state) => {
                state.notifications.forEach((n) => {
                    n.isRead = true;
                });
            });
    },
});

export const { markAsRead, markAllAsRead } = notificationSlice.actions;
export default notificationSlice.reducer;
