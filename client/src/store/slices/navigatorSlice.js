// client/src/store/slices/navigatorSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    rooms: [],
    loading: false,
    error: null
};

const navigatorSlice = createSlice({
    name: 'navigator',
    initialState,
    reducers: {
        setRoomList: (state, action) => {
            state.rooms = action.payload;
            state.loading = false;
        },
        addRoom: (state, action) => {
            state.rooms.push(action.payload);
        },
        removeRoom: (state, action) => {
            state.rooms = state.rooms.filter(room => room.id !== action.payload);
        },
        clearRooms: (state) => {
            state.rooms = [];
        },
        setLoading: (state, action) => {
            state.loading = action.payload;
        },
        setError: (state, action) => {
            state.error = action.payload;
            state.loading = false;
        }
    }
});

export const {
    setRoomList,
    addRoom,
    removeRoom,
    clearRooms,
    setLoading,
    setError
} = navigatorSlice.actions;

export default navigatorSlice.reducer;