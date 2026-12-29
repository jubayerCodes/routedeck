import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import filtersReducer from '../features/filters/filtersSlice';
import shipmentsReducer from '../features/shipments/shipmentsSlice';
import usersReducer from '../features/users/usersSlice';
import { loadPersisted, setupPersistence } from './persist';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    users: usersReducer,
    shipments: shipmentsReducer,
    filters: filtersReducer,
  },
  preloadedState: loadPersisted(),
});

setupPersistence(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
