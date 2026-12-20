import {configureStore} from '@reduxjs/toolkit';
import financeReducer from './financeSlice';
import ratesReducer from './ratesSlice';
import transactionsReducer from './transactionsSlice';

export const store = configureStore({
  reducer: {
    finance: financeReducer,
    transactions: transactionsReducer,
    rates: ratesReducer,
  },
  // История может быть большой: проверки в режиме разработки предупреждают позже, а не на каждой записи.
  middleware: getDefault => getDefault({immutableCheck: {warnAfter: 200}, serializableCheck: {warnAfter: 200}}),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
