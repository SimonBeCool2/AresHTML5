// client/src/store/slices/gameSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    connected: false,
    user: null,
    credits: 0,
    duckets: 0,
    diamonds: 0,
    hcDays: 0,
    loading: false,
    error: null
};

const gameSlice = createSlice({
    name: 'game',
    initialState,
    reducers: {
        setConnected: (state, action) => {
            state.connected = action.payload;
        },
        setUser: (state, action) => {
            state.user = action.payload;
        },
        setCredits: (state, action) => {
            state.credits = action.payload;
        },
        setDuckets: (state, action) => {
            state.duckets = action.payload;
        },
        setDiamonds: (state, action) => {
            state.diamonds = action.payload;
        },
        setHCDays: (state, action) => {
            state.hcDays = action.payload;
        },
        setLoading: (state, action) => {
            state.loading = action.payload;
        },
        setError: (state, action) => {
            state.error = action.payload;
        }
    }
});

export const { 
    setConnected, 
    setUser, 
    setCredits, 
    setDuckets, 
    setDiamonds, 
    setHCDays, 
    setLoading, 
    setError 
} = gameSlice.actions;

export default gameSlice.reducer;