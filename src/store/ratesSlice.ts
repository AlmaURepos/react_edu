import {createAsyncThunk, createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {fetchRates, type RatesResult} from '../services/ratesApi';
import {saveRatesCache} from '../services/storage';
import type {LoadStatus, Rates} from '../types';

/** Примерные курсы, пока не пришли данные из сети и нет кэша. */
export const DEFAULT_RATES: Rates = {KZT: 1, USD: 0.0019, EUR: 0.0017};

export interface RatesState {
  rates: Rates;
  updatedAt: number | null;
  source: 'default' | 'cache' | 'api';
  status: LoadStatus;
  error: string | null;
}

const initialState: RatesState = {rates: DEFAULT_RATES, updatedAt: null, source: 'default', status: 'idle', error: null};

/** Курсы KZT/USD/EUR из ExchangeRate API (fetch + async/await), с кэшем в AsyncStorage. */
export const loadRates = createAsyncThunk<RatesResult, void, {rejectValue: string}>('rates/load', async (_, {rejectWithValue}) => {
  try {
    const result = await fetchRates();
    await saveRatesCache(result);
    return result;
  } catch (error) {
    return rejectWithValue(error instanceof Error ? error.message : 'Ошибка сети');
  }
});

const ratesSlice = createSlice({
  name: 'rates',
  initialState,
  reducers: {
    ratesRestored(state, action: PayloadAction<RatesResult>) {
      if (state.source === 'api') { return; }
      state.rates = action.payload.rates;
      state.updatedAt = action.payload.updatedAt;
      state.source = 'cache';
    },
  },
  extraReducers: builder => {
    builder
      .addCase(loadRates.pending, state => { state.status = 'loading'; state.error = null; })
      .addCase(loadRates.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.rates = action.payload.rates;
        state.updatedAt = action.payload.updatedAt;
        state.source = 'api';
      })
      .addCase(loadRates.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload ?? 'Не удалось загрузить курсы';
      });
  },
});

export const {ratesRestored} = ratesSlice.actions;
export default ratesSlice.reducer;
