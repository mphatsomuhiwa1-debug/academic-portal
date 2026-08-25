import React, { useState, useEffect } from 'react';
import { AcademicProvider, useAcademic } from './context/AcademicContext';
import { AppLayout } from './components/layout/AppLayout';
import { supabase } from './lib/supabase';

// ============================================================
// AUTH COMPONENT
// ============================================================

const AuthScreen: React.FC = () => {
 const { signIn, signUp, isLoading, error } = useAcademic();
 const [email, setEmail] = useState('');
 const [password, setPassword] = useState('');
 const [isSignUp, setIsSignUp] = useState(false);
 const [localError, setLocalError] = useState<string | null>(null);
 const [successMessage, setSuccessMessage] = useState('');

 const handleSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 setLocalError(null);
 setSuccessMessage('');

 try {
 if (isSignUp) {
 await signUp(email, password);
 setSuccessMessage(' Check your email for the confirmation link!');
 } else {
 await signIn(email, password);
 }
 } catch (err: any) {
 setLocalError(err.message || 'Something went wrong');
 }
 };

 return (
 <div className="min-h-screen bg-black flex items-center justify-center p-4">
 <div className="bg-[#141414] border border-[#1a1a1a] rounded-2xl p-8 max-w-md w-full">
 <div className="text-center mb-8">
 <div className="w-16 h-16 rounded-2xl bg-white text-black flex items-center justify-center text-3xl mx-auto mb-4">

 </div>
 <h1 className="text-2xl font-bold text-white">Study Hub</h1>
 <p className="text-white/40 text-sm mt-1">
 {isSignUp ? 'Create your account' : 'Sign in to your account'}
 </p>
 </div>

 <form onSubmit={handleSubmit} className="space-y-4">
 <div>
 <label className="block text-white/60 text-xs font-semibold mb-1.5">
 Email
 </label>
 <input
 type="email"
 required
 value={email}
 onChange={(e) => setEmail(e.target.value)}
 className="w-full px-4 py-2.5 bg-black border border-[#1a1a1a] rounded-xl text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 placeholder="your@email.com"
 />
 </div>

 <div>
 <label className="block text-white/60 text-xs font-semibold mb-1.5">
 Password
 </label>
 <input
 type="password"
 required
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 className="w-full px-4 py-2.5 bg-black border border-[#1a1a1a] rounded-xl text-white placeholder-white/20 focus:outline-hidden focus:border-white/40 transition-colors"
 placeholder="••••••••"
 />
 </div>

 {/* Success message */}
 {successMessage && (
 <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs">
 {successMessage}
 </div>
 )}

 {/* Error messages */}
 {(error || localError) && (
 <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs">
 {error || localError}
 </div>
 )}

 <button
 type="submit"
 disabled={isLoading}
 className="w-full py-2.5 bg-white text-black font-semibold rounded-xl hover:bg-white/90 transition-colors disabled:opacity-50"
 >
 {isLoading ? 'Loading...' : isSignUp ? 'Create Account' : 'Sign In'}
 </button>

 <button
 type="button"
 onClick={() => {
 setIsSignUp(!isSignUp);
 setLocalError(null);
 setSuccessMessage('');
 }}
 className="w-full text-center text-white/40 text-xs hover:text-white/60 transition-colors"
 >
 {isSignUp ? 'Already have an account? Sign in' : "Don't have an account? Sign up"}
 </button>
 </form>
 </div>
 </div>
 );
};

// ============================================================
// APP CONTENT
// ============================================================

const AppContent: React.FC = () => {
 const { user, isLoading } = useAcademic();

 // Handle email confirmation redirect
 useEffect(() => {
 // Check if we have a hash fragment from Supabase
 if (window.location.hash) {
 // Supabase automatically handles the token via the client
 // But we can check if it worked
 supabase.auth.getSession().then(({ data: { session } }) => {
 if (session?.user) {
 console.log(' Email confirmed! User logged in:', session.user.email);
 // Clean up the URL
 window.history.replaceState({}, document.title, window.location.pathname);
 }
 });
 }
 }, []);

 if (isLoading) {
 return (
 <div className="min-h-screen bg-black flex items-center justify-center">
 <div className="text-white/40">Loading...</div>
 </div>
 );
 }

 if (!user) {
 return <AuthScreen />;
 }

 return <AppLayout />;
};

// ============================================================
// APP
// ============================================================

function App() {
 return (
 <AcademicProvider>
 <AppContent />
 </AcademicProvider>
 );
}

export default App;