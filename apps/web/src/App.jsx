import { createContext, useContext, useEffect, useState } from "react";
import { Link, NavLink, Outlet, Route, Routes, useNavigate } from "react-router-dom";
import { api } from "./api.js";
import { AccountPage } from "./pages/Account.jsx";
import { BasketPage } from "./pages/Basket.jsx";
import { CataloguePage } from "./pages/Catalogue.jsx";
import { CheckoutPage } from "./pages/Checkout.jsx";
import { LoginPage } from "./pages/Login.jsx";
import { OrdersPage, OrderPage } from "./pages/Orders.jsx";
import { ProductPage } from "./pages/Product.jsx";
import { RegisterPage } from "./pages/Register.jsx";
import { ResetPage } from "./pages/Reset.jsx";
import { StaffPage } from "./pages/Staff.jsx";

const ShopContext = createContext(null);
export function useShop() {
  return useContext(ShopContext);
}

function Shell() {
  const { user, ready, refresh } = useShop();
  const navigate = useNavigate();

  async function signOut() {
    await api("/api/logout", { method: "POST" });
    await refresh();
    navigate("/");
  }

  return (
    <>
      <header className="site-header">
        <div className="wrap">
          <Link className="wordmark" to="/">Widget Shop</Link>
          <nav className="nav">
            <form action="/search" method="get">
              <input name="q" placeholder="Search" aria-label="Search the catalogue" />
            </form>
            <NavLink to="/">Catalogue</NavLink>
            <NavLink to="/basket">Basket</NavLink>
            {user && <NavLink to="/orders">Orders</NavLink>}
            {user && <NavLink to="/account">Account</NavLink>}
            {user?.role === "staff" && <NavLink to="/staff">Stockroom</NavLink>}
            {user ? (
              <button className="quiet" type="button" onClick={signOut}>Sign out</button>
            ) : (
              ready && <NavLink to="/login">Sign in</NavLink>
            )}
          </nav>
        </div>
      </header>
      <main>
        <div className="wrap">
          <Outlet />
        </div>
      </main>
      <footer className="site-footer">
        <div className="wrap">Packed in Halifax. Posted when the label will stick.</div>
      </footer>
    </>
  );
}

export function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  async function refresh() {
    try {
      setUser(await api("/api/account"));
    } catch {
      setUser(null);
    } finally {
      setReady(true);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <ShopContext.Provider value={{ user, ready, refresh }}>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<CataloguePage />} />
          <Route path="product/:slug" element={<ProductPage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="reset" element={<ResetPage />} />
          <Route path="basket" element={<BasketPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="orders/:id" element={<OrderPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="staff" element={<StaffPage />} />
        </Route>
      </Routes>
    </ShopContext.Provider>
  );
}
