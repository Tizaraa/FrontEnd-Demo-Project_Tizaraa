// "use client";

// import { useMemo, useReducer, useContext, createContext, PropsWithChildren, useEffect, useState } from "react";
// import { toast, ToastContainer } from "react-toastify";

// // TYPES
// interface InitialState {
//   cart: any[];
//   isHeaderFixed: boolean;
//   authToken: string | null;
//   userInfo: any | null;
//   selectedProducts: (string | number)[];
//   buyNowItem: any[],
// }

// interface ContextProps {
//   state: InitialState;
//   dispatch: React.Dispatch<ActionType>;
// }

// type ActionType =
//   | { type: "TOGGLE_HEADER"; payload: boolean }
//   | { type: "CHANGE_CART_AMOUNT"; payload: any }
//   | { type: "SET_BUY_NOW_ITEM"; payload: any }
//   | { type: "LOGIN"; payload: { authToken: string; userInfo: any } }
//   | { type: "LOGOUT" }
//   | { type: "UPDATE_USER_INFO"; payload: any }
//   | { type: "SELECT_PRODUCT"; payload: string | number }
//   | { type: "DESELECT_PRODUCT"; payload: string | number }
//   | { type: "SELECT_ALL_PRODUCTS" }
//   | { type: "DESELECT_ALL_PRODUCTS" };

// // Initial State
// const INITIAL_STATE: InitialState = {
//   cart: [],
//   isHeaderFixed: false,
//   authToken: null,
//   userInfo: null,
//   selectedProducts: [],
//   buyNowItem: [],
// };

// export const AppContext = createContext<ContextProps>({
//   state: INITIAL_STATE,
//   dispatch: () => {}
// });

// // Helper function to get the applicable B2B price based on quantity
// const getB2BPrice = (quantity, b2bPricing) => {
//   const applicablePricing = b2bPricing.filter(b => quantity >= b.min_qty);
//   applicablePricing.sort((a, b) => b.min_qty - a.min_qty);
//   return applicablePricing.length > 0 ? applicablePricing[0].price : null;
// };

// // Helper functions
// const updateCartItem = (
//   cart: any[],
//   cartItem: any
// ) => {
//   const exist = cart.find((item) => item.id === cartItem.id);
//   // Check if the requested quantity exceeds stock
//   if (cartItem.qty > cartItem.productStock) {
//     //toast.error("Out of Stock");// Display toast message
//     return cartItem; // Do not update the cart
//   }

//   // Calculate the price based on quantity and B2B pricing if available
//   let calculatedPrice = cartItem.price; // Default to base price
//   let b2bPricing =cartItem.b2bPricing;

//   //toast.error("Out of Stock");

//   if (b2bPricing && cartItem.qty > 0) {

//     // Check if B2B pricing applies based on quantity
//     let applicablePricing = getB2BPrice(cartItem.qty , b2bPricing) || calculatedPrice;

//     if (applicablePricing) {

//       calculatedPrice = applicablePricing; // Use the best applicable B2B price
//     }
//   }

//   // console.log("Calculated Price:", calculatedPrice);

//   // Convert the cartItem to a JSON string
//   const stringifiedCartItem = JSON.stringify({
//     ...cartItem,
//     qty: cartItem.qty,
//     price: calculatedPrice,
//   });

//   // console.log("Stringified Cart Item:", stringifiedCartItem);

//   if (exist) {
//     // console.log("Item Exists in Cart:", exist);
//     if (cartItem.qty < 1) {
//       return cart.filter((item) => item.id !== cartItem.id); // Remove item if qty is less than 1
//     }
//     const updatedCart = cart.map((item) =>
//       item.id === cartItem.id
//         ? JSON.parse(stringifiedCartItem) // Parse the stringified cartItem to add it back as an object
//         : item
//     );
//     // console.log("Updated Cart with Existing Item:", updatedCart);
//     return updatedCart;
//   }

//   // If the item is new, add it to the cart with the calculated price
//   return [...cart, { ...cartItem, qty: cartItem.qty, price: calculatedPrice }];
// };

// const updateBuyNowItem = (cartItem: any) => {
//   if (cartItem.qty > cartItem.productStock) {
//     toast.error("Out of Stock");
//     return null;
//   }

//   let calculatedPrice = cartItem.price;
//   const b2bPricing = cartItem.b2bPricing;

//   if (b2bPricing && cartItem.qty > 0) {
//     const applicablePricing = getB2BPrice(cartItem.qty, b2bPricing) || calculatedPrice;
//     if (applicablePricing) {
//       calculatedPrice = applicablePricing;
//     }
//   }

//   const buyNowItem = {
//     ...cartItem,
//     qty: cartItem.qty,
//     price: calculatedPrice,
//     total_amount: calculatedPrice * cartItem.qty,
//   };

//   // Log the selected item to the console
//   // console.log("Selected Item:", buyNowItem);

//   // Save to localStorage for persistence
//   localStorage.setItem("buyNowItem", JSON.stringify(buyNowItem));

//   return buyNowItem;
// };

// // Reducer function
// const reducer = (state: InitialState, action: ActionType) => {
//   switch (action.type) {
//     case "TOGGLE_HEADER":
//       return { ...state, isHeaderFixed: action.payload };

//     case "CHANGE_CART_AMOUNT": {
//       const newCart = updateCartItem(state.cart, action.payload);
//       return { ...state, cart: newCart };
//     }

//     case "SET_BUY_NOW_ITEM": {
//       const buyNowItem = updateBuyNowItem(action.payload); // Process the Buy Now item
//       if (!buyNowItem) {
//         return state;
//       }
//       return { ...state, buyNowItem };
//     }
//     // case "SET_BUY_NOW_ITEM":
//     //   return {
//     //     ...state,
//     //     buyNowItem: [action.payload], // Replace with the new Buy Now item
//     //   };

//     case "LOGIN":
//       return {
//         ...state,
//         authToken: action.payload.authToken,
//         userInfo: action.payload.userInfo
//       };

//     case "LOGOUT":
//       return {
//         ...state,
//         authToken: null,
//         userInfo: null
//       };

//     case "UPDATE_USER_INFO":
//       return {
//         ...state,
//         userInfo: action.payload
//       };

//     case "SELECT_PRODUCT":
//       return {
//         ...state,
//         selectedProducts: [...state.selectedProducts, action.payload]
//       };

//     case "DESELECT_PRODUCT":
//       return {
//         ...state,
//         selectedProducts: state.selectedProducts.filter(id => id !== action.payload)
//       };

//     case "SELECT_ALL_PRODUCTS":
//       return {
//         ...state,
//         selectedProducts: state.cart.map(item => item.id)
//       };

//     case "DESELECT_ALL_PRODUCTS":
//       return {
//         ...state,
//         selectedProducts: []
//       };

//     default:
//       return state;
//   }
// };

// // Custom hook to handle local storage
// const useLocalStorage = (key: string, initialValue: any) => {
//   const [storedValue, setStoredValue] = useState(() => {
//     try {
//       const item = localStorage.getItem(key);
//       return item ? JSON.parse(item) : initialValue;
//     } catch (error) {
//       console.error(error);
//       return initialValue;
//     }
//   });

//   const setValue = (value: any) => {
//     try {
//       const valueToStore =
//         value instanceof Function ? value(storedValue) : value;
//       setStoredValue(valueToStore);
//       localStorage.setItem(key, JSON.stringify(valueToStore));
//     } catch (error) {
//       console.error(error);
//     }
//   };

//   return [storedValue, setValue];
// };

// // AppProvider component
// export function AppProvider({ children }: PropsWithChildren) {
//   const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
//   const [isMounted, setIsMounted] = useState(false);
//   // const [storedCart, setStoredCart] = useLocalStorage("cart", []);

//   // useEffect(() => {
//   //   setIsMounted(true);
//   //   if (storedCart.length > 0) {
//   //     storedCart.forEach(item => {
//   //       dispatch({ type: "CHANGE_CART_AMOUNT", payload: item });
//   //     });
//   //   }
//   // }, [storedCart]);

//   const contextValue = useMemo(() => ({ state, dispatch }), [state, dispatch]);

//   useEffect(() => {
//     setIsMounted(true);
//     // Restore cart and selected products from localStorage
//     const storedCart = JSON.parse(localStorage.getItem("cart") || "[]");
//     const storedSelectedProducts = JSON.parse(
//       localStorage.getItem("selectedProducts") || "[]"
//     );

//     if (storedCart.length > 0) {

//       storedCart.forEach((item) => {
//         dispatch({ type: "CHANGE_CART_AMOUNT", payload: item });
//       });
//     }

//     if (storedSelectedProducts.length > 0) {
//       storedSelectedProducts.forEach((id: string | number) => {
//         dispatch({ type: "SELECT_PRODUCT", payload: id });
//       });
//     }
//   }, []);

//   useEffect(() => {
//     localStorage.setItem("cart", JSON.stringify(state.cart));
//     localStorage.setItem(
//       "selectedProducts",
//       JSON.stringify(state.selectedProducts)
//     );
//   }, [state.cart, state.selectedProducts]);

//   return (
//     <AppContext.Provider value={contextValue}>
//       {isMounted ? children : null}
//     </AppContext.Provider>
//   );
// }

// export const useAppContext = () => useContext<ContextProps>(AppContext);

"use client";

import {
 useMemo,
 useReducer,
 useContext,
 createContext,
 PropsWithChildren,
 useEffect,
 useState,
 useRef,
 useCallback,
} from "react";
import { toast, ToastContainer } from "react-toastify";
import axios from "lib/axiosClient";
import authService from "services/authService";

// Whose cart this browser holds: the logged-in token, or "guest"
const currentCartOwner = (): string => authService.getToken() || "guest";

// Cart lines keep the price and image link from when they were added; replace them with
// the DB price and a fresh image link (saved links are signed and expire after 60 min).
// shortcut: variant lines keep their price (pricing API ignores variants), extend the API to price them.
const withLivePrices = async (cart: any[]): Promise<any[]> => {
 const lines = cart.filter((item) => item?.productId);
 if (!authService.getToken() || lines.length === 0) return cart;
 try {
  const { data } = await axios.post("checkout/check/pricing", { orders: lines });
  const products: any[] = data?.products || [];
  return cart.map((item) => {
   const p = products.find((d) => String(d.product_id) === String(item.productId));
   if (!p) return item;
   const imgUrl = p.image || item.imgUrl;
   if (item.variantId || p.price == null) return { ...item, imgUrl };
   return {
    ...item,
    imgUrl,
    price: parseFloat(p.price),
    discountPrice: p.discount_price ? parseFloat(p.discount_price) : null,
   };
  });
 } catch {
  return cart; // offline/expired token: keep old prices, order placement re-prices server-side
 }
};

// TYPES
interface InitialState {
 cart: any[];
 isHeaderFixed: boolean;
 authToken: string | null;
 userInfo: any | null;
 selectedProducts: (string | number)[];
 buyNowItem: any[];
}

interface ContextProps {
 state: InitialState;
 dispatch: React.Dispatch<ActionType>;
}

type ActionType =
 | { type: "TOGGLE_HEADER"; payload: boolean }
 | { type: "CHANGE_CART_AMOUNT"; payload: any }
 | { type: "SET_BUY_NOW_ITEM"; payload: any }
 | { type: "LOGIN"; payload: { authToken: string; userInfo: any } }
 | { type: "LOGOUT" }
 | { type: "UPDATE_USER_INFO"; payload: any }
 | { type: "SELECT_PRODUCT"; payload: string | number }
 | { type: "DESELECT_PRODUCT"; payload: string | number }
 | { type: "SELECT_ALL_PRODUCTS" }
 | { type: "DESELECT_ALL_PRODUCTS" }
 | { type: "SET_CART"; payload: any[] };

// Initial State
const INITIAL_STATE: InitialState = {
 cart: [],
 isHeaderFixed: false,
 authToken: null,
 userInfo: null,
 selectedProducts: [],
 buyNowItem: [],
};

export const AppContext = createContext<ContextProps>({
 state: INITIAL_STATE,
 dispatch: () => {},
});

// Helper function to get the applicable B2B price based on quantity
const getB2BPrice = (quantity, b2bPricing) => {
 const applicablePricing = b2bPricing.filter((b) => quantity >= b.min_qty);
 applicablePricing.sort((a, b) => b.min_qty - a.min_qty);
 return applicablePricing.length > 0 ? applicablePricing[0].price : null;
};

// Seller's per-order limits for a cart item. max null means unlimited.
const getOrderLimits = (cartItem: any): { min: number; max: number | null } => {
 const min = Math.max(1, Number(cartItem?.minOrderQty ?? 1) || 1);
 const rawMax = cartItem?.maxOrderQty;
 let max =
  rawMax === null || rawMax === undefined || rawMax === ""
   ? null
   : Number(rawMax);

 if (max !== null && (!Number.isFinite(max) || max < min)) {
  max = max !== null && Number.isFinite(max) ? min : null;
 }

 return { min, max };
};

// Returns an error message when qty breaks the seller's limits, otherwise null.
const checkOrderLimits = (cartItem: any, qty: number): string | null => {
 const { min, max } = getOrderLimits(cartItem);

 if (qty < min) return `Minimum order quantity is ${min}.`;
 if (max !== null && qty > max) return `Maximum order quantity is ${max}.`;
 return null;
};

// Helper functions
const updateCartItem = (cart: any[], cartItem: any) => {
 const exist = cart.find((item) => item.id === cartItem.id);
 // Check if the requested quantity exceeds stock
 if (cartItem.qty > cartItem.productStock) {
  //toast.error("Out of Stock");// Display toast message
  return cartItem; // Do not update the cart
 }

 // Seller's per-order limits — qty 0 or less is a removal, handled further down
 if (cartItem.qty > 0) {
  const limitError = checkOrderLimits(cartItem, cartItem.qty);
  if (limitError) {
   toast.error(limitError);
   return cart; // Leave the cart untouched
  }
 }

 // Calculate the price based on quantity and B2B pricing if available
 let calculatedPrice = cartItem.price; // Default to base price
 let b2bPricing = cartItem.b2bPricing;

 //toast.error("Out of Stock");

 if (b2bPricing && cartItem.qty > 0) {
  // Check if B2B pricing applies based on quantity
  let applicablePricing =
   getB2BPrice(cartItem.qty, b2bPricing) || calculatedPrice;

  if (applicablePricing) {
   calculatedPrice = applicablePricing; // Use the best applicable B2B price
  }
 }

 // console.log("Calculated Price:", calculatedPrice);

 // Convert the cartItem to a JSON string
 const stringifiedCartItem = JSON.stringify({
  ...cartItem,
  qty: cartItem.qty,
  price: calculatedPrice,
 });

 // console.log("Stringified Cart Item:", stringifiedCartItem);

 if (exist) {
  // console.log("Item Exists in Cart:", exist);
  if (cartItem.qty < 1) {
   return cart.filter((item) => item.id !== cartItem.id); // Remove item if qty is less than 1
  }
  const updatedCart = cart.map((item) =>
   item.id === cartItem.id
    ? JSON.parse(stringifiedCartItem) // Parse the stringified cartItem to add it back as an object
    : item
  );
  // console.log("Updated Cart with Existing Item:", updatedCart);
  return updatedCart;
 }

 // Removing an item that is not in the cart: nothing to do (else a qty-0 ghost line is added)
 if (cartItem.qty < 1) return cart;

 // If the item is new, add it to the cart with the calculated price
 return [...cart,{ ...cartItem, qty: cartItem.qty, price: calculatedPrice }];
};

const updateBuyNowItem = (cartItem: any) => {
 if (cartItem.qty > cartItem.productStock) {
  toast.error("Out of Stock");
  return null;
 }

 const limitError = checkOrderLimits(cartItem, cartItem.qty);
 if (limitError) {
  toast.error(limitError);
  return null;
 }

 let calculatedPrice = cartItem.price;
 const b2bPricing = cartItem.b2bPricing;

 if (b2bPricing && cartItem.qty > 0) {
  const applicablePricing =
   getB2BPrice(cartItem.qty, b2bPricing) || calculatedPrice;
  if (applicablePricing) {
   calculatedPrice = applicablePricing;
  }
 }

 const buyNowItem = {
  ...cartItem,
  qty: cartItem.qty,
  price: calculatedPrice,
  total_amount: calculatedPrice * cartItem.qty,
 };

 // Log the selected item to the console
 // console.log("Selected Item:", buyNowItem);

 // Save to localStorage for persistence
 localStorage.setItem("buyNowItem", JSON.stringify(buyNowItem));

 return buyNowItem;
};

// Reducer function
const reducer = (state: InitialState, action: ActionType) => {
 switch (action.type) {
  case "TOGGLE_HEADER":
   return { ...state, isHeaderFixed: action.payload };

  case "CHANGE_CART_AMOUNT": {
   const newCart = updateCartItem(state.cart, action.payload);
   // A line just added to the cart starts selected (ready to check out);
   // a line that left the cart is dropped from the selection too.
   const lineId = action.payload?.id;
   const wasIn = state.cart.some((item) => item.id === lineId);
   const isIn = Array.isArray(newCart) && newCart.some((item) => item.id === lineId);
   let selectedProducts = state.selectedProducts;
   if (!wasIn && isIn && !selectedProducts.includes(lineId)) {
    selectedProducts = [...selectedProducts, lineId];
   } else if (wasIn && !isIn) {
    selectedProducts = selectedProducts.filter((id) => id !== lineId);
   }
   return { ...state, cart: newCart, selectedProducts };
  }

  case "SET_CART":
   return { ...state, cart: action.payload };

  case "SET_BUY_NOW_ITEM": {
   const buyNowItem = updateBuyNowItem(action.payload); // Process the Buy Now item
   if (!buyNowItem) {
    return state;
   }
   return { ...state, buyNowItem };
  }
  // case "SET_BUY_NOW_ITEM":
  //   return {
  //     ...state,
  //     buyNowItem: [action.payload], // Replace with the new Buy Now item
  //   };

  case "LOGIN":
   return {
    ...state,
    authToken: action.payload.authToken,
    userInfo: action.payload.userInfo,
   };

  case "LOGOUT":
   // The cart belongs to the user who logged out; their server cart is kept
   return {
    ...state,
    authToken: null,
    userInfo: null,
    cart: [],
    selectedProducts: [],
   };

  case "UPDATE_USER_INFO":
   return {
    ...state,
    userInfo: action.payload,
   };

  case "SELECT_PRODUCT":
   if (state.selectedProducts.includes(action.payload)) return state;
   return {
    ...state,
    selectedProducts: [...state.selectedProducts, action.payload],
   };

  case "DESELECT_PRODUCT":
   return {
    ...state,
    selectedProducts: state.selectedProducts.filter(
     (id) => id !== action.payload
    ),
   };

  case "SELECT_ALL_PRODUCTS":
   return {
    ...state,
    selectedProducts: state.cart.map((item) => item.id),
   };

  case "DESELECT_ALL_PRODUCTS":
   return {
    ...state,
    selectedProducts: [],
   };

  default:
   return state;
 }
};

// Custom hook to handle local storage
const useLocalStorage = (key: string, initialValue: any) => {
 const [storedValue, setStoredValue] = useState(() => {
  try {
   const item = localStorage.getItem(key);
   return item ? JSON.parse(item) : initialValue;
  } catch (error) {
   console.error(error);
   return initialValue;
  }
 });

 const setValue = (value: any) => {
  try {
   const valueToStore = value instanceof Function ? value(storedValue) : value;
   setStoredValue(valueToStore);
   localStorage.setItem(key, JSON.stringify(valueToStore));
  } catch (error) {
   console.error(error);
  }
 };

 return [storedValue, setValue];
};

// AppProvider component
export function AppProvider({ children }: PropsWithChildren) {
 const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
 const [isMounted, setIsMounted] = useState(false);
 // const [storedCart, setStoredCart] = useLocalStorage("cart", []);

 // useEffect(() => {
 //   setIsMounted(true);
 //   if (storedCart.length > 0) {
 //     storedCart.forEach(item => {
 //       dispatch({ type: "CHANGE_CART_AMOUNT", payload: item });
 //     });
 //   }
 // }, [storedCart]);

 // Cart sync across devices: the server copy wins, so a browser with an old
 // localStorage cart never overwrites what another browser added.
 const [cartReady, setCartReady] = useState(false);
 const cartRef = useRef<any[]>(state.cart);
 cartRef.current = state.cart;
 // True only while a cart change made by the user has not reached the server yet
 const cartDirty = useRef(false);

 // Components get this dispatch, so only their cart changes are pushed to the server
 const trackedDispatch = useCallback((action: ActionType) => {
  if (action.type === "CHANGE_CART_AMOUNT" || action.type === "SET_CART") {
   cartDirty.current = true;
  }
  dispatch(action);
 }, []);

 const contextValue = useMemo(
  () => ({ state, dispatch: trackedDispatch }),
  [state, trackedDispatch]
 );

 const pushCart = useCallback((cart: any[]) => {
  const pushed = JSON.stringify(cart);
  const payloadItems = cart
   .filter((item: any) => item && (item.productId || item.id) && item.qty > 0)
   .map((item: any) => ({
    product_id: Number(item.productId || item.id),
    quantity: Number(item.qty || 1),
    variant_id: item.variantId ? Number(item.variantId) : null,
   }));

  axios
   .post("cart/sync", { items: payloadItems, snapshot: cart })
   .then(() => {
    // A newer change may have happened meanwhile; that one still needs pushing
    if (JSON.stringify(cartRef.current || []) === pushed) cartDirty.current = false;
   })
   .catch((err: any) => {
    // Keep UI functional even if local backend is offline in dev
   });
 }, []);

 const pullServerCart = useCallback(async () => {
  const owner = currentCartOwner();
  const ownerChanged = localStorage.getItem("cart_owner") !== owner;

  // Logged out (from any logout button, or the token was removed): drop the
  // previous user's cart locally. Nothing is pushed, so their server cart stays
  // and comes back on their next login.
  if (owner === "guest") {
   if (ownerChanged) {
    cartDirty.current = false;
    dispatch({ type: "LOGOUT" });
    localStorage.setItem("cart_owner", owner);
    sessionStorage.removeItem("cartItems");
    sessionStorage.removeItem("selectedProducts");
   }
   setCartReady(true);
   return;
  }

  // A pending change of the user's own wins; it is pushed next
  if (cartDirty.current && !ownerChanged) return;

  try {
   const { data } = await axios.get("cart/snapshot");
   const serverCart: any[] | null = Array.isArray(data?.items) ? data.items : null;
   const localCart: any[] = cartRef.current || [];

   // The user changed the cart while we waited; their pending sync wins
   if (cartDirty.current && !ownerChanged) return;

   let nextCart = localCart;
   if (serverCart && ownerChanged) {
    // Login or logout: keep this browser's items and add the account's items
    nextCart = [
     ...serverCart,
     ...localCart.filter((item) => !serverCart.some((s) => s.id === item.id)),
    ];
   } else if (serverCart) {
    nextCart = serverCart;
   }

   // Drop qty-0 ghost lines saved by older builds
   nextCart = await withLivePrices(nextCart.filter((item) => item?.qty > 0));
   if (cartDirty.current && !ownerChanged) return;

   localStorage.setItem("cart_owner", owner);
   if (JSON.stringify(nextCart) !== JSON.stringify(localCart)) {
    dispatch({ type: "SET_CART", payload: nextCart });
   }
   // First sync from this account, or a login/logout merge: the server needs the result
   if (JSON.stringify(nextCart) !== JSON.stringify(serverCart ?? [])) {
    cartDirty.current = true;
    pushCart(nextCart);
   }
  } catch (err) {
   // Keep UI functional even if local backend is offline in dev
  } finally {
   setCartReady(true);
  }
 }, [pushCart]);

 // Refresh from the server on load, when the tab regains focus, and after login/logout.
 // Waits for isMounted so the localStorage cart is restored before the first pull.
 useEffect(() => {
  if (!isMounted) return;
  pullServerCart();

  const onFocus = () => pullServerCart();
  const onVisible = () => {
   if (document.visibilityState === "visible") pullServerCart();
  };
  const ownerWatch = setInterval(() => {
   if (localStorage.getItem("cart_owner") !== currentCartOwner()) pullServerCart();
  }, 2000);

  window.addEventListener("focus", onFocus);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
   window.removeEventListener("focus", onFocus);
   document.removeEventListener("visibilitychange", onVisible);
   clearInterval(ownerWatch);
  };
 }, [isMounted, pullServerCart]);

 useEffect(() => {
  setIsMounted(true);
  // Restore cart and selected products from localStorage
  const storedCart = JSON.parse(localStorage.getItem("cart") || "[]");
  const storedSelectedProducts = JSON.parse(
   localStorage.getItem("selectedProducts") || "[]"
  );

  // Restore as-is: going through CHANGE_CART_AMOUNT would mark every line as
  // newly added and select it, overriding the saved selection below.
  if (storedCart.length > 0) {
   dispatch({ type: "SET_CART", payload: storedCart.filter((item: any) => item?.qty > 0) });
  }

  if (storedSelectedProducts.length > 0) {
   storedSelectedProducts.forEach((id: string | number) => {
    dispatch({ type: "SELECT_PRODUCT", payload: id });
   });
  }
 }, []);

 useEffect(() => {
  localStorage.setItem("cart", JSON.stringify(state.cart));
  localStorage.setItem(
   "selectedProducts",
   JSON.stringify(state.selectedProducts)
  );

  // Sync cart items to backend Redis cart when the user changed them
  if (isMounted && cartReady && cartDirty.current) {
   const timer = setTimeout(() => {
    // Login/logout since the last pull: merge with the new owner's cart first
    if (localStorage.getItem("cart_owner") !== currentCartOwner()) {
     pullServerCart();
     return;
    }
    pushCart(state.cart || []);
   }, 300);

   return () => clearTimeout(timer);
  }
 }, [state.cart, state.selectedProducts, isMounted, cartReady, pullServerCart, pushCart]);

 return (
  <AppContext.Provider value={contextValue}>
   {isMounted ? children : null}
  </AppContext.Provider>
 );
}

export const useAppContext = () => useContext<ContextProps>(AppContext);
