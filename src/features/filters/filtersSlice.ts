import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Priority, Status } from '../../types';

export interface FiltersState {
  search: string;
  status: Status[];
  priority: Priority[];
  city: string[];
  page: number;
  pageSize: number;
}

export const filtersInitialState: FiltersState = {
  search: '',
  status: [],
  priority: [],
  city: [],
  page: 0,
  pageSize: 10,
};

const filtersSlice = createSlice({
  name: 'filters',
  initialState: filtersInitialState,
  reducers: {
    setSearch: (state, { payload }: PayloadAction<string>) => {
      state.search = payload;
      state.page = 0;
    },
    setStatusFilter: (state, { payload }: PayloadAction<Status[]>) => {
      state.status = payload;
      state.page = 0;
    },
    setPriorityFilter: (state, { payload }: PayloadAction<Priority[]>) => {
      state.priority = payload;
      state.page = 0;
    },
    setCityFilter: (state, { payload }: PayloadAction<string[]>) => {
      state.city = payload;
      state.page = 0;
    },
    setPage: (state, { payload }: PayloadAction<number>) => {
      state.page = Math.max(0, payload);
    },
    setPageSize: (state, { payload }: PayloadAction<number>) => {
      state.pageSize = payload;
      state.page = 0;
    },
    clearFilters: (state) => ({ ...filtersInitialState, pageSize: state.pageSize }),
  },
});

export const { setSearch, setStatusFilter, setPriorityFilter, setCityFilter, setPage, setPageSize, clearFilters } =
  filtersSlice.actions;
export default filtersSlice.reducer;
