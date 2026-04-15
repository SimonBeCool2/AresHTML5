// client/src/store/slices/inventorySlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    items: [],
    loading: false
};

const inventorySlice = createSlice({
    name: 'inventory',
    initialState,
    reducers: {
        setInventory: (state, action) => {
            state.items = action.payload;
        },
        addItem: (state, action) => {
            state.items.push(action.payload);
        },
        removeItem: (state, action) => {
            state.items = state.items.filter(i => i.id !== action.payload);
        },
        setLoading: (state, action) => {
            state.loading = action.payload;
        }
    }
});

export const { setInventory, addItem, removeItem, setLoading } = inventorySlice.actions;
export default inventorySlice.reducer;