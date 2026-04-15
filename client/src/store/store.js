// client/src/store/store.js
import { configureStore } from '@reduxjs/toolkit';
import gameReducer from './slices/gameSlice';
import roomReducer from './slices/roomSlice';
import inventoryReducer from './slices/inventorySlice';
import navigatorReducer from './slices/navigatorSlice'; // Neu

export const store = configureStore({
    reducer: {
        game: gameReducer,
        room: roomReducer,
        inventory: inventoryReducer,
        navigator: navigatorReducer  // Neu
    }
});