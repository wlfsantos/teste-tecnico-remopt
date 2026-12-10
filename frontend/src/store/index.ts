import { configureStore } from '@reduxjs/toolkit';
import cartReducer from './cartSlice';
import ordersReducer from './ordersSlice';
import productsReducer from './productsSlice';

export function makeStore() {
  return configureStore({
    reducer: {
      products: productsReducer,
      cart: cartReducer,
      orders: ordersReducer,
    },
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
