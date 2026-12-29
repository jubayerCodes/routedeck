import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Priority, Status } from '../../types';

export interface FiltersState {
  search: string;
  status: Status[];
  priority: Priority[];
  city: string[];
}

export const filtersInitialState: FiltersState = { search: '', status: [], priority: [], city: [] };

const filtersSlice = createSlice({
  name: 'filters',
  initialState: filtersInitialState,
  reducers: {
    setSearch: (state, { payload }: PayloadAction<string>) => {
      state.search = payload;
    },
    setStatusFilter: (state, { payload }: PayloadAction<Status[]>) => {
      state.status = payload;
    },
    setPriorityFilter: (state, { payload }: PayloadAction<Priority[]>) => {
      state.priority = payload;
    },
    setCityFilter: (state, { payload }: PayloadAction<string[]>) => {
      state.city = payload;
    },
    clearFilters: () => filtersInitialState,
  },
});

export const { setSearch, setStatusFilter, setPriorityFilter, setCityFilter, clearFilters } = filtersSlice.actions;
export default filtersSlice.reducer;
