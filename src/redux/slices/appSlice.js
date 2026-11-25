import { createSlice } from '@reduxjs/toolkit';

const appSlice = createSlice({
  name: 'app',
  initialState: {
    bootstrapped: false,
    apiHealthy: null,
  },
  reducers: {
    setBootstrapped(state, action) {
      state.bootstrapped = action.payload;
    },
    setApiHealthy(state, action) {
      state.apiHealthy = action.payload;
    },
  },
});

export const { setBootstrapped, setApiHealthy } = appSlice.actions;
export default appSlice.reducer;
