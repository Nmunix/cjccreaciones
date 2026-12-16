import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { Link } from 'react-router';
import { supabase } from '../../lib/supabase.js';
import BrandLogo from '../BrandLogo.jsx';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    if (!supabase) return;

    setErrorMessage('');
    setIsSubmitting(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setErrorMessage(
        error.message === 'Invalid login credentials'
          ? 'Correo o contraseña incorrectos.'
          : error.message || 'No se pudo iniciar sesión.'
      );
    }

    setIsSubmitting(false);
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo className="mb-4 h-7 w-auto" />
          <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-lavender-soft text-brand-lavender-dark">
            <Lock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight text-[#111827]">
            Panel de administración
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Inicia sesión con tu cuenta de administrador de Supabase.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1.5 block text-xs font-medium text-gray-700"
            >
              Correo electrónico
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@tutienda.com"
              className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-gray-400 transition-colors focus:border-brand-lavender focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-medium text-gray-700"
            >
              Contraseña
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-gray-200 bg-[#F9FAFB] py-2.5 pr-10 pl-3.5 text-sm text-[#111827] placeholder:text-gray-400 transition-colors focus:border-brand-lavender focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-[#111827]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-[#111827] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1F2937] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] focus-visible:ring-offset-2"
          >
            {isSubmitting ? 'Iniciando sesión...' : 'Entrar'}
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] leading-relaxed text-gray-400">
          Crea tu usuario en <strong>Supabase → Authentication → Users</strong> y
          desactiva el registro público para proteger tu catálogo.
        </p>

        <div className="mt-5 border-t border-gray-100 pt-4 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 transition-colors hover:text-[#111827]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Volver al catálogo
          </Link>
        </div>
      </div>
    </main>
  );
}
