// client/src/store/slices/roomSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    currentRoom: null,
    users: [],
    furniture: [],
    heightmap: [],
    tiles: [],
    loading: false,
    roomName: '',
    roomDescription: '',
    likes: 0,
    dislikes: 0
};

const roomSlice = createSlice({
    name: 'room',
    initialState,
    reducers: {
        setRoomData: (state, action) => {
            const { heightmap, roomName, roomDescription, likes, dislikes } = action.payload;
            state.heightmap = heightmap;
            state.roomName = roomName;
            state.roomDescription = roomDescription;
            state.likes = likes;
            state.dislikes = dislikes;
            state.currentRoom = { name: roomName, description: roomDescription };
        },
        setUsers: (state, action) => {
            state.users = action.payload;
        },
        addUser: (state, action) => {
            state.users.push(action.payload);
        },
        removeUser: (state, action) => {
            state.users = state.users.filter(u => u.id !== action.payload);
        },
        updateUserPosition: (state, action) => {
            const { userId, x, y, direction } = action.payload;
            const user = state.users.find(u => u.id === userId);
            if (user) {
                user.x = x;
                user.y = y;
                user.direction = direction;
            }
        },
        setFurniture: (state, action) => {
            state.furniture = action.payload;
        },
        addFurniture: (state, action) => {
            state.furniture.push(action.payload);
        },
        removeFurniture: (state, action) => {
            state.furniture = state.furniture.filter(f => f.id !== action.payload);
        },
        setHeightmap: (state, action) => {
            state.heightmap = action.payload;
        },
        setLoading: (state, action) => {
            state.loading = action.payload;
        }
    }
});

export const {
    setRoomData,
    setUsers,
    addUser,
    removeUser,
    updateUserPosition,
    setFurniture,
    addFurniture,
    removeFurniture,
    setHeightmap,
    setLoading
} = roomSlice.actions;

export default roomSlice.reducer;