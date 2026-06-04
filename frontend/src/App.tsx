import RequireAuth from "./components/auth/RequireAuth";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import Pricing from "./pages/Pricing";
import Market from "./pages/Market";
import Invoices from "./pages/Invoices";
import TransactionsPage from "./pages/Transactions";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import RegisterPage from "./pages/Register";
import IntroPage from "@/pages/IntroPage";
import AboutPage from "@/pages/About";
import ContactPage from "@/pages/Contact";


const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<IntroPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/app/*" element={<RequireAuth><AppLayout /></RequireAuth>}>
            <Route index element={<Dashboard />} />
            <Route path="projects" element={<Projects />} />
            <Route path="pricing" element={<Pricing />} />
            <Route path="market" element={<Market />} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="profile" element={<Profile />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<Login />} />
          {/* Catch-all route for 404 Not Found outside /app */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
